import { FLOWER_IMAGES } from "./images";

export type PdfItem = {
  nameSi: string; nameEn: string; colour: string; variety: string; quality: string;
  unit: string; qtyMilli: number; originalUnitPriceCents: number;
  finalUnitPriceCents: number; isCustomPrice: boolean; lineDiscountCents: number;
  lineTotalCents: number; imageKey: string | null; imageUrl: string | null;
};
export type PdfInvoice = {
  ref: string; kind: string; status: string; paymentStatus: string;
  customerName: string; customerPhone: string; customerAddress: string; customerType: string;
  subtotalCents: number; lineDiscountCents: number; invoiceDiscountCents: number;
  deliveryCents: number; packagingCents: number; otherChargesCents: number;
  roundingCents: number; taxCents: number; grandTotalCents: number; paidCents: number;
  notes: string; createdAt: string; finalizedAt: string | null; items: PdfItem[];
};

export const rs = (cents: number) =>
  `Rs. ${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const qtyFmt = (qtyMilli: number) => {
  const q = qtyMilli / 1000;
  return Number.isInteger(q) ? String(q) : q.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
};

const GREEN = "#244638";
const GOLD = "#C6A76B";
const INK = "#29332E";
const DIM = "#778078";

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawInvoice(inv: PdfInvoice, s: Record<string, string>, thermal: boolean): Promise<HTMLCanvasElement> {
  const W = thermal ? 576 : 1240;
  const pad = thermal ? 28 : 72;
  const rowH = thermal ? 64 : 84;
  const headH = thermal ? 300 : 330;
  const footH = thermal ? 330 : 430;
  const H = headH + inv.items.length * rowH + footH;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas unavailable");
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, W, H);
  const cx = W / 2;
  const right = W - pad;
  const date = new Date(inv.finalizedAt ?? inv.createdAt);
  const dateStr = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  // Header band
  c.fillStyle = GREEN;
  c.fillRect(0, 0, W, thermal ? 168 : 196);
  c.fillStyle = GOLD;
  c.fillRect(0, thermal ? 168 : 196, W, 5);
  c.textAlign = "center";
  c.fillStyle = "#F7F5EF";
  c.font = `700 ${thermal ? 40 : 58}px "Cormorant Garamond", Georgia, serif`;
  c.fillText(s.billingBusinessName || "S.A.R FLOWERS SHOP", cx, thermal ? 62 : 78);
  c.font = `500 ${thermal ? 21 : 27}px "DM Sans", sans-serif`;
  c.fillStyle = "#E4D5B8";
  c.fillText(s.billingTagline || "Fresh Flower Buying & Selling", cx, thermal ? 96 : 120);
  c.fillStyle = "#B8CBB7";
  c.font = `400 ${thermal ? 19 : 24}px "DM Sans", sans-serif`;
  c.fillText(s.billingAddress || "No. 13, Erabadda Road, Kappetipola, Sri Lanka.", cx, thermal ? 126 : 156);
  c.fillText(`Tel: ${s.billingPhone1 || "071 413 8877"} / ${s.billingPhone2 || "072 350 1073"}  ·  WhatsApp: ${s.billingWhatsapp || "+94 71 946 2424"}`, cx, thermal ? 152 : 184);

  let y = thermal ? 216 : 256;
  c.textAlign = "left";
  c.fillStyle = INK;
  c.font = `700 ${thermal ? 30 : 40}px "DM Sans", sans-serif`;
  c.fillText(inv.kind === "quotation" ? "QUOTATION" : "INVOICE", pad, y);
  c.textAlign = "right";
  c.font = `700 ${thermal ? 24 : 32}px "DM Sans", sans-serif`;
  c.fillStyle = GREEN;
  c.fillText(inv.ref, right, y);
  y += thermal ? 34 : 44;
  c.font = `400 ${thermal ? 20 : 25}px "DM Sans", sans-serif`;
  c.fillStyle = DIM;
  c.textAlign = "left";
  c.fillText(`Date: ${dateStr}  ${timeStr}`, pad, y);
  c.textAlign = "right";
  c.fillText(`Payment: ${inv.paymentStatus.toUpperCase()}`, right, y);
  y += thermal ? 32 : 42;
  c.textAlign = "left";
  c.fillStyle = INK;
  c.font = `600 ${thermal ? 21 : 27}px "Noto Sans Sinhala", "DM Sans", sans-serif`;
  const cust = inv.customerName || "Walk-in Customer";
  c.fillText(`Customer: ${cust}`, pad, y);
  if (inv.customerPhone) {
    c.textAlign = "right";
    c.font = `400 ${thermal ? 20 : 25}px "DM Sans", sans-serif`;
    c.fillText(inv.customerPhone, right, y);
  }
  if (inv.customerAddress) {
    y += thermal ? 28 : 36;
    c.textAlign = "left";
    c.fillStyle = DIM;
    c.font = `400 ${thermal ? 19 : 24}px "Noto Sans Sinhala", "DM Sans", sans-serif`;
    c.fillText(inv.customerAddress, pad, y);
  }

  // Table header
  y += thermal ? 24 : 34;
  const tableTop = y;
  c.fillStyle = "#EFF3EC";
  c.fillRect(pad - 8, tableTop - (thermal ? 26 : 34), W - pad * 2 + 16, thermal ? 40 : 50);
  c.fillStyle = GREEN;
  c.font = `700 ${thermal ? 18 : 23}px "DM Sans", sans-serif`;
  const colQty = thermal ? W - 300 : W - 470;
  const colPrice = thermal ? W - 210 : W - 330;
  c.textAlign = "left";
  c.fillText("ITEM", pad + (thermal ? 0 : 76), tableTop);
  c.textAlign = "right";
  c.fillText("QTY", colQty, tableTop);
  c.fillText("UNIT PRICE", colPrice, tableTop);
  c.fillText("TOTAL", right, tableTop);
  y = tableTop + (thermal ? 18 : 24);

  for (const [i, item] of inv.items.entries()) {
    const rowTop = y;
    if (!thermal) {
      const src = item.imageUrl ?? (item.imageKey ? FLOWER_IMAGES[item.imageKey] : null);
      if (src) {
        const img = await loadImg(src);
        if (img) {
          c.save();
          c.beginPath();
          c.roundRect(pad, rowTop + 6, 64, 64, 10);
          c.clip();
          c.drawImage(img, pad, rowTop + 6, 64, 64);
          c.restore();
        }
      }
    }
    const nameX = pad + (thermal ? 0 : 76);
    c.textAlign = "left";
    c.fillStyle = INK;
    c.font = `600 ${thermal ? 21 : 27}px "Noto Sans Sinhala", "DM Sans", sans-serif`;
    const detail = [item.colour, item.variety, item.quality].filter(Boolean).join(" · ");
    c.fillText(`${i + 1}. ${item.nameSi}${item.nameEn && item.nameEn !== item.nameSi ? ` (${item.nameEn})` : ""}`, nameX, rowTop + (thermal ? 26 : 34));
    c.fillStyle = DIM;
    c.font = `400 ${thermal ? 17 : 21}px "Noto Sans Sinhala", "DM Sans", sans-serif`;
    const sub = [detail, item.unit, item.isCustomPrice ? "CUSTOM PRICE" : "",
      item.lineDiscountCents > 0 ? `Discount −${rs(item.lineDiscountCents)}` : ""].filter(Boolean).join("  ·  ");
    if (sub) c.fillText(sub, nameX, rowTop + (thermal ? 50 : 64));
    c.textAlign = "right";
    c.fillStyle = INK;
    c.font = `500 ${thermal ? 20 : 26}px "DM Sans", sans-serif`;
    c.fillText(qtyFmt(item.qtyMilli), colQty, rowTop + (thermal ? 26 : 34));
    c.fillText(rs(item.finalUnitPriceCents), colPrice, rowTop + (thermal ? 26 : 34));
    c.font = `700 ${thermal ? 20 : 26}px "DM Sans", sans-serif`;
    c.fillText(rs(item.lineTotalCents), right, rowTop + (thermal ? 26 : 34));
    y += rowH;
    c.strokeStyle = "#DCE5DB";
    c.beginPath();
    c.moveTo(pad, y);
    c.lineTo(right, y);
    c.stroke();
  }

  // Totals
  y += thermal ? 36 : 48;
  const labelX = thermal ? W - 320 : W - 520;
  const totalLine = (label: string, value: string, bold = false, color = INK) => {
    c.textAlign = "left";
    c.fillStyle = color;
    c.font = `${bold ? "700" : "500"} ${thermal ? 21 : 27}px "Noto Sans Sinhala", "DM Sans", sans-serif`;
    c.fillText(label, labelX, y);
    c.textAlign = "right";
    c.fillText(value, right, y);
    y += thermal ? 32 : 42;
  };
  totalLine("Subtotal", rs(inv.subtotalCents));
  if (inv.lineDiscountCents > 0) totalLine("Item discounts", `− ${rs(inv.lineDiscountCents)}`);
  if (inv.invoiceDiscountCents > 0) totalLine("Discount", `− ${rs(inv.invoiceDiscountCents)}`);
  if (inv.deliveryCents > 0) totalLine("Delivery", rs(inv.deliveryCents));
  if (inv.packagingCents > 0) totalLine("Packaging", rs(inv.packagingCents));
  if (inv.otherChargesCents > 0) totalLine("Other charges", rs(inv.otherChargesCents));
  if (inv.taxCents > 0) totalLine(s.billingTaxName || "Tax", rs(inv.taxCents));
  if (inv.roundingCents !== 0) totalLine("Rounding", `${inv.roundingCents < 0 ? "− " : ""}${rs(Math.abs(inv.roundingCents))}`);
  c.strokeStyle = GOLD;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(labelX, y - (thermal ? 24 : 30));
  c.lineTo(right, y - (thermal ? 24 : 30));
  c.stroke();
  totalLine("GRAND TOTAL", rs(inv.grandTotalCents), true, GREEN);
  totalLine("Paid", rs(inv.paidCents));
  const balance = inv.grandTotalCents - inv.paidCents;
  totalLine("Balance", rs(Math.max(0, balance)), balance > 0, balance > 0 ? "#89726E" : INK);

  if (inv.notes) {
    y += 6;
    c.textAlign = "left";
    c.fillStyle = DIM;
    c.font = `400 ${thermal ? 19 : 24}px "Noto Sans Sinhala", "DM Sans", sans-serif`;
    c.fillText(`Note: ${inv.notes}`, pad, y);
    y += thermal ? 30 : 40;
  }

  y += thermal ? 16 : 24;
  c.textAlign = "center";
  c.fillStyle = GREEN;
  c.font = `600 ${thermal ? 22 : 29}px "Noto Sans Sinhala", "DM Sans", sans-serif`;
  c.fillText(s.billingFooter || "ස්තූතියි! Thank you for your business.", cx, y);
  y += thermal ? 30 : 40;
  c.fillStyle = DIM;
  c.font = `400 ${thermal ? 18 : 23}px "DM Sans", sans-serif`;
  c.fillText(`${s.billingBusinessName || "S.A.R FLOWERS SHOP"} · ${s.billingAddress || "No. 13, Erabadda Road, Kappetipola"}`, cx, y);
  y += thermal ? 26 : 34;
  c.fillText(`Tel: ${s.billingPhone1 || "071 413 8877"} / ${s.billingPhone2 || "072 350 1073"} · WhatsApp: ${s.billingWhatsapp || "+94 71 946 2424"}`, cx, y);
  if (s.billingNote) {
    y += thermal ? 26 : 34;
    c.fillText(s.billingNote, cx, y);
  }
  return canvas;
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PDF හදන්න බැරි වුණා"))), "image/jpeg", 0.92);
  });
}

/** Wrap a JPEG canvas image in a minimal one-page PDF (A4 or thermal width). */
async function jpegToPdf(jpeg: Blob, imgW: number, imgH: number, thermal: boolean): Promise<Blob> {
  const bytes = new Uint8Array(await jpeg.arrayBuffer());
  const pageW = thermal ? 226.77 : 595.28; // 80mm / A4 width in points
  const pageH = thermal ? (pageW * imgH) / imgW : 841.89;
  const drawH = thermal ? pageH : Math.min(pageH, (pageW * imgH) / imgW);
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (data: Uint8Array | string) => {
    const b = typeof data === "string" ? enc.encode(data) : data;
    parts.push(b);
    len += b.length;
  };
  const obj = (n: number, body: string) => {
    offsets[n] = len;
    push(`${n} 0 obj\n${body}\nendobj\n`);
  };
  push("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = len;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
  push(bytes);
  push("\nendstream\nendobj\n");
  const content = `q ${pageW.toFixed(2)} 0 0 ${drawH.toFixed(2)} 0 ${(pageH - drawH).toFixed(2)} cm /Im1 Do Q`;
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xrefAt = len;
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for (let n = 1; n <= 5; n++) xref += `${String(offsets[n] ?? 0).padStart(10, "0")} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

export async function invoicePdfBlob(inv: PdfInvoice, s: Record<string, string>, thermal: boolean): Promise<Blob> {
  const canvas = await drawInvoice(inv, s, thermal);
  const jpeg = await canvasToJpeg(canvas);
  return jpegToPdf(jpeg, canvas.width, canvas.height, thermal);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadInvoicePdf(inv: PdfInvoice, s: Record<string, string>, thermal = false) {
  const blob = await invoicePdfBlob(inv, s, thermal);
  downloadBlob(blob, `${inv.ref}${thermal ? "-receipt" : ""}.pdf`);
}

/** Simple text report PDF (lines of label/value), same canvas→PDF path. */
export async function downloadReportPdf(title: string, lines: string[], filename: string) {
  const W = 1240;
  const H = 220 + lines.length * 44 + 80;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = Math.max(H, 600);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas unavailable");
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, W, canvas.height);
  c.fillStyle = GREEN;
  c.fillRect(0, 0, W, 150);
  c.fillStyle = "#F7F5EF";
  c.textAlign = "left";
  c.font = `700 44px "Cormorant Garamond", Georgia, serif`;
  c.fillText("S.A.R FLOWERS SHOP", 72, 68);
  c.font = `600 32px "Noto Sans Sinhala", "DM Sans", sans-serif`;
  c.fillText(title, 72, 118);
  let y = 220;
  c.fillStyle = INK;
  for (const line of lines) {
    c.font = `500 27px "Noto Sans Sinhala", "DM Sans", sans-serif`;
    c.fillText(line, 72, y);
    y += 44;
  }
  const jpeg = await canvasToJpeg(canvas);
  const pdf = await jpegToPdf(jpeg, canvas.width, canvas.height, false);
  downloadBlob(pdf, filename);
}

export function whatsappMessage(inv: PdfInvoice, s: Record<string, string>): string {
  const date = new Date(inv.finalizedAt ?? inv.createdAt).toLocaleDateString("en-GB");
  const charges = inv.deliveryCents + inv.packagingCents + inv.otherChargesCents;
  const discount = inv.lineDiscountCents + inv.invoiceDiscountCents;
  return [
    "S.A.R FLOWERS SHOP",
    "",
    `Dear ${inv.customerName || "Customer"},`,
    "",
    "Thank you for purchasing from S.A.R Flowers Shop.",
    "",
    `Invoice Number: ${inv.ref}`,
    `Date: ${date}`,
    "",
    "Items:",
    ...inv.items.map((i) => `${i.nameEn || i.nameSi}${i.colour ? ` (${i.colour})` : ""} — ${qtyFmt(i.qtyMilli)} ${i.unit} — ${rs(i.lineTotalCents)}`),
    "",
    `Subtotal: ${rs(inv.subtotalCents)}`,
    `Discount: ${rs(discount)}`,
    `Additional Charges: ${rs(charges)}`,
    "",
    `GRAND TOTAL: ${rs(inv.grandTotalCents)}`,
    "",
    `Paid Amount: ${rs(inv.paidCents)}`,
    `Outstanding Balance: ${rs(Math.max(0, inv.grandTotalCents - inv.paidCents))}`,
    "",
    "Thank you for your business.",
    "",
    "S.A.R FLOWERS SHOP",
    s.billingAddress || "No. 13, Erabadda Road, Kappetipola.",
    "",
    `Telephone: ${s.billingPhone1 || "071 413 8877"}`,
    `WhatsApp: ${s.billingWhatsapp || "+94 71 946 2424"}`,
  ].join("\n");
}

export function slWhatsappDigits(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (/^94[1-9]\d{8}$/.test(d)) return d;
  if (/^0[1-9]\d{8}$/.test(d)) return `94${d.slice(1)}`;
  if (/^[1-9]\d{8}$/.test(d)) return `94${d}`;
  return null;
}

/**
 * Share the bill on WhatsApp. Uses Web Share API with the PDF file when the
 * device supports it; otherwise downloads the PDF and opens wa.me with the
 * prepared message, returning an instruction to attach the PDF manually.
 * Never claims the message was sent.
 */
export async function shareInvoiceWhatsApp(
  inv: PdfInvoice & { customerWhatsapp: string },
  s: Record<string, string>,
): Promise<string> {
  const digits = slWhatsappDigits(inv.customerWhatsapp || inv.customerPhone);
  if (!digits) throw new Error("පාරිභෝගිකයාගේ WhatsApp අංකය නැහැ හෝ වැරදියි. බිලේ අංකය දාන්න.");
  const message = whatsappMessage(inv, s);
  const pdf = await invoicePdfBlob(inv, s, false);
  const file = new File([pdf], `${inv.ref}.pdf`, { type: "application/pdf" });
  const nav = navigator as Navigator & {
    canShare?: (data: { files: File[] }) => boolean;
    share?: (data: { files?: File[]; text?: string; title?: string }) => Promise<void>;
  };
  if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
    await nav.share({ files: [file], text: message, title: inv.ref });
    return "Share window එක ඇරුණා. WhatsApp තෝරලා, පාරිභෝගිකයා තෝරලා යවන්න. (යැව්වා කියලා අපි තහවුරු කරන්නේ නැහැ.)";
  }
  downloadBlob(pdf, `${inv.ref}.pdf`);
  window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, "_blank");
  return "PDF එක download වුණා, WhatsApp එක ඇරුණා. WhatsApp එකේ 📎 ඔබලා download වුණු PDF එක attach කරලා යවන්න.";
}
