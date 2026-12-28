import * as ExcelJS from 'exceljs';
import { QuoteSnapshot } from './quotation-pdf';

/**
 * Renders the quotation as a proforma-invoice-style workbook, matching the
 * dealer's Excel format: company header, customer block, vehicle line,
 * PARTICULARS / PRICE table, grand total, terms, and bank details.
 */
export async function renderQuotationXlsx(
  snapshot: QuoteSnapshot,
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = snapshot.issuerName;
  wb.created = new Date(snapshot.issuedAt);
  const ws = wb.addWorksheet('PROFORMA INVOICE');

  const COLUMNS = [4, 24, 15, 20, 15, 14, 17]; // A..G
  COLUMNS.forEach((width, i) => {
    ws.getColumn(i + 1).width = width;
  });

  const thin = { style: 'thin' as const, color: { argb: 'FFDCEBD5' } };
  const borderAll: ExcelJS.Borders = {
    top: thin,
    left: thin,
    bottom: thin,
    right: thin,
    diagonal: {},
  };
  // CarPal storefront palette (forest / pale green).
  const navy = 'FF0B2E1A';
  const pale = 'FFF3F8EF';

  const put = (
    row: number,
    col: number,
    value: ExcelJS.CellValue,
    style: {
      font?: Partial<ExcelJS.Font>;
      alignment?: Partial<ExcelJS.Alignment>;
      border?: ExcelJS.Borders;
      fill?: ExcelJS.Fill;
      numFmt?: string;
    } = {},
  ) => {
    const cell = ws.getCell(row, col);
    cell.value = value;
    if (style.font) cell.font = style.font as ExcelJS.Font;
    if (style.alignment) cell.alignment = style.alignment as ExcelJS.Alignment;
    if (style.border) cell.border = style.border;
    if (style.fill) cell.fill = style.fill;
    if (style.numFmt) cell.numFmt = style.numFmt;
    return cell;
  };
  const outline = (r: number, fill?: ExcelJS.Fill) => {
    for (let c = 1; c <= 7; c++) {
      ws.getCell(r, c).border = borderAll;
      if (fill) ws.getCell(r, c).fill = fill;
    }
  };

  // ── Row 1: company block ────────────────────────────────────────────────
  const companyBlock = [
    snapshot.issuerName,
    snapshot.issuerAddress,
    snapshot.issuerContact,
    snapshot.companyRegistration,
  ]
    .filter(Boolean)
    .join('\n');
  ws.mergeCells('A1:G1');
  put(1, 1, companyBlock, {
    font: { size: 9, bold: true },
    alignment: { wrapText: true, vertical: 'top' },
  });
  ws.getRow(1).height = 12 * companyBlock.split('\n').length + 6;

  // ── Row 2: title ────────────────────────────────────────────────────────
  ws.mergeCells('A2:G2');
  put(2, 1, 'PROFORMA INVOICE', {
    font: { size: 14, bold: true },
    alignment: { horizontal: 'center', vertical: 'middle' },
  });
  ws.getRow(2).height = 22;

  // ── Rows 3–5: customer block ────────────────────────────────────────────
  const label = { font: { size: 10, bold: true } };
  const value = { font: { size: 10 } };
  const right = { horizontal: 'right' as const };

  ws.mergeCells('A3:B3');
  ws.mergeCells('C3:D3');
  put(3, 1, 'Customer Name:', label);
  put(3, 3, snapshot.customerName, value);
  put(3, 6, 'Date:', label);
  put(3, 7, new Date(snapshot.issuedAt), {
    font: { size: 10 },
    numFmt: 'dd-mm-yyyy',
    alignment: right,
  });

  ws.mergeCells('A4:B4');
  ws.mergeCells('C4:D5');
  put(4, 1, 'Address:', label);
  put(4, 3, snapshot.customerLocation, {
    font: { size: 10 },
    alignment: { wrapText: true, vertical: 'top' },
  });
  put(4, 6, 'Contact Mob No:', label);
  put(4, 7, snapshot.phone, { font: { size: 10 }, alignment: right });

  ws.mergeCells('A5:B5');
  put(5, 1, 'Email ID:', label);
  put(5, 7, snapshot.email, { font: { size: 10 }, alignment: right });

  // ── Row 6: vehicle details ──────────────────────────────────────────────
  const vehicleText = [
    `${snapshot.vehicle.title}  ${snapshot.vehicle.variant}`.trim(),
    snapshot.vehicle.colour,
  ]
    .filter(Boolean)
    .join('  ·  ');
  ws.mergeCells('A6:B6');
  ws.mergeCells('C6:G6');
  put(6, 1, 'Vehicle details:', label);
  put(6, 3, vehicleText, { font: { size: 10, bold: true } });

  // ── Row 7: table header ─────────────────────────────────────────────────
  ws.mergeCells('A7:F7');
  const headerFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: navy },
  };
  put(7, 1, 'PARTICULARS', {
    font: { size: 10, bold: true, color: { argb: 'FFFFFFFF' } },
    fill: headerFill,
    alignment: { horizontal: 'center' },
  });
  put(7, 7, 'PRICE', {
    font: { size: 10, bold: true, color: { argb: 'FFFFFFFF' } },
    fill: headerFill,
    alignment: { horizontal: 'center' },
  });
  ws.getRow(7).height = 18;

  // ── Rows 8+: line items ─────────────────────────────────────────────────
  const rupees = (paise: number) => Math.round(paise) / 100;
  let row = 8;
  snapshot.items.forEach((item, index) => {
    const zebra: ExcelJS.Fill | undefined =
      index % 2
        ? { type: 'pattern', pattern: 'solid', fgColor: { argb: pale } }
        : undefined;
    ws.mergeCells(`B${row}:F${row}`);
    put(row, 2, item.label, { font: { size: 10 } });
    put(
      row,
      7,
      rupees(item.amountPaise) * (item.kind === 'DISCOUNT' ? -1 : 1),
      { font: { size: 10 }, numFmt: '#,##,##0', alignment: right },
    );
    outline(row, zebra);
    if (item.note) {
      row += 1;
      ws.mergeCells(`B${row}:F${row}`);
      put(row, 2, item.note, {
        font: { size: 8, color: { argb: 'FF526781' } },
      });
      put(row, 7, '', {});
      outline(row, zebra);
    }
    row += 1;
  });

  // ── Grand total ─────────────────────────────────────────────────────────
  const totalBorder: ExcelJS.Borders = {
    ...borderAll,
    top: { style: 'double', color: { argb: navy } },
  };
  ws.mergeCells(`B${row}:F${row}`);
  put(row, 2, 'Grand Total', {
    font: { size: 11, bold: true },
    border: totalBorder,
    alignment: { horizontal: 'right' },
  });
  put(row, 7, rupees(snapshot.totalPaise), {
    font: { size: 11, bold: true },
    numFmt: '#,##,##0',
    alignment: right,
    border: totalBorder,
  });
  outline(row);
  ws.getRow(row).getCell(2).border = totalBorder;
  ws.getRow(row).getCell(7).border = totalBorder;
  row += 1;

  ws.mergeCells(`A${row}:G${row}`);
  put(row, 1, `Ref: ${snapshot.reference} / R${snapshot.number}   |   Valid until: ${snapshot.validUntil}   |   All amounts in INR`, {
    font: { size: 8, color: { argb: 'FF526781' } },
  });
  row += 2;

  // ── Terms ───────────────────────────────────────────────────────────────
  put(row, 1, 'TERMS AND CONDITIONS', { font: { size: 10, bold: true } });
  row += 1;
  const terms = (snapshot.terms || '')
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (/^[*•-]/.test(t) ? t : '* ' + t));
  if (snapshot.deliveryEstimate)
    terms.push(
      `* Tentative delivery of your vehicle: ${snapshot.deliveryEstimate}`,
    );
  for (const term of terms) {
    ws.mergeCells(`A${row}:G${row}`);
    put(row, 1, term, {
      font: { size: 9 },
      alignment: { wrapText: true, vertical: 'top' },
    });
    row += 1;
  }
  row += 1;

  // ── Bank details (left) + sign-off (right) ──────────────────────────────
  const bankLines = (snapshot.bankingDetails || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed = bankLines.map((line) => {
    const idx = line.indexOf(':');
    return idx > 0
      ? { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() }
      : { label: '', value: line };
  });
  const signOff = [
    'Thanking You',
    ` For ${snapshot.issuerName}`,
    ' Vehicle Sales Division',
  ];
  const blockRows = Math.max(parsed.length, signOff.length);
  for (let i = 0; i < blockRows; i++) {
    const bank = parsed[i];
    if (bank) {
      ws.mergeCells(`A${row}:B${row}`);
      put(row, 1, bank.label ? bank.label.toUpperCase() : '', {
        font: { size: 9, bold: true },
      });
      put(row, 3, bank.label ? ':' : '', { font: { size: 9 } });
      ws.mergeCells(`D${row}:E${row}`);
      put(row, 4, bank.value, { font: { size: 9 } });
    }
    const sign = signOff[i];
    if (sign)
      put(row, 7, sign, {
        font: { size: 9, bold: i === 1 },
        alignment: { horizontal: 'right' },
      });
    row += 1;
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}
