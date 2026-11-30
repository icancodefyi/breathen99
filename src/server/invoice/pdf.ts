import { PDFDocument, rgb, type PDFFont } from 'pdf-lib';
import { couponDiscountLabel } from '@/lib/pricing';
import fontkit from '@pdf-lib/fontkit';
import { business } from '@/config/business';
import { packDisplay } from '@/config/pricing';
import { siteConfig } from '@/config/site';
import { splitInclusiveTax } from '@/lib/tax';
import type { OrderDoc } from '@/server/models/types';
import { ext400Woff, ext500Woff, latin400Woff, latin500Woff } from './font-data';
import { logoPngBase64, logoSize } from './logo-data';

/**
 * Builds the customer's invoice as a one-page A4 PDF, in the storefront's look: the brand wordmark,
 * Inter Tight, grey uppercase labels, soft rounded panels and a dark ink total.
 * Everything printed comes from the order record; seller details come from src/config/business.ts and
 * anything not filled in there is left off.
 */

const W = 595.28;
const H = 841.89;
const M = 48;
const CW = W - M * 2;

const hex = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const C = {
  ink: hex('#0b0b0c'),
  ink2: hex('#4c4c52'),
  ink3: hex('#8b8b92'),
  line: hex('#e4e4e0'),
  surface: hex('#f4f4f2'),
  white: hex('#ffffff'),
  green: hex('#15703a'),
  greenBg: hex('#dff3e6'),
};

type Weight = 'r' | 'm';
type Align = 'left' | 'right';

const ist = (d: Date, opts: Intl.DateTimeFormatOptions) =>
  d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...opts });
const dateOnly = (d: Date) => ist(d, { day: '2-digit', month: 'short', year: 'numeric' });
const dateTime = (d: Date) => `${dateOnly(d)}, ${ist(d, { hour: '2-digit', minute: '2-digit', hour12: true })}`;
const money = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const paise = (p: number) => money(p / 100);

/** Rounded rectangle path (SVG, y-down) for drawSvgPath. */
const roundedRect = (w: number, h: number, r: number) =>
  `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;

export async function buildInvoicePdf(order: OrderDoc): Promise<Uint8Array> {
  if (!order.invoice?.number) throw new Error('Order has no invoice number');
  const inv = order.invoice;

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const page = doc.addPage([W, H]);
  const embed = (b64: string) => doc.embedFont(Buffer.from(b64, 'base64'), { subset: true });
  const fonts = {
    r: await embed(latin400Woff),
    m: await embed(latin500Woff),
    rx: await embed(ext400Woff),
    mx: await embed(ext500Woff),
  };
  const logo = await doc.embedPng(Buffer.from(logoPngBase64, 'base64'));

  // Each character is drawn from the main font if it has it, otherwise from the extended one (the rupee sign).
  // Anything neither font has (for example Devanagari) becomes "?" rather than a broken box.
  const latinChars = new Set(fonts.r.getCharacterSet());
  const extChars = new Set(fonts.rx.getCharacterSet());
  const runs = (text: string, weight: Weight) => {
    const out: { font: PDFFont; text: string }[] = [];
    for (const raw of text) {
      const cp = raw.codePointAt(0)!;
      const useLatin = latinChars.has(cp);
      const ch = useLatin || extChars.has(cp) ? raw : '?';
      const font = useLatin || !extChars.has(cp) ? fonts[weight] : fonts[weight === 'r' ? 'rx' : 'mx'];
      const last = out[out.length - 1];
      if (last && last.font === font) last.text += ch;
      else out.push({ font, text: ch });
    }
    return out;
  };
  const widthOf = (text: string, size: number, weight: Weight, tracking = 0) =>
    runs(text, weight).reduce((sum, r) => sum + r.font.widthOfTextAtSize(r.text, size), 0) +
    tracking * [...text].length;

  /** `top` is the baseline's distance from the top of the page. */
  const text = (
    s: string,
    x: number,
    top: number,
    o: { size?: number; weight?: Weight; color?: ReturnType<typeof rgb>; align?: Align; tracking?: number } = {},
  ) => {
    const size = o.size ?? 10;
    const weight = o.weight ?? 'r';
    const tracking = o.tracking ?? 0;
    let cx = o.align === 'right' ? x - widthOf(s, size, weight, tracking) : x;
    for (const run of runs(s, weight)) {
      if (tracking === 0) {
        page.drawText(run.text, { x: cx, y: H - top, size, font: run.font, color: o.color ?? C.ink });
        cx += run.font.widthOfTextAtSize(run.text, size);
      } else {
        for (const ch of run.text) {
          page.drawText(ch, { x: cx, y: H - top, size, font: run.font, color: o.color ?? C.ink });
          cx += run.font.widthOfTextAtSize(ch, size) + tracking;
        }
      }
    }
  };
  const label = (s: string, x: number, top: number, align: Align = 'left', color = C.ink3) =>
    text(s.toUpperCase(), x, top, { size: 7, weight: 'm', color, align, tracking: 1.3 });

  const wrap = (s: string, maxWidth: number, size: number, weight: Weight = 'r') => {
    const lines: string[] = [];
    let line = '';
    for (const word of s.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (widthOf(next, size, weight) <= maxWidth || !line) line = next;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  };
  const box = (x: number, top: number, w: number, h: number, r: number, color: ReturnType<typeof rgb>) =>
    page.drawSvgPath(roundedRect(w, h, r), { x, y: H - top, color, borderWidth: 0 });
  const rule = (top: number, x1 = M, x2 = W - M) =>
    page.drawLine({ start: { x: x1, y: H - top }, end: { x: x2, y: H - top }, thickness: 0.7, color: C.line });

  // ---- Header: wordmark on the left, document title and number on the right ----
  const logoW = 134;
  const logoH = (logoW * logoSize.height) / logoSize.width;
  page.drawImage(logo, { x: M, y: H - 46 - logoH, width: logoW, height: logoH });

  const hasGst = Boolean(business.gstin);
  label(hasGst ? 'Tax invoice' : 'Invoice', W - M, 52, 'right');
  text(inv.number, W - M, 74, { size: 17, weight: 'm', align: 'right' });
  rule(98);

  // ---- Key facts ----
  const paidAt = order.paidAt ?? inv.issuedAt;
  const cols = [M, M + 175, M + 350];
  label('Invoice date', cols[0], 124);
  text(dateOnly(inv.issuedAt), cols[0], 142, { size: 11, weight: 'm' });
  label('Order reference', cols[1], 124);
  text(order.publicId.slice(0, 8).toUpperCase(), cols[1], 142, { size: 11, weight: 'm' });
  label('Payment', cols[2], 124);
  box(cols[2], 130, 54, 19, 9.5, C.greenBg);
  text('PAID', cols[2] + 27 - widthOf('PAID', 8, 'm', 1) / 2, 142.6, {
    size: 8,
    weight: 'm',
    color: C.green,
    tracking: 1,
  });

  // ---- Billed to / Sold by ----
  const gap = 14;
  const panelW = (CW - gap) / 2;
  const pad = 18;
  const inner = panelW - pad * 2;
  const c = order.customer;
  const biz = order.business;
  const sameShip =
    !biz || (biz.billing.address === c.address && biz.billing.pin === c.pin && biz.billing.city === c.city);
  const billed: { t: string; strong?: boolean }[] = biz
    ? [
        { t: biz.companyName, strong: true },
        ...(biz.gstin ? [{ t: `GSTIN: ${biz.gstin}` }] : []),
        ...wrap(biz.billing.address, inner, 9.5).map((t) => ({ t })),
        { t: `${biz.billing.city}, ${biz.billing.state} – ${biz.billing.pin}` },
        { t: `Contact: ${c.name} · ${c.phone}` },
        ...(sameShip
          ? []
          : [
              { t: 'Ship to:', strong: true },
              ...wrap(c.address, inner, 9.5).map((t) => ({ t })),
              { t: `${c.city}, ${c.state} – ${c.pin}` },
            ]),
      ]
    : [
        { t: c.name, strong: true },
        ...wrap(c.address, inner, 9.5).map((t) => ({ t })),
        { t: `${c.city}, ${c.state} – ${c.pin}` },
        { t: `Phone: ${c.phone}` },
        ...(c.email ? [{ t: c.email }] : []),
      ];
  const sold: { t: string; strong?: boolean }[] = [
    { t: business.legalName, strong: true },
    ...business.addressLines.flatMap((l) => wrap(l, inner, 9.5).map((t) => ({ t }))),
    ...(business.gstin ? [{ t: `GSTIN: ${business.gstin}` }] : []),
    { t: business.email },
    { t: business.phone },
    { t: business.website },
  ];
  const lead = 14;
  const panelTop = 172;
  const panelH = pad + 14 + Math.max(billed.length, sold.length) * lead + pad - 4;
  const drawParty = (x: number, title: string, lines: { t: string; strong?: boolean }[]) => {
    box(x, panelTop, panelW, panelH, 16, C.surface);
    label(title, x + pad, panelTop + pad + 6);
    lines.forEach((l, i) =>
      text(l.t, x + pad, panelTop + pad + 26 + i * lead, {
        size: l.strong ? 11 : 9.5,
        weight: l.strong ? 'm' : 'r',
        color: l.strong ? C.ink : C.ink2,
      }),
    );
  };
  drawParty(M, biz ? 'Bill to' : 'Billed & delivered to', billed);
  drawParty(M + panelW + gap, 'Sold by', sold);

  // ---- Item ----
  const p = order.pricing;
  const tableTop = panelTop + panelH + 30;
  const xQty = M + 300;
  const xMrp = M + 392;
  const xAmt = W - M;
  label('Item', M, tableTop);
  label('Qty', xQty, tableTop, 'right');
  if (p.mrpTotal) label('MRP', xMrp, tableTop, 'right');
  label('Amount', xAmt, tableTop, 'right');
  rule(tableTop + 10);

  const packLabel = packDisplay[order.qty]?.label ?? `${order.qty} cans`;
  const itemTop = tableTop + 34;
  text('breathEN™ 99% Pure Oxygen Canister', M, itemTop, { size: 11, weight: 'm' });
  text(`${packLabel} · ${order.qty} can${order.qty > 1 ? 's' : ''}`, M, itemTop + 15, { size: 9, color: C.ink3 });
  if (business.hsn) text(`HSN ${business.hsn}`, M, itemTop + 28, { size: 9, color: C.ink3 });
  text(String(order.qty), xQty, itemTop, { size: 10.5, align: 'right' });
  if (p.mrpTotal) text(money(p.mrpTotal), xMrp, itemTop, { size: 10.5, color: C.ink3, align: 'right' });
  text(money(p.packPrice), xAmt, itemTop, { size: 10.5, weight: 'm', align: 'right' });
  const tableBottom = itemTop + (business.hsn ? 44 : 30);
  rule(tableBottom);

  // ---- Payment details (left) and totals (right) ----
  const blockTop = tableBottom + 24;
  const payW = 258;
  const totW = 218;
  const totX = W - M - totW;

  const payRows: [string, string][] = [
    ['Status', 'Paid'],
    ['Method', order.payment?.label ?? 'Online payment'],
    ['Amount paid', money(p.total)],
    ['Paid on', `${dateTime(paidAt)} IST`],
    ['Payment ID', order.razorpay.paymentId ?? '—'],
    ['Razorpay order', order.razorpay.orderId],
    ['Gateway', 'Razorpay · INR'],
  ];
  const valW = payW - pad * 2 - 84;
  const payLines = payRows.map(([k, v]) => ({ k, lines: wrap(v, valW, 9, 'm') }));
  const payH = pad + 16 + payLines.reduce((n, r) => n + r.lines.length * 12.5 + 4.5, 0) + pad - 8;
  box(M, blockTop, payW, payH, 16, C.surface);
  label('Payment details', M + pad, blockTop + pad + 6);
  let py = blockTop + pad + 28;
  for (const r of payLines) {
    text(r.k, M + pad, py, { size: 9, color: C.ink3 });
    r.lines.forEach((l, i) => text(l, M + pad + 84, py + i * 12.5, { size: 9, weight: 'm' }));
    py += r.lines.length * 12.5 + 4.5;
  }

  // Totals
  let ty = blockTop + 12;
  const row = (k: string, v: string, color = C.ink2) => {
    text(k, totX, ty, { size: 9.5, color });
    text(v, W - M, ty, { size: 9.5, color, align: 'right' });
    ty += 19;
  };
  // One discount line: the MRP less what the buyer pays, with the code named when one was used.
  if (p.mrpTotal) {
    row('MRP', money(p.mrpTotal));
    const off = p.mrpTotal - p.total;
    if (off > 0)
      row(p.couponAmt > 0 && p.couponCode ? `Discount (${p.couponCode})` : 'Discount', `−${money(off)}`, C.green);
  } else {
    row('Pack price', money(p.packPrice));
  }
  if (!p.mrpTotal && p.couponAmt > 0)
    row(
      `Coupon ${p.couponCode ?? ''} (${couponDiscountLabel(p.couponPct, p.couponFlat ?? 0)})`.trim(),
      `−${money(p.couponAmt)}`,
      C.green,
    );
  row('Delivery', 'Free');

  if (hasGst && business.gstRatePct > 0) {
    ty -= 4;
    rule(ty, totX, W - M);
    ty += 18;
    const sameState = business.state.trim().toLowerCase() === c.state.trim().toLowerCase();
    const t = splitInclusiveTax(p.total, business.gstRatePct, sameState);
    // All three lines always print: CGST and SGST for Maharashtra, IGST for every other state (the unused ones show 0).
    row('Taxable value', paise(t.taxablePaise));
    row(`CGST @ ${business.gstRatePct / 2}%`, paise(t.cgstPaise));
    row(`SGST @ ${business.gstRatePct / 2}%`, paise(t.sgstPaise));
    row(`IGST @ ${business.gstRatePct}%`, paise(t.igstPaise));
  }

  const totalTop = ty + 4;
  const totalH = 56;
  box(totX, totalTop, totW, totalH, 16, C.ink);
  label('Total paid', totX + 18, totalTop + 21, 'left', hex('#a9a9af'));
  text(money(p.total), W - M - 18, totalTop + 41, { size: 19, weight: 'm', color: C.white, align: 'right' });
  text(
    hasGst && business.gstRatePct > 0 ? 'Inclusive of GST' : 'Inclusive of all taxes',
    W - M,
    totalTop + totalH + 14,
    {
      size: 8.5,
      color: C.ink3,
      align: 'right',
    },
  );

  // ---- Footer ----
  const footTop = H - 92;
  rule(footTop);
  text('Thank you for choosing breathEN.', M, footTop + 26, { size: 11, weight: 'm' });
  text(siteConfig.tagline, M, footTop + 41, { size: 9, color: C.ink3 });
  text(business.email, W - M, footTop + 22, { size: 9, color: C.ink2, align: 'right' });
  text(business.phone, W - M, footTop + 35, { size: 9, color: C.ink2, align: 'right' });
  text(business.website, W - M, footTop + 48, { size: 9, color: C.ink2, align: 'right' });
  const fineprint = 'This is a computer-generated invoice and does not need a signature.';
  text(fineprint, (W - widthOf(fineprint, 7.5, 'r')) / 2, H - 22, { size: 7.5, color: C.ink3 });

  doc.setTitle(`Invoice ${inv.number}`);
  doc.setAuthor(siteConfig.name);
  doc.setProducer(siteConfig.name);
  doc.setCreator(siteConfig.name);
  doc.setCreationDate(inv.issuedAt);
  return doc.save();
}
