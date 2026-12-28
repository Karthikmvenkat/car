import { BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import AdmZip = require('adm-zip');
import {
  FUEL_TYPES,
  TRANSMISSION_TYPES,
  VEHICLE_CATEGORIES,
} from './vendor.constants';
import { VehicleRuleInput, VendorBrandOption } from './vendor-vehicle-rules';

const normalizeHeader = (value: string) =>
  value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');

const HEADER_ALIASES: Record<string, keyof VehicleRuleInput> = {
  make: 'make', brand: 'make', company: 'make', oem: 'make', makebrand: 'make', brandname: 'make',
  model: 'model', modelname: 'model',
  variant: 'variant', version: 'variant', trim: 'variant',
  year: 'year', manufacturingyear: 'year', modelyear: 'year', yearofmanufacture: 'year', my: 'year',
  registrationnumber: 'registrationNumber', registrationno: 'registrationNumber', registration: 'registrationNumber',
  regnumber: 'registrationNumber', regno: 'registrationNumber', rcnumber: 'registrationNumber',
  fueltype: 'fuelType', fuel: 'fuelType',
  transmission: 'transmission', gearbox: 'transmission',
  vehiclecategory: 'category', category: 'category', bodytype: 'category', bodycategory: 'category',
  seatingcapacity: 'seatingCapacity', seats: 'seatingCapacity', seating: 'seatingCapacity',
  vehiclecolour: 'colour', vehiclecolor: 'colour', colour: 'colour', color: 'colour',
  exteriorcolour: 'colour', exteriorcolor: 'colour',
  price: 'price', priceperday: 'price', priceinr: 'price', priceperdayinr: 'price',
  description: 'description', notes: 'description', note: 'description',
  availability: 'availability', available: 'availability', vehicleavailability: 'availability', status: 'availability',
  imageurls: 'imageUrls', imageurl: 'imageUrls', images: 'imageUrls', imagelinks: 'imageUrls',
};

const IGNORED_SHEETS = ['instructions', 'instruction', 'readme', 'read me', 'notes', 'example', 'help'];

function cellValue(cell: ExcelJS.Cell): string | number | null {
  const v = cell.value;
  if (v == null) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    const anyV = v as { result?: string | number; text?: string; richText?: { text: string }[]; hyperlink?: string };
    if (anyV.result != null) return typeof anyV.result === 'number' ? anyV.result : String(anyV.result);
    if (anyV.richText) return anyV.richText.map((t) => t.text).join('');
    if (anyV.text) return anyV.text;
    if (anyV.hyperlink) return anyV.hyperlink;
    return null;
  }
  return v as string | number;
}

/**
 * Load a workbook, tolerating files whose XML uses namespace-prefixed element
 * names (valid OOXML that ExcelJS otherwise refuses to read).
 */
async function loadWorkbook(buffer: Buffer): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer as any);
    return wb;
  } catch {
    // retry after stripping element namespace prefixes
  }
  let zip: AdmZip;
  try {
    zip = new AdmZip(buffer);
  } catch {
    throw new BadRequestException('Could not read the file. Upload a valid .xlsx workbook.');
  }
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
  if (!changed) throw new BadRequestException('Could not read the file. Upload a valid .xlsx workbook.');
  const retry = new ExcelJS.Workbook();
  try {
    await retry.xlsx.load(zip.toBuffer() as any);
    return retry;
  } catch {
    throw new BadRequestException('Could not read the file. Upload a valid .xlsx workbook.');
  }
}

export interface ParsedVendorRow {
  row: number;
  sheet: string;
  input: VehicleRuleInput;
  sheetError?: string;
}

/** Parse an uploaded bulk-upload workbook into raw rows keyed by our field names. */
export async function parseVendorWorkbook(buffer: Buffer): Promise<ParsedVendorRow[]> {
  const wb = await loadWorkbook(buffer);
  const rows: ParsedVendorRow[] = [];

  for (const ws of wb.worksheets) {
    if (IGNORED_SHEETS.includes(ws.name.trim().toLowerCase())) continue;

    let headerRowNumber = 0;
    let columns = new Map<number, keyof VehicleRuleInput>();

    const maxScan = Math.min(ws.rowCount || 0, 10);
    for (let r = 1; r <= maxScan; r++) {
      const row = ws.getRow(r);
      const found = new Map<number, keyof VehicleRuleInput>();
      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        const raw = cellValue(cell);
        if (raw == null) return;
        const key = HEADER_ALIASES[normalizeHeader(String(raw))];
        if (key && ![...found.values()].includes(key)) found.set(colNumber, key);
      });
      if ([...found.values()].includes('make') && [...found.values()].includes('model')) {
        headerRowNumber = r;
        columns = found;
        break;
      }
    }

    if (!headerRowNumber) {
      // A sheet with data but no recognisable header still needs to surface an error.
      if (ws.actualRowCount && ws.actualRowCount > 0) {
        rows.push({
          row: 1,
          sheet: ws.name,
          input: {},
          sheetError: 'Header row not found. Download the template and keep the column headings.',
        });
      }
      continue;
    }

    for (let r = headerRowNumber + 1; r <= ws.rowCount; r++) {
      const sheetRow = ws.getRow(r);
      const input: VehicleRuleInput = {};
      let hasValue = false;
      for (const [col, key] of columns.entries()) {
        const raw = cellValue(sheetRow.getCell(col));
        if (raw !== null && String(raw).trim() !== '') hasValue = true;
        (input as Record<string, unknown>)[key] = raw ?? '';
      }
      if (!hasValue) continue;
      rows.push({ row: r, sheet: ws.name, input });
    }
  }

  if (rows.length === 0) {
    throw new BadRequestException('No vehicle rows found in the workbook. Fill in the template and upload it again.');
  }
  return rows;
}

const TEMPLATE_COLUMNS: { header: string; key: keyof VehicleRuleInput; width: number; required?: boolean }[] = [
  { header: 'Make *', key: 'make', width: 16, required: true },
  { header: 'Model *', key: 'model', width: 18, required: true },
  { header: 'Variant *', key: 'variant', width: 20, required: true },
  { header: 'Manufacturing Year *', key: 'year', width: 16, required: true },
  { header: 'Registration Number *', key: 'registrationNumber', width: 24, required: true },
  { header: 'Fuel Type *', key: 'fuelType', width: 14, required: true },
  { header: 'Transmission *', key: 'transmission', width: 14, required: true },
  { header: 'Vehicle Category *', key: 'category', width: 16, required: true },
  { header: 'Seating Capacity', key: 'seatingCapacity', width: 14 },
  { header: 'Vehicle Colour *', key: 'colour', width: 18, required: true },
  { header: 'Price (INR) *', key: 'price', width: 14, required: true },
  { header: 'Description', key: 'description', width: 34 },
  { header: 'Availability', key: 'availability', width: 14 },
  { header: 'Image URLs (optional, comma separated)', key: 'imageUrls', width: 36 },
];

/** Build the vendor bulk-upload workbook, scoped to the brands enabled for this vendor. */
export async function buildVendorVehicleTemplate(brands: VendorBrandOption[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'PrimeDrive4U';
  wb.created = new Date();

  const ws = wb.addWorksheet('Vehicles', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = TEMPLATE_COLUMNS.map((column) => ({ key: column.key, width: column.width }));

  const header = ws.getRow(1);
  header.height = 26;
  TEMPLATE_COLUMNS.forEach((column, index) => {
    const cell = header.getCell(index + 1);
    cell.value = column.header;
    cell.font = { bold: true, color: { argb: 'FF0B0E0C' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: column.required ? 'FFC8FF19' : 'FFE5E7E6' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = { bottom: { style: 'thin', color: { argb: 'FFBFC5BF' } } };
  });

  const addListValidation = (columnKey: keyof VehicleRuleInput, options: string[]) => {
    const col = TEMPLATE_COLUMNS.findIndex((c) => c.key === columnKey) + 1;
    if (!col) return;
    for (let r = 2; r <= 500; r++) {
      ws.getCell(r, col).dataValidation = {
        type: 'list',
        allowBlank: columnKey === 'availability',
        formulae: [`"${options.join(',')}"`],
      };
    }
  };
  addListValidation('fuelType', FUEL_TYPES);
  addListValidation('transmission', TRANSMISSION_TYPES);
  addListValidation('category', VEHICLE_CATEGORIES);
  addListValidation('availability', ['Available', 'Not available']);

  const instructions = wb.addWorksheet('Instructions');
  instructions.columns = [{ width: 110 }];
  const lines: string[] = [
    'PrimeDrive4U — Vendor Bulk Vehicle Upload Instructions',
    '',
    '1. Fill in the "Vehicles" sheet. One vehicle per row. Do not rename or delete the column headings.',
    '2. Required columns are marked * : Make, Model, Variant, Manufacturing Year, Registration Number, Fuel Type, Transmission, Vehicle Category, Vehicle Colour and Price (INR).',
    '3. Make must be one of the brands enabled for your vendor account (listed below). New brands cannot be created from this sheet.',
    '4. Model must belong to the selected Make. Use the exact model names listed below.',
    '5. Registration Number must be unique. Duplicate rows within the file or against existing inventory are rejected.',
    '6. Manufacturing Year must be a whole number between 1950 and next year.',
    '7. Seating Capacity (optional) must be 2–12. Availability defaults to Available; use Available or Not available.',
    '8. Image URLs are optional https links separated by commas (up to 6). You can also add photos from the vehicle page after upload.',
    '9. Upload the file on the Bulk Upload page to validate it. Only valid rows can be submitted for Master Admin approval. Nothing is published automatically.',
    '',
    'Brands enabled for your account and their models:',
  ];
  if (brands.length === 0) {
    lines.push('  (No brands assigned yet — contact the Master Admin.)');
  } else {
    for (const brand of brands) {
      lines.push(`  • ${brand.name}: ${brand.models.length ? brand.models.map((m) => m.name).join(', ') : '(no models configured — contact Master Admin)'}`);
    }
  }
  lines.push(
    '',
    'Example row:',
    `  Make: ${brands[0]?.name || 'Kia'} | Model: ${brands[0]?.models[0]?.name || 'Sonet'} | Variant: HTX Turbo | Manufacturing Year: 2024 | Registration Number: TN 01 AB 1234 | Fuel Type: Petrol | Transmission: Automatic | Vehicle Category: SUV | Seating Capacity: 5 | Vehicle Colour: Glacier White | Price (INR): 1250000 | Availability: Available`,
  );
  lines.forEach((line, index) => {
    const cell = instructions.getCell(index + 1, 1);
    cell.value = line;
    cell.alignment = { wrapText: true, vertical: 'top' };
    if (index === 0) cell.font = { bold: true, size: 14 };
  });

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}
