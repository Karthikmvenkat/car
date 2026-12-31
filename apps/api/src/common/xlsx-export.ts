import * as ExcelJS from 'exceljs';

/** One column of an export: the heading, and how to read it off a row. */
export type ExportColumn<T> = {
  header: string;
  value: (row: T) => string | number | Date | null | undefined;
  width?: number;
};

const formatCell = (value: string | number | Date | null | undefined) => {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 19).replace('T', ' ');
  return value;
};

/**
 * Turn a list of records into a one-sheet workbook with a frozen, bold
 * heading row. Everything an admin can see in a list they can take away as a
 * spreadsheet, so each list gives its own columns rather than dumping the
 * raw database row: an export is for reading, not for re-importing.
 */
export async function buildExportWorkbook<T>(
  sheetName: string,
  columns: ExportColumn<T>[],
  rows: T[],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();
  // Sheet names cannot hold : \ / ? * [ ] and cap at 31 characters.
  const sheet = workbook.addWorksheet(sheetName.replace(/[:\\/?*[\]]/g, ' ').slice(0, 31) || 'Export');

  sheet.columns = columns.map((column) => ({
    header: column.header,
    key: column.header,
    width: column.width ?? Math.min(Math.max(column.header.length + 4, 12), 40),
  }));

  for (const row of rows) {
    sheet.addRow(columns.map((column) => formatCell(column.value(row))));
  }

  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  if (rows.length) {
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  }

  return (await workbook.xlsx.writeBuffer()) as Buffer;
}

/** A filename that sorts by date and never collides across exports. */
export function exportFilename(list: string) {
  const stamp = new Date().toISOString().slice(0, 10);
  return `primedrive-${list}-${stamp}.xlsx`;
}
