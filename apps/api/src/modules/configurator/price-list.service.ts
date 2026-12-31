import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import AdmZip = require('adm-zip');
import { PrismaService } from '../../prisma/prisma.service';
import { ConfiguratorAdminService } from './configurator-admin.service';

/**
 * Dealer price-sheet (XLSX) import.
 *
 * One upload does three jobs:
 *  1. upserts rows into the PriceListRow table (the master price list),
 *  2. creates/updates vehicles in the catalog so the website stays in sync,
 *  3. powers the quotation "fill from price list" match endpoint that
 *     pre-fills proforma line items (ex-showroom, TCS, insurance,
 *     registration for the customer's state, temp charges, fast tag, …).
 *
 * Expected sheet layout (columns are matched by header name, so extra
 * columns or a different order are fine):
 *   make | year | model | variant | fuel | transmission | colour |
 *   REGISTRATION | STOCK | EX-SHOWROOM PRICE | TCS 1% |
 *   INSURANCE premium 1+3 | INSURANCE premium 3+3 |
 *   REGISTRATION PY | REGISTRATION BH | REGISTRATION TN |
 *   TEMP CHARGES | FAST TAG | EXTENDED WARRANTY | ACCESSORIES |
 *   TRANSPORT CHARGES | AFFIDAVIT
 * Amounts in the sheet are whole rupees; they are stored as paise (×100).
 */

type RowData = {
  make: string; model: string; variant: string; year: number;
  fuelType: string; transmission: string; colour: string;
  registration: string; stock: string; exShowroom: number;
  tcs: number; insurance1Plus3: number; insurance3Plus3: number;
  registrationPy: number; registrationBh: number; registrationTn: number;
  tempCharges: number; fastTag: number; extendedWarranty: number;
  accessories: number; transportCharges: number; affidavit: number;
};

/** normalized header → PriceListRow field */
const HEADER_MAP: Record<string, keyof RowData | 'ignore'> = {
  make: 'make', brand: 'make', company: 'make', oem: 'make',
  year: 'year', modelyear: 'year', my: 'year',
  model: 'model',
  variant: 'variant', version: 'variant', trim: 'variant',
  fuel: 'fuelType', fueltype: 'fuelType',
  transmission: 'transmission', gearbox: 'transmission',
  colour: 'colour', color: 'colour', exteriorcolour: 'colour',
  registration: 'registration', homestate: 'registration', regstate: 'registration',
  stock: 'stock', availability: 'stock',
  exshowroomprice: 'exShowroom', exshowroom: 'exShowroom', price: 'exShowroom',
  tcs1: 'tcs', tcs: 'tcs',
  insurancepremium13: 'insurance1Plus3', insurance13: 'insurance1Plus3',
  insurancepremium33: 'insurance3Plus3', insurance33: 'insurance3Plus3',
  registrationpy: 'registrationPy', regpy: 'registrationPy', py: 'registrationPy',
  registrationbh: 'registrationBh', regbh: 'registrationBh', bh: 'registrationBh',
  registrationtn: 'registrationTn', regtn: 'registrationTn', tn: 'registrationTn',
  tempcharges: 'tempCharges', temporaryregistration: 'tempCharges', tempreg: 'tempCharges',
  fasttag: 'fastTag', fastag: 'fastTag',
  extendedwarranty: 'extendedWarranty', warranty: 'extendedWarranty',
  accessories: 'accessories',
  transportcharges: 'transportCharges', transportation: 'transportCharges',
  affidavit: 'affidavit',
  slno: 'ignore', sno: 'ignore', serial: 'ignore', no: 'ignore',
};

const normalizeHeader = (text: string) =>
  text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');

function cellValue(cell: ExcelJS.Cell): string | number | null {
  const v = cell.value;
  if (v == null) return null;
  if (typeof v === 'object') {
    const anyV = v as { result?: string | number; text?: string; richText?: { text: string }[] };
    if (anyV.result != null) return typeof anyV.result === 'number' ? anyV.result : Number(anyV.result);
    if (anyV.richText) return anyV.richText.map((t) => t.text).join('');
    if (anyV.text) return anyV.text;
    return null;
  }
  return v as string | number;
}

const paise = (rupees: number) => Math.round(rupees * 100);

/**
 * Load a workbook, tolerating files whose XML uses namespace-prefixed element
 * names (e.g. <x:sheet>). Such files are valid OOXML that Excel opens, but
 * ExcelJS matches unprefixed tag names and throws. On that failure we strip
 * element prefixes inside the zip and retry; attributes (r:id, xml:space) are
 * left untouched. Normal Excel/ExcelJS files load on the first try.
 */
async function loadWorkbook(buffer: Buffer): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer as any);
    return wb;
  } catch {
    // fall through to namespace normalization
  }
  const zip = new AdmZip(buffer);
  let changed = false;
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory || !/\.(xml|rels)$/i.test(entry.entryName)) continue;
    const xml = entry.getData().toString('utf8');
    const stripped = xml.replace(/<(\/?)([A-Za-z_][\w.-]*):([A-Za-z_][\w.-]*)/g, '<$1$3');
    if (stripped !== xml) {
      zip.updateFile(entry, Buffer.from(stripped, 'utf8'));
      changed = true;
    }
  }
  if (!changed) throw new Error('Workbook is not readable.');
  const retry = new ExcelJS.Workbook();
  await retry.xlsx.load(zip.toBuffer() as any);
  return retry;
}

@Injectable()
export class PriceListService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configurator: ConfiguratorAdminService,
  ) {}

  /** Parse the workbook and import every data row. Returns per-row outcomes. */
  async import(
    file: Express.Multer.File | undefined,
    opts: { bodyType?: string; publish?: boolean; syncVehicles?: boolean; allowedMakes?: string[] },
    userId?: string,
  ) {
    if (!file) throw new BadRequestException('Upload the dealer price sheet (.xlsx).');
    let wb: ExcelJS.Workbook;
    try {
      wb = await loadWorkbook(file.buffer);
    } catch {
      throw new BadRequestException('Could not read the file. Upload a valid .xlsx workbook.');
    }

    const sheets = wb.worksheets.filter((ws) => ws.name.toLowerCase() !== 'request deatils' && ws.name.toLowerCase() !== 'request details');
    // A vendor may only price the makes the Master Admin has enabled for
    // them. Undefined means no restriction, which is the admin import.
    const allowed = opts.allowedMakes?.map((make) => make.trim().toLowerCase());
    const results: { row: number; sheet: string; make: string; model: string; variant: string; status: 'created' | 'updated' | 'skipped'; vehicleId?: string; error?: string }[] = [];
    let imported = 0;

    for (const ws of sheets) {
      const parsed = this.parseSheet(ws, file.originalname);
      for (const { rowNumber, data } of parsed) {
        try {
          if (allowed && !allowed.includes(data.make.trim().toLowerCase())) {
            results.push({
              row: rowNumber, sheet: ws.name, make: data.make, model: data.model, variant: data.variant,
              status: 'skipped',
              error: 'This make is not enabled for your vendor account.',
            });
            continue;
          }
          await this.prisma.priceListRow.upsert({
            where: {
              make_model_variant_year_fuelType_transmission_colour: {
                make: data.make, model: data.model, variant: data.variant, year: data.year,
                fuelType: data.fuelType, transmission: data.transmission, colour: data.colour,
              },
            },
            create: { ...data, sourceFile: file.originalname, rowNumber },
            update: { ...data, sourceFile: file.originalname, rowNumber },
          });
          imported++;
          if (opts.syncVehicles !== false) {
            const v = await this.configurator.upsertVehicleFromPriceRow(data, { bodyType: opts.bodyType, publish: opts.publish }, userId);
            results.push({ row: rowNumber, sheet: ws.name, make: data.make, model: data.model, variant: data.variant, status: v.created ? 'created' : 'updated', vehicleId: v.vehicleId });
          } else {
            results.push({ row: rowNumber, sheet: ws.name, make: data.make, model: data.model, variant: data.variant, status: 'updated' });
          }
        } catch (cause) {
          results.push({
            row: rowNumber, sheet: ws.name, make: data.make || '?', model: data.model || '?', variant: data.variant || '?',
            status: 'skipped',
            error: cause instanceof Error ? cause.message : 'Import failed for this row.',
          });
        }
      }
    }

    if (!imported) throw new BadRequestException('No price rows found. The sheet must have a header row with an "EX-SHOWROOM PRICE" column and at least one data row below it.');
    return { imported, results };
  }

  /** Find price rows matching a free-text query (used to pre-fill quotations). */
  async match(query: string, registrationState?: string) {
    const q = query.trim();
    if (q.length < 2) return { items: [] };
    const terms = q.split(/\s+/).filter(Boolean);
    const rows = await this.prisma.priceListRow.findMany({
      where: {
        AND: terms.map((t) => ({
          OR: [
            { make: { contains: t, mode: 'insensitive' } },
            { model: { contains: t, mode: 'insensitive' } },
            { variant: { contains: t, mode: 'insensitive' } },
            { colour: { contains: t, mode: 'insensitive' } },
          ],
        })),
      },
      orderBy: [{ make: 'asc' }, { model: 'asc' }, { variant: 'asc' }],
      take: 10,
    });
    const state = (registrationState || '').trim().toUpperCase();
    return {
      items: rows.map((r) => ({
        id: r.id,
        make: r.make, model: r.model, variant: r.variant, year: r.year,
        fuelType: r.fuelType, transmission: r.transmission, colour: r.colour,
        registration: r.registration, stock: r.stock,
        exShowroomRupees: r.exShowroom / 100,
        lineItems: this.buildLineItems(r, state),
      })),
    };
  }

  /** Build proforma line items from a price row, picking the registration column for the customer's state. */
  private buildLineItems(r: {
    exShowroom: number; tcs: number; insurance1Plus3: number; registration: string;
    registrationPy: number; registrationBh: number; registrationTn: number;
    tempCharges: number; fastTag: number; extendedWarranty: number;
    accessories: number; transportCharges: number; affidavit: number;
  }, state: string) {
    const items: { label: string; note: string; kind: 'CHARGE' | 'DISCOUNT'; amountPaise: number }[] = [];
    const add = (label: string, amountPaise: number, note = '') => {
      if (amountPaise > 0) items.push({ label, note, kind: 'CHARGE', amountPaise });
    };
    add('Ex-showroom price', r.exShowroom);
    add('TCS @ 1%', r.tcs);
    add('Insurance premium (1+3)', r.insurance1Plus3);
    const regState = state || r.registration.trim().toUpperCase();
    const regAmount = regState === 'BH' ? r.registrationBh : regState === 'TN' ? r.registrationTn : r.registrationPy;
    add(`Registration charges (${regState || 'PY'})`, regAmount);
    add('Temporary registration charges', r.tempCharges);
    add('FASTag', r.fastTag);
    add('Extended warranty', r.extendedWarranty);
    add('Accessories', r.accessories);
    add('Transport charges', r.transportCharges);
    add('Affidavit charges', r.affidavit);
    return items;
  }

  async list(page: number, limit: number, search?: string) {
    const where = search
      ? {
          OR: [
            { make: { contains: search, mode: 'insensitive' as const } },
            { model: { contains: search, mode: 'insensitive' as const } },
            { variant: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.priceListRow.findMany({ where, orderBy: [{ make: 'asc' }, { model: 'asc' }, { variant: 'asc' }], skip: (page - 1) * limit, take: limit }),
      this.prisma.priceListRow.count({ where }),
    ]);
    return { items: items.map((r) => ({ ...r, exShowroomRupees: r.exShowroom / 100 })), total, page };
  }

  async remove(id: string) {
    const row = await this.prisma.priceListRow.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Price list row not found');
    await this.prisma.priceListRow.delete({ where: { id } });
    return { deleted: true };
  }

  // ── parsing ────────────────────────────────────────────────────────────

  private parseSheet(ws: ExcelJS.Worksheet, sourceFile: string): { rowNumber: number; data: RowData }[] {
    const headerRow = this.findHeaderRow(ws);
    if (!headerRow) return [];

    const columns = new Map<keyof RowData, number>();
    const headerCells = ws.getRow(headerRow.number);
    for (let c = 1; c <= headerCells.cellCount; c++) {
      const raw = cellValue(headerCells.getCell(c));
      if (raw == null) continue;
      const field = HEADER_MAP[normalizeHeader(String(raw))];
      if (field && field !== 'ignore' && !columns.has(field)) columns.set(field, c);
    }

    const rows: { rowNumber: number; data: RowData }[] = [];
    for (let r = headerRow.number + 1; r <= ws.rowCount; r++) {
      const sheetRow = ws.getRow(r);
      const text = (field: keyof RowData): string => {
        const col = columns.get(field);
        if (!col) return '';
        const v = cellValue(sheetRow.getCell(col));
        return v == null ? '' : String(v).trim();
      };
      const num = (field: keyof RowData): number => {
        const col = columns.get(field);
        if (!col) return 0;
        const v = cellValue(sheetRow.getCell(col));
        if (v == null || v === '') return 0;
        const n = Number(v);
        return Number.isFinite(n) ? n : 0;
      };

      const make = text('make');
      const model = text('model');
      const variant = text('variant');
      const exShowroom = num('exShowroom');
      if (!make && !model && !variant) continue; // blank separator row
      if (!make || !model || !variant || !exShowroom) continue; // incomplete row — skip silently

      const yearRaw = num('year') || Number(text('year'));
      rows.push({
        rowNumber: r,
        data: {
          make: make.toUpperCase(),
          model: model.toUpperCase(),
          variant: variant.toUpperCase(),
          year: Number.isFinite(yearRaw) && yearRaw >= 1900 && yearRaw <= 2100 ? Math.round(yearRaw) : new Date().getFullYear(),
          fuelType: (text('fuelType') || 'PETROL').toUpperCase(),
          transmission: (text('transmission') || 'MANUAL').toUpperCase(),
          colour: text('colour'),
          registration: text('registration').toUpperCase(),
          stock: text('stock'),
          exShowroom: paise(exShowroom),
          tcs: paise(num('tcs')),
          insurance1Plus3: paise(num('insurance1Plus3')),
          insurance3Plus3: paise(num('insurance3Plus3')),
          registrationPy: paise(num('registrationPy')),
          registrationBh: paise(num('registrationBh')),
          registrationTn: paise(num('registrationTn')),
          tempCharges: paise(num('tempCharges')),
          fastTag: paise(num('fastTag')),
          extendedWarranty: paise(num('extendedWarranty')),
          accessories: paise(num('accessories')),
          transportCharges: paise(num('transportCharges')),
          affidavit: paise(num('affidavit')),
        },
      });
    }
    return rows;
  }

  /** Downloadable import template using the header names this importer understands. */
  async template(): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Price list');
    const headers = [
      'Make', 'Model', 'Variant', 'Year', 'Fuel', 'Transmission', 'Colour',
      'REGISTRATION', 'STOCK', 'EX-SHOWROOM PRICE', 'TCS 1%',
      'INSURANCE premium 1+3', 'INSURANCE premium 3+3',
      'REGISTRATION PY', 'REGISTRATION BH', 'REGISTRATION TN',
      'TEMP CHARGES', 'FAST TAG', 'EXTENDED WARRANTY', 'ACCESSORIES',
      'TRANSPORT CHARGES', 'AFFIDAVIT',
    ];
    ws.addRow(headers);
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAF5E3' } };
    ws.columns = headers.map((header) => ({ width: Math.max(14, header.length + 2) }));
    const notes = wb.addWorksheet('How to use');
    [
      'One vehicle/variant per row. Columns are matched by header name, so extra columns and a different order are fine.',
      'Required: Make, Model, Variant, Year, EX-SHOWROOM PRICE. Amounts are whole rupees.',
      'Fuel and Transmission default to PETROL and MANUAL when left blank.',
      'Imported cars are saved as Draft (unpublished). Opening a car\'s review fills specifications, features and manufacturer colour photos automatically before publishing.',
      'Re-uploading the same sheet updates matching cars instead of creating duplicates.',
    ].forEach((line) => notes.addRow([line]));
    notes.getColumn(1).width = 110;
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  /** Locate the header row: the first row containing an "ex-showroom price"-like cell. */
  private findHeaderRow(ws: ExcelJS.Worksheet): ExcelJS.Row | null {
    for (let r = 1; r <= Math.min(ws.rowCount, 30); r++) {
      const row = ws.getRow(r);
      for (let c = 1; c <= row.cellCount; c++) {
        const v = cellValue(row.getCell(c));
        if (v != null && HEADER_MAP[normalizeHeader(String(v))] === 'exShowroom') return row;
      }
    }
    return null;
  }
}
