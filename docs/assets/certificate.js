/* Certificates on a course's own design: the uploaded image with the student's name and other details written where
   the teacher placed them in MOOC Studio. Used by award.html and by MOOC Studio's preview, so both look the same.

   template = {image_url, width, height, fields: [{key, x, y, size, color, align, font, bold, italic, prefix, max}]}
     key     name | contribution | course | title | date | verify | qr
     x, y    middle of the text (or of the QR code), as fractions of the width and height
     size    text height as a fraction of the image width; long text shrinks to fit within `max` (fraction of width).
             For the QR code: the side of the square, as a fraction of the image width.
   values  = {name, contribution, course, title, date, verify, qr, qr_label}   (a field without a value is left out;
             qr is the award page's address, drawn as a QR code that a phone can scan to check the award;
             qr_label, e.g. "Verified by CloudEARTHi", is written above it)
   Needs the QR code library qrcode.js (qrcode-generator, MIT) loaded first.
*/
"use strict";
var CERT_FONTS = { serif: '"Cormorant Garamond", Georgia, "Times New Roman", serif', sans: 'Inter, Arial, Helvetica, sans-serif' };
var CERT_FIELDS = {
  name: "Student's name", contribution: "Contribution", course: "Course or event", title: "Certificate title",
  date: "Date", verify: "Verified by", qr: "QR code to verify",
};

/* A QR code for `text`, centred on (cx, cy), `side` pixels wide, with a white margin so phones can read it.
   `label` (e.g. "Verified by CloudEARTHi") is written just above the code. */
function drawQR(ctx, text, cx, cy, side, color, label) {
  if (typeof qrcode !== "function" || !text) return;
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), quiet = 3;
  const cell = Math.max(1, Math.floor(side / (n + 2 * quiet)));     // whole pixels: sharp squares scan reliably
  side = cell * (n + 2 * quiet);
  const x0 = Math.round(cx - side / 2), y0 = Math.round(cy - side / 2);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(x0, y0, side, side);
  ctx.fillStyle = color || "#0b0b0b";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    if (q.isDark(r, c)) ctx.fillRect(x0 + (c + quiet) * cell, y0 + (r + quiet) * cell, cell, cell);
  if (label) {
    let px = Math.max(10, Math.round(side * 0.15));
    const font = s => `600 ${s}px ${CERT_FONTS.sans}`;
    ctx.font = font(px);
    while (ctx.measureText(label).width > side * 2.4 && px > 8) { px -= 1; ctx.font = font(px); }
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(label, cx, y0 - Math.max(4, Math.round(side * 0.05)));
  }
}

/* Does this design place a QR code? (Then the "Verified by" line needs no web address.) */
function templateHasQR(tpl) { return !!(tpl && (tpl.fields || []).some(f => f.key === "qr")); }

function certFont(f, px) {
  return `${f.italic ? "italic " : ""}${f.bold ? 700 : 400} ${px}px ${CERT_FONTS[f.font] || CERT_FONTS.sans}`;
}

function drawTemplateCertificate(cv, im, tpl, values) {
  const W = tpl.width || im.naturalWidth || im.width, H = tpl.height || im.naturalHeight || im.height;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(im, 0, 0, W, H);
  for (const f of tpl.fields || []) {
    const v = values[f.key];
    if (!v) continue;
    if (f.key === "qr") {
      drawQR(ctx, v, (f.x ?? 0.9) * W, (f.y ?? 0.85) * H, Math.round((f.size || 0.09) * W), f.color, values.qr_label);
      continue;
    }
    const text = (f.prefix || "") + v;
    let px = Math.max(8, Math.round((f.size || 0.04) * W));
    const maxW = (f.max || 0.85) * W;
    ctx.font = certFont(f, px);
    while (ctx.measureText(text).width > maxW && px > 8) { px -= Math.max(1, Math.round(px * 0.05)); ctx.font = certFont(f, px); }
    ctx.fillStyle = f.color || "#0b0b0b";
    ctx.textAlign = f.align || "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, (f.x ?? 0.5) * W, (f.y ?? 0.5) * H);
  }
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
}
