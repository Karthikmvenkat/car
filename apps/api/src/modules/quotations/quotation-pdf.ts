import { BadRequestException } from '@nestjs/common';
import PDFDocument = require('pdfkit');
import { openSync } from 'fontkit';
import { existsSync } from 'node:fs';
const sharp: typeof import('sharp').default = require('sharp');
import { resolve } from 'node:path';
import { CreateQuotationRevisionDto } from './quotations.dto';

export const MAX_TOTAL = 2_000_000_000;
export function quotationTotal(items: CreateQuotationRevisionDto['items']) {
  let charges = 0,
    discounts = 0;
  for (const item of items) {
    if (
      !Number.isSafeInteger(item.amountPaise) ||
      item.amountPaise < 0 ||
      item.amountPaise > MAX_TOTAL
    )
      throw new BadRequestException('Invalid quotation amount');
    if (item.kind === 'CHARGE') charges += item.amountPaise;
    else if (item.kind === 'DISCOUNT') discounts += item.amountPaise;
    else throw new BadRequestException('Invalid quotation item');
  }
  if (
    !items.length ||
    items.length > 20 ||
    charges > MAX_TOTAL ||
    discounts >= charges
  )
    throw new BadRequestException(
      'Charges must exceed discounts and the total must be within INR 2 crore',
    );
  return {
    chargesPaise: charges,
    discountsPaise: discounts,
    totalPaise: charges - discounts,
  };
}
/** Dealer-sheet rupee format: whole rupees print without decimals. */
export const rs = (paise: number) => {
  const fractionDigits = paise % 100 === 0 ? 0 : 2;
  return (
    'Rs. ' +
    (paise / 100).toLocaleString('en-IN', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    })
  );
};
export interface QuoteSnapshot extends Omit<
  CreateQuotationRevisionDto,
  'expectedVersion' | 'reviewed'
> {
  templateVersion: number;
  currency: 'INR';
  reference: string;
  number: number;
  issuedAt: string;
  vehicle: {
    title: string;
    variant: string;
    colour: string;
    slug: string;
    brandName?: string;
    modelName?: string;
    year?: number;
  };
  phone: string;
  email: string;
  registrationState?: string;
  chargesPaise: number;
  discountsPaise: number;
  totalPaise: number;
}
let fontPath: string | undefined;
function quotationFont() {
  if (!fontPath)
    fontPath = [
      resolve(__dirname, '../../../assets/fonts/NotoSans-Regular.ttf'),
      resolve(process.cwd(), 'assets/fonts/NotoSans-Regular.ttf'),
    ].find(existsSync);
  if (!fontPath) throw new Error('Quotation font is not packaged');
  return fontPath;
}
export async function normalizeQuotationImage(value?: string): Promise<string> {
  if (!value) return '';
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(
    value,
  );
  if (!match || value.length > 700000)
    throw new BadRequestException('Upload a PNG or JPEG car photo up to 512 KB');
  const input = Buffer.from(match[2], 'base64');
  if (input.length > 512 * 1024)
    throw new BadRequestException('Car photo must be at most 512 KB');
  try {
    const options = {
      limitInputPixels: 16_000_000,
      failOn: 'warning' as const,
    };
    const metadata = await sharp(input, options).metadata();
    if (
      !['png', 'jpeg'].includes(metadata.format ?? '') ||
      (metadata.pages ?? 1) !== 1
    )
      throw new Error('Invalid image format');
    const output = await sharp(input, options)
      .rotate()
      .resize(512, 320, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .toBuffer();
    return 'data:image/jpeg;base64,' + output.toString('base64');
  } catch {
    throw new BadRequestException(
      'Upload a valid, non-animated PNG or JPEG car photo up to 16 megapixels',
    );
  }
}

type Weight = 'body' | 'bold';
type Align = 'left' | 'right' | 'center';
interface TextOp {
  t: 'text';
  text: string;
  x: number;
  y: number;
  w: number;
  size: number;
  color: string;
  weight: Weight;
  align: Align;
  spacing: number;
}
type Op =
  | TextOp
  | {
      t: 'rect';
      x: number;
      y: number;
      w: number;
      h: number;
      r: number;
      fill?: string;
      stroke?: string;
    }
  | {
      t: 'rule';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      width: number;
      color: string;
    }
  | {
      t: 'icon';
      kind: string;
      x: number;
      y: number;
      size: number;
      color: string;
    }
  | { t: 'swatch'; x: number; y: number; r: number; fill: string }
  | { t: 'photo'; x: number; y: number; w: number; h: number; r: number }
  | { t: 'logo'; x: number; y: number; w: number; h: number };

export async function renderQuotation(
  snapshot: QuoteSnapshot,
): Promise<Buffer> {
  const image = await normalizeQuotationImage(snapshot.vehicleImageDataUrl);
  const font = quotationFont();
  const face = openSync(font);
  if (!('hasGlyphForCodePoint' in face))
    throw new Error('Invalid quotation font');
  const fields = [
    snapshot.customerName,
    snapshot.customerLocation,
    snapshot.issuerName,
    snapshot.issuerAddress,
    snapshot.issuerContact,
    snapshot.phone,
    snapshot.email,
    snapshot.registrationState ?? '',
    snapshot.vehicle.title,
    snapshot.vehicle.brandName ?? '',
    snapshot.vehicle.modelName ?? '',
    snapshot.vehicle.variant,
    snapshot.vehicle.colour,
    snapshot.deliveryEstimate ?? '',
    snapshot.terms,
    snapshot.bankingDetails ?? '',
    snapshot.companyRegistration ?? '',
    ...snapshot.items.flatMap((i) => [i.label, i.note ?? '']),
  ];
  for (const text of fields)
    for (const char of text)
      if (
        !/[\r\n\t]/.test(char) &&
        !face.hasGlyphForCodePoint(char.codePointAt(0)!)
      )
        throw new BadRequestException(
          'Quotation contains unsupported characters. Use an English transliteration for this document.',
        );

  const doc = new PDFDocument({
    size: 'A4',
    margin: 0,
    info: {
      Title: 'PrimeDrive4U proforma invoice',
      Author: snapshot.issuerName,
    },
  });
  const chunks: Buffer[] = [];
  let bytes = 0;
  const complete = new Promise<Buffer>((res, rej) => {
    doc.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > 2 * 1024 * 1024)
        doc.destroy(new Error('Quotation exceeds PDF size limit'));
      else chunks.push(chunk);
    });
    doc.on('end', () => res(Buffer.concat(chunks)));
    doc.on('error', rej);
  });
  doc.font(font);
  const bold = font.replace('NotoSans-Regular.ttf', 'NotoSans-Bold.ttf');
  doc.registerFont('body', font);
  doc.registerFont('bold', existsSync(bold) ? bold : font);

  // PrimeDrive4U storefront palette (apps/web/tailwind.config.ts).
  const forest = '#0B2E1A';
  const accent = '#1F6B3A';
  const pale = '#F3F8EF';
  const border = '#DCEBD5';
  const ink = '#151B17';
  const muted = '#68716A';
  const white = '#FFFFFF';
  const credit = '#A8443C';

  const PAGE_W = doc.page.width;
  const PAGE_H = doc.page.height;
  const left = 40;
  const right = PAGE_W - 40;
  const width = right - left;
  const railW = 205;
  const mainX = left + railW + 16;
  const mainW = right - mainX;

  const MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const prettyDate = (iso: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return match
      ? `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`
      : iso;
  };
  const issued = snapshot.issuedAt.slice(0, 10);
  // Nearest store-readable swatch for the paint name; never a claim about the
  // exact factory colour.
  const paintColour = (name: string) => {
    const text = name.toLowerCase();
    if (/black|obsidian|noir|ebony/.test(text)) return '#1E1E1E';
    if (/white|pearl|ivory|snow/.test(text)) return '#F1F1EE';
    if (/silver|grey|gray|graphite|steel|titanium/.test(text)) return '#A7ADB3';
    if (/blue|teal|cyan|azure/.test(text)) return '#3A6FA5';
    if (/red|maroon|wine|crimson/.test(text)) return '#A8443C';
    if (/brown|bronze|khaki|beige|sand|camel|coffee/.test(text)) return '#A98B5F';
    if (/green|olive|sage|forest/.test(text)) return '#4E7A4A';
    if (/gold|yellow|mustard/.test(text)) return '#C9A227';
    if (/orange|copper/.test(text)) return '#C4703D';
    return accent;
  };

  const company =
    snapshot.issuerName.replace(/\s+/g, ' ').trim() || 'PRIMEDRIVE4U';
  const registration = (snapshot.companyRegistration ?? '')
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);
  const offices = snapshot.issuerAddress
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const stripYear = (value: string) =>
    value
      .replace(/\b(?:19|20)\d{2}\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  let vehicleName =
    stripYear(snapshot.vehicle.modelName ?? '') ||
    stripYear(snapshot.vehicle.title) ||
    'Vehicle';
  const brandLine = stripYear(snapshot.vehicle.brandName ?? '');
  if (
    brandLine &&
    vehicleName.toLowerCase().startsWith(brandLine.toLowerCase() + ' ')
  )
    vehicleName = vehicleName.slice(brandLine.length + 1).trim();
  if (
    brandLine &&
    !vehicleName.toLowerCase().startsWith(brandLine.toLowerCase())
  )
    vehicleName = `${brandLine} ${vehicleName}`.trim();
  const variant = snapshot.vehicle.variant.trim();
  const colour = snapshot.vehicle.colour.trim();
  const registrationState = (snapshot.registrationState ?? '').trim();
  const deliveryLine = (snapshot.deliveryEstimate ?? '').trim();
  const clauses = snapshot.terms
    .split('\n')
    .flatMap((line) => line.split(/\s+(?=\d+[.)]\s)/))
    .map((line) => line.replace(/^\s*\d+[.)]\s*/, '').trim())
    .filter(Boolean);
  const bankRows = (snapshot.bankingDetails ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): [string, string] => {
      const match = /^([^:]{1,60})\s*:\s*(.+)$/.exec(line);
      return match ? [match[1].trim(), match[2].trim()] : ['', line];
    });

  let photoBuffer: Buffer | undefined;
  let photoW = 512;
  let photoH = 320;
  if (image) {
    photoBuffer = Buffer.from(image.split(',')[1], 'base64');
    const meta = await sharp(photoBuffer).metadata();
    photoW = meta.width ?? 512;
    photoH = meta.height ?? 320;
  }

  const measure = (
    text: string,
    w: number,
    size: number,
    weight: Weight = 'body',
  ) => {
    doc.font(weight).fontSize(size);
    return doc.heightOfString(text, { width: w, lineGap: size * 0.26 });
  };
  const textWidth = (
    text: string,
    size: number,
    weight: Weight = 'body',
    spacing = 0,
  ) => {
    doc.font(weight).fontSize(size);
    return doc.widthOfString(text) + text.length * spacing;
  };
  const fitSize = (
    text: string,
    w: number,
    size: number,
    min: number,
    weight: Weight = 'bold',
    spacing = 0,
  ) => {
    let current = size;
    while (current > min && textWidth(text, current, weight, spacing) > w)
      current -= 0.2;
    return Math.max(min, current);
  };
  const txt = (
    text: string,
    x: number,
    y: number,
    w: number,
    size: number,
    color = ink,
    weight: Weight = 'body',
    align: Align = 'left',
    spacing = 0,
  ): TextOp => ({
    t: 'text',
    text,
    x,
    y,
    w,
    size,
    color,
    weight,
    align,
    spacing,
  });

  const layout = (k: number) => {
    const s = (v: number) => v * k;
    const ops: Op[] = [];
    const contentTop = s(88);

    // Reserve the page foot first so content can never spill onto a second page.
    const footerLines = [
      {
        text: company.toUpperCase(),
        size: s(7.8),
        color: forest,
        weight: 'bold' as Weight,
        gap: s(3),
        spacing: s(0.9),
      },
      ...offices.map((office) => ({
        text: office,
        size: s(6.2),
        color: muted,
        weight: 'body' as Weight,
        gap: s(1.5),
        spacing: 0,
      })),
      {
        text: snapshot.issuerContact ? `Contact ${snapshot.issuerContact}` : '',
        size: s(6.2),
        color: muted,
        weight: 'body' as Weight,
        gap: s(2.5),
        spacing: 0,
      },
      {
        text: registration.join('  |  '),
        size: s(5.9),
        color: accent,
        weight: 'body' as Weight,
        gap: 0,
        spacing: s(0.3),
      },
    ].filter((line) => line.text);
    let footerH = s(16);
    for (const line of footerLines)
      footerH += measure(line.text, width, line.size, line.weight) + line.gap;
    const footerTop = PAGE_H - footerH - s(8);
    const contentBottom = footerTop - s(14);
    ops.push({
      t: 'rect',
      x: 0,
      y: footerTop,
      w: PAGE_W,
      h: footerH + s(8),
      r: 0,
      fill: pale,
    });
    ops.push({
      t: 'rule',
      x1: 0,
      y1: footerTop,
      x2: PAGE_W,
      y2: footerTop,
      width: 0.9,
      color: forest,
    });
    let fy = footerTop + s(9);
    for (const line of footerLines) {
      ops.push(
        txt(
          line.text,
          left,
          fy,
          width,
          line.size,
          line.color,
          line.weight,
          'center',
          line.spacing,
        ),
      );
      fy += measure(line.text, width, line.size, line.weight) + line.gap;
    }

    ops.push({
      t: 'rect',
      x: 0,
      y: 0,
      w: PAGE_W,
      h: s(3.2),
      r: 0,
      fill: forest,
    });
    ops.push({
      t: 'rect',
      x: PAGE_W * 0.62,
      y: 0,
      w: PAGE_W * 0.38,
      h: s(3.2),
      r: 0,
      fill: accent,
    });
    const logoW = s(140);
    ops.push({ t: 'logo', x: left, y: s(15), w: logoW, h: logoW / (1400 / 142) });
    const dividerX = left + logoW + s(11);
    ops.push({
      t: 'rule',
      x1: dividerX,
      y1: s(17),
      x2: dividerX,
      y2: s(47),
      width: 0.7,
      color: border,
    });
    const chipW = s(200);
    const chipX = right - chipW;
    const titleX = dividerX + s(11);
    const titleW = chipX - titleX - s(10);
    ops.push(
      txt(
        'PROFORMA INVOICE',
        titleX,
        s(20),
        titleW,
        fitSize('PROFORMA INVOICE', titleW, s(12.4), s(7), 'bold', s(1.1)),
        forest,
        'bold',
        'left',
        s(1.1),
      ),
    );
    const subtitle = `Price quote for ${vehicleName}`;
    ops.push(
      txt(
        subtitle,
        titleX,
        s(38),
        titleW,
        fitSize(subtitle, titleW, s(7.2), s(5)),
        muted,
      ),
    );
    ops.push({
      t: 'rect',
      x: chipX,
      y: s(11),
      w: chipW,
      h: s(56),
      r: s(5),
      fill: pale,
      stroke: border,
    });
    const reference = `${snapshot.reference} / R${snapshot.number}`;
    ops.push(
      txt(
        'INVOICE NO',
        chipX + s(9),
        s(17),
        chipW - s(18),
        s(5.4),
        muted,
        'bold',
        'left',
        s(0.5),
      ),
    );
    ops.push(
      txt(
        reference,
        chipX + s(9),
        s(24),
        chipW - s(18),
        fitSize(reference, chipW - s(18), s(7.2), s(4.4)),
        ink,
        'bold',
      ),
    );
    const dates: [string, string][] = [
      ['DATE', prettyDate(issued)],
      ['VALID TILL', prettyDate(snapshot.validUntil)],
    ];
    const dateColW = (chipW - s(18)) / 2;
    dates.forEach(([label, value], index) => {
      const cx = chipX + s(9) + index * dateColW;
      ops.push(
        txt(label, cx, s(40), dateColW - s(6), s(5.4), muted, 'bold', 'left', s(0.5)),
      );
      ops.push(
        txt(
          value,
          cx,
          s(47),
          dateColW - s(6),
          fitSize(value, dateColW - s(6), s(7), s(4.6)),
          ink,
          'bold',
        ),
      );
    });
    ops.push({
      t: 'rule',
      x1: left,
      y1: s(72),
      x2: right,
      y2: s(72),
      width: 0.6,
      color: border,
    });

    // Left rail: customer, vehicle, then the dealer's "please note" clauses.
    let yL = contentTop;
    ops.push(
      txt(
        'PREPARED FOR',
        left,
        yL,
        railW,
        s(5.8),
        accent,
        'bold',
        'left',
        s(1.2),
      ),
    );
    yL += s(11);
    ops.push(txt(snapshot.customerName, left, yL, railW, s(10.6), ink, 'bold'));
    yL += measure(snapshot.customerName, railW, s(10.6), 'bold') + s(4);
    if (snapshot.customerLocation) {
      ops.push(txt(snapshot.customerLocation, left, yL, railW, s(7.4), muted));
      yL += measure(snapshot.customerLocation, railW, s(7.4)) + s(5);
    }
    const contacts: [string, string][] = [
      ['phone', snapshot.phone],
      ['mail', snapshot.email],
    ];
    for (const [kind, value] of contacts) {
      if (!value) continue;
      ops.push({
        t: 'icon',
        kind,
        x: left,
        y: yL + s(0.6),
        size: s(7),
        color: accent,
      });
      ops.push(txt(value, left + s(11), yL, railW - s(11), s(6.8), muted));
      yL += Math.max(measure(value, railW - s(11), s(6.8)), s(9)) + s(2);
    }
    yL += s(9);

    const pad = s(10);
    const innerW = railW - pad * 2;
    const panelTop = yL;
    const panelOps: Op[] = [];
    let py = panelTop + pad;
    if (photoBuffer) {
      panelOps.push({
        t: 'photo',
        x: left + pad,
        y: py,
        w: innerW,
        h: s(92),
        r: s(4),
      });
      py += s(92) + s(8);
    }
    panelOps.push(txt(vehicleName, left + pad, py, innerW, s(9.4), ink, 'bold'));
    py += measure(vehicleName, innerW, s(9.4), 'bold') + s(3);
    if (variant) {
      panelOps.push(txt(variant, left + pad, py, innerW, s(7.2), muted));
      py += measure(variant, innerW, s(7.2)) + s(3);
    }
    if (colour) {
      panelOps.push({
        t: 'swatch',
        x: left + pad + s(3.6),
        y: py + s(3.4),
        r: s(3.4),
        fill: paintColour(colour),
      });
      panelOps.push(
        txt(colour, left + pad + s(12), py, innerW - s(12), s(7.2), ink),
      );
      py += Math.max(measure(colour, innerW - s(12), s(7.2)), s(8)) + s(3);
    }
    const facts: [string, string][] = [
      ['pin', registrationState ? `Registration: ${registrationState}` : ''],
      ['truck', deliveryLine ? `Est. delivery: ${deliveryLine}` : ''],
    ];
    for (const [kind, value] of facts) {
      if (!value) continue;
      panelOps.push({
        t: 'icon',
        kind,
        x: left + pad,
        y: py + s(0.4),
        size: s(7.4),
        color: accent,
      });
      panelOps.push(
        txt(value, left + pad + s(12), py, innerW - s(12), s(7), muted),
      );
      py += Math.max(measure(value, innerW - s(12), s(7)), s(9)) + s(2.5);
    }
    const panelH = py + pad - panelTop;
    ops.push({
      t: 'rect',
      x: left,
      y: panelTop,
      w: railW,
      h: panelH,
      r: s(6),
      fill: pale,
      stroke: border,
    });
    ops.push(...panelOps);
    yL = panelTop + panelH + s(13);

    ops.push(
      txt('PLEASE NOTE', left, yL, railW, s(7.6), ink, 'bold', 'left', s(1)),
    );
    yL += s(11);
    ops.push({
      t: 'rule',
      x1: left,
      y1: yL - s(3),
      x2: left + railW,
      y2: yL - s(3),
      width: 0.5,
      color: border,
    });
    clauses.forEach((clause, index) => {
      const h = measure(clause, railW - s(15), s(7.1));
      ops.push(txt(`${index + 1}.`, left, yL, s(12), s(7), accent, 'bold'));
      ops.push(txt(clause, left + s(15), yL, railW - s(15), s(7.1), ink));
      yL += Math.max(h, s(9)) + s(3.5);
    });

    // Right column: particulars, recap, total, banking and sign-off.
    let yR = contentTop;
    ops.push(
      txt(
        'PRICE SUMMARY',
        mainX,
        yR,
        mainW,
        s(5.8),
        accent,
        'bold',
        'left',
        s(1.2),
      ),
    );
    yR += s(11);
    ops.push({
      t: 'rect',
      x: mainX,
      y: yR,
      w: mainW,
      h: s(17),
      r: s(3),
      fill: forest,
    });
    ops.push(
      txt(
        'PARTICULARS',
        mainX + s(8),
        yR + s(4.8),
        mainW - s(110),
        s(6.4),
        white,
        'bold',
        'left',
        s(0.7),
      ),
    );
    ops.push(
      txt(
        'AMOUNT (INR)',
        right - s(108),
        yR + s(4.8),
        s(100),
        s(6.4),
        white,
        'bold',
        'right',
        s(0.7),
      ),
    );
    yR += s(21);
    const amountW = s(104);
    const labelW = mainW - amountW - s(10);
    for (const item of snapshot.items) {
      const labelH = measure(item.label, labelW, s(7.8), 'bold');
      const discount = item.kind === 'DISCOUNT';
      const amount = (discount ? '- ' : '') + rs(item.amountPaise);
      const amountSize = fitSize(amount, amountW - s(6), s(8.6), s(5.4));
      const noteH = item.note
        ? measure(item.note, mainW - s(4), s(6.6)) + s(1.5)
        : 0;
      ops.push(txt(item.label, mainX, yR + s(4.5), labelW, s(7.8), ink, 'bold'));
      ops.push(
        txt(
          amount,
          right - amountW,
          yR + s(4.2),
          amountW - s(6),
          amountSize,
          discount ? credit : ink,
          'bold',
          'right',
        ),
      );
      if (item.note)
        ops.push(
          txt(
            item.note,
            mainX,
            yR + s(4.5) + labelH + s(1.5),
            mainW - s(4),
            s(6.6),
            muted,
          ),
        );
      yR += s(9) + labelH + noteH;
      ops.push({
        t: 'rule',
        x1: mainX,
        y1: yR,
        x2: right,
        y2: yR,
        width: 0.4,
        color: border,
      });
    }
    yR += s(7);
    const recap: [string, string, string][] = [
      ['Charges', rs(snapshot.chargesPaise), ink],
    ];
    if (snapshot.discountsPaise > 0)
      recap.push(['Discounts', `- ${rs(snapshot.discountsPaise)}`, credit]);
    for (const [label, value, color] of recap) {
      ops.push(
        txt(
          label,
          right - amountW - s(76),
          yR,
          s(76),
          s(6.8),
          muted,
          'body',
          'right',
        ),
      );
      ops.push(
        txt(
          value,
          right - amountW,
          yR - s(0.6),
          amountW - s(6),
          s(7.4),
          color,
          'bold',
          'right',
        ),
      );
      yR += s(11);
    }
    yR += s(3);
    const totalH = s(34);
    ops.push({
      t: 'rect',
      x: mainX,
      y: yR,
      w: mainW,
      h: totalH,
      r: s(5),
      fill: forest,
    });
    ops.push(
      txt(
        'TOTAL PAYABLE',
        mainX + s(12),
        yR + totalH / 2 - s(4.6),
        mainW * 0.5,
        s(7.2),
        white,
        'bold',
        'left',
        s(1),
      ),
    );
    const totalText = rs(snapshot.totalPaise);
    const totalSize = fitSize(totalText, mainW - s(124), s(13), s(7));
    ops.push(
      txt(
        totalText,
        mainX + s(112),
        yR + totalH / 2 - totalSize / 2 - s(1.5),
        mainW - s(124),
        totalSize,
        white,
        'bold',
        'right',
      ),
    );
    yR += totalH + s(11);

    if (bankRows.length) {
      const bankTop = yR;
      const bankOps: Op[] = [];
      let by = bankTop + s(9);
      bankOps.push({
        t: 'icon',
        kind: 'bank',
        x: mainX + s(9),
        y: by - s(1),
        size: s(8),
        color: accent,
      });
      bankOps.push(
        txt(
          'BANKING CREDENTIALS',
          mainX + s(21),
          by,
          mainW - s(30),
          s(6.6),
          accent,
          'bold',
          'left',
          s(0.8),
        ),
      );
      by += s(14);
      const keyW = s(74);
      const valueW = mainW - s(20) - keyW - s(6);
      for (const [label, value] of bankRows) {
        if (label) {
          bankOps.push(txt(`${label}:`, mainX + s(9), by, keyW, s(6.6), muted));
          bankOps.push(
            txt(
              value,
              mainX + s(9) + keyW + s(6),
              by,
              valueW,
              s(6.9),
              ink,
              'bold',
            ),
          );
          by +=
            Math.max(
              measure(value, valueW, s(6.9), 'bold'),
              measure(`${label}:`, keyW, s(6.6)),
              s(9),
            ) + s(2.5);
        } else {
          bankOps.push(
            txt(value, mainX + s(9), by, mainW - s(18), s(6.9), ink, 'bold'),
          );
          by +=
            Math.max(measure(value, mainW - s(18), s(6.9), 'bold'), s(9)) +
            s(2.5);
        }
      }
      const bankH = by + s(8) - bankTop;
      ops.push({
        t: 'rect',
        x: mainX,
        y: bankTop,
        w: mainW,
        h: bankH,
        r: s(6),
        fill: white,
        stroke: border,
      });
      ops.push(...bankOps);
      yR = bankTop + bankH + s(11);
    }

    const signW = s(160);
    ops.push(
      txt(
        `For ${company}`,
        right - signW,
        yR,
        signW,
        s(7.2),
        ink,
        'bold',
        'right',
      ),
    );
    ops.push({
      t: 'rule',
      x1: right - signW,
      y1: yR + s(17),
      x2: right,
      y2: yR + s(17),
      width: 0.6,
      color: muted,
    });
    ops.push(
      txt(
        'Authorised signatory',
        right - signW,
        yR + s(21),
        signW,
        s(6),
        muted,
        'body',
        'right',
        s(0.3),
      ),
    );
    yR += s(33);

    return { ops, bottom: Math.max(yL, yR), contentBottom };
  };

  let sheet: ReturnType<typeof layout> | undefined;
  for (const k of [1.15, 1.08, 1, 0.95, 0.9, 0.86, 0.82, 0.78, 0.74, 0.7]) {
    const candidate = layout(k);
    if (candidate.bottom <= candidate.contentBottom) {
      sheet = candidate;
      break;
    }
  }
  if (!sheet)
    throw new BadRequestException(
      'This quotation is too long for a single page. Shorten the terms, the line-item notes or the company address.',
    );

  // Official PrimeDrive4U lockup logo.
  const logoPath = [
    resolve(__dirname, '../../../assets/branding/primedrive-logo-dark.png'),
    resolve(process.cwd(), 'assets/branding/primedrive-logo-dark.png'),
    resolve(process.cwd(), 'apps/api/assets/branding/primedrive-logo-dark.png'),
  ].find(existsSync);
  const drawLogo = (x: number, top: number, width: number, height: number) => {
    if (logoPath) {
      doc.image(logoPath, x, top, { width, height });
      return;
    }
    const text = company.toUpperCase();
    const size = height * 0.46;
    doc
      .font('bold')
      .fontSize(size)
      .fillColor(forest)
      .text(text, x, top + height * 0.24, {
        width: 200,
        lineGap: size * 0.26,
        characterSpacing: 0.5,
      });
  };
  // Small line icons drawn on a 24-unit grid, scaled to `size`.
  const icon = (
    kind: string,
    x: number,
    top: number,
    size: number,
    color: string,
  ) => {
    const u = size / 24;
    const X = (v: number) => x + v * u;
    const Y = (v: number) => top + v * u;
    const S = (v: number) => v * u;
    doc
      .save()
      .lineWidth(Math.max(0.6, size * 0.085))
      .strokeColor(color)
      .fillColor(color)
      .lineCap('round')
      .lineJoin('round');
    switch (kind) {
      case 'truck':
        doc.roundedRect(X(2), Y(7), S(12), S(9), S(1.5)).stroke();
        doc
          .moveTo(X(14), Y(10))
          .lineTo(X(20), Y(10))
          .lineTo(X(22), Y(13))
          .lineTo(X(22), Y(16))
          .lineTo(X(14), Y(16))
          .closePath()
          .stroke();
        doc.circle(X(7), Y(18.5), S(1.9)).fill();
        doc.circle(X(18), Y(18.5), S(1.9)).fill();
        break;
      case 'pin':
        doc.circle(X(12), Y(9.5), S(4.2)).stroke();
        doc
          .moveTo(X(8.6), Y(12.4))
          .lineTo(X(12), Y(21.5))
          .lineTo(X(15.4), Y(12.4))
          .stroke();
        break;
      case 'bank':
        doc
          .moveTo(X(2.5), Y(8))
          .lineTo(X(12), Y(3))
          .lineTo(X(21.5), Y(8))
          .closePath()
          .stroke();
        doc
          .moveTo(X(5), Y(10))
          .lineTo(X(5), Y(18))
          .moveTo(X(9.5), Y(10))
          .lineTo(X(9.5), Y(18))
          .moveTo(X(14.5), Y(10))
          .lineTo(X(14.5), Y(18))
          .moveTo(X(19), Y(10))
          .lineTo(X(19), Y(18))
          .stroke();
        doc.moveTo(X(2.5), Y(21)).lineTo(X(21.5), Y(21)).stroke();
        break;
      case 'phone':
        doc
          .moveTo(X(7.5), Y(2.5))
          .lineTo(X(11), Y(2.5))
          .lineTo(X(13), Y(8))
          .lineTo(X(10), Y(10.5))
          .bezierCurveTo(X(11.5), Y(14.5), X(14.5), Y(17), X(18), Y(18))
          .lineTo(X(20), Y(14.5))
          .lineTo(X(22), Y(16))
          .lineTo(X(22), Y(19.5))
          .quadraticCurveTo(X(22), Y(21.5), X(20), Y(21.5))
          .bezierCurveTo(X(10), Y(21.5), X(2.5), Y(14), X(2.5), Y(4))
          .quadraticCurveTo(X(2.5), Y(2.5), X(4.5), Y(2.5))
          .lineTo(X(7.5), Y(2.5))
          .closePath()
          .stroke();
        break;
      case 'mail':
        doc.roundedRect(X(2.5), Y(5), S(19), S(14), S(2)).stroke();
        doc
          .moveTo(X(3.5), Y(6.5))
          .lineTo(X(12), Y(13))
          .lineTo(X(20.5), Y(6.5))
          .stroke();
        break;
      default:
        doc.circle(X(12), Y(12), S(2.2)).fill();
    }
    doc.restore();
  };

  for (const op of sheet.ops) {
    switch (op.t) {
      case 'text':
        doc
          .font(op.weight)
          .fontSize(op.size)
          .fillColor(op.color)
          .text(op.text, op.x, op.y, {
            width: op.w,
            lineGap: op.size * 0.26,
            align: op.align,
            characterSpacing: op.spacing,
          });
        break;
      case 'rect': {
        const shape =
          op.r > 0
            ? doc.roundedRect(op.x, op.y, op.w, op.h, op.r)
            : doc.rect(op.x, op.y, op.w, op.h);
        if (op.fill && op.stroke)
          shape.lineWidth(0.7).fillAndStroke(op.fill, op.stroke);
        else if (op.fill) shape.fill(op.fill);
        else if (op.stroke) shape.lineWidth(0.7).stroke(op.stroke);
        break;
      }
      case 'rule':
        doc
          .moveTo(op.x1, op.y1)
          .lineTo(op.x2, op.y2)
          .lineWidth(op.width)
          .strokeColor(op.color)
          .stroke();
        break;
      case 'icon':
        icon(op.kind, op.x, op.y, op.size, op.color);
        break;
      case 'swatch':
        doc
          .circle(op.x, op.y, op.r)
          .lineWidth(0.5)
          .fillAndStroke(op.fill, border);
        break;
      case 'photo': {
        if (!photoBuffer) break;
        const scale = Math.max(op.w / photoW, op.h / photoH);
        const drawW = photoW * scale;
        const drawH = photoH * scale;
        doc.save();
        doc.roundedRect(op.x, op.y, op.w, op.h, op.r).clip();
        doc.image(
          photoBuffer,
          op.x + (op.w - drawW) / 2,
          op.y + (op.h - drawH) / 2,
          { width: drawW, height: drawH },
        );
        doc.restore();
        break;
      }
      case 'logo':
        drawLogo(op.x, op.y, op.w, op.h);
        break;
    }
  }
  doc.end();
  return complete;
}