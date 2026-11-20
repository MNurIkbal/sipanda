const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const sharp = require('sharp');

/**
 * Format tanggal Indonesia lengkap dengan jam (contoh: 20 November 2026 19:00)
 */
function formatWatermarkDate(date = new Date()) {
  const d = new Date(date);
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const day = d.getDate();
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');

  return `${day} ${month} ${year} ${hours}:${minutes}`;
}

/**
 * Menerapkan watermark di pojok kanan bawah pada berkas PDF
 */
async function watermarkPdf(filePath, text) {
  try {
    const existingPdfBytes = fs.readFileSync(filePath);
    const pdfDoc = await PDFDocument.load(existingPdfBytes, { ignoreEncryption: true });
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();
    const fontSize = 9;

    for (const page of pages) {
      const { width } = page.getSize();
      const textWidth = font.widthOfTextAtSize(text, fontSize);
      const textHeight = font.heightAtSize(fontSize);

      // Posisi di pojok kanan bawah dengan margin 18pt
      const x = Math.max(10, width - textWidth - 18);
      const y = 14;

      // Teks watermark polos tanpa kotak latar (card)
      page.drawText(text, {
        x,
        y,
        size: fontSize,
        font,
        color: rgb(0.25, 0.3, 0.4),
        opacity: 0.85,
      });
    }

    const modifiedPdfBytes = await pdfDoc.save();
    fs.writeFileSync(filePath, modifiedPdfBytes);
    return true;
  } catch (err) {
    console.warn(`[Watermark Warning] Gagal menambahkan watermark pada PDF ${filePath}:`, err.message);
    return false;
  }
}

/**
 * Menerapkan watermark di pojok kanan bawah pada berkas Gambar (PNG, JPG, WEBP)
 */
async function watermarkImage(filePath, text) {
  try {
    const metadata = await sharp(filePath).metadata();
    const width = metadata.width || 800;
    const height = metadata.height || 600;

    // Tentukan ukuran font proporsional terhadap resolusi gambar
    const fontSize = Math.max(12, Math.min(24, Math.round(width / 45)));
    const paddingX = Math.round(fontSize * 0.8);
    const paddingY = Math.round(fontSize * 0.4);
    const estimatedWidth = Math.round(text.length * (fontSize * 0.58) + paddingX * 2);
    const estimatedHeight = Math.round(fontSize * 1.6);

    const marginRight = Math.round(width * 0.02) + 10;
    const marginBottom = Math.round(height * 0.02) + 10;
    const posX = Math.max(10, width - estimatedWidth - marginRight);
    const posY = Math.max(10, height - estimatedHeight - marginBottom);

    // Escape XML characters
    const safeText = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    const svgWatermark = Buffer.from(`
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <text x="${posX + paddingX}" y="${posY + estimatedHeight - paddingY - 2}" font-family="Arial, Helvetica, sans-serif" font-weight="bold" font-size="${fontSize}px" fill="#1e293b" fill-opacity="0.85">${safeText}</text>
      </svg>
    `);

    const imageBuffer = await sharp(filePath)
      .composite([{ input: svgWatermark, top: 0, left: 0 }])
      .toBuffer();

    fs.writeFileSync(filePath, imageBuffer);
    return true;
  } catch (err) {
    console.warn(`[Watermark Warning] Gagal menambahkan watermark pada Gambar ${filePath}:`, err.message);
    return false;
  }
}

/**
 * Menerapkan watermark ke berkas (PDF atau Gambar) yang diupload
 * Format: Nama User | Tanggal Jam (misal: "Fulana Mail | 20 November 2026 19:00")
 */
async function applyWatermarkToFile(filePath, userName, date = new Date()) {
  if (!fs.existsSync(filePath)) return false;

  const ext = path.extname(filePath).toLowerCase();
  const formattedDate = formatWatermarkDate(date);
  const watermarkText = `${userName || 'Petugas'} | ${formattedDate}`;

  if (ext === '.pdf') {
    return watermarkPdf(filePath, watermarkText);
  } else if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
    return watermarkImage(filePath, watermarkText);
  }

  return false;
}

module.exports = {
  formatWatermarkDate,
  applyWatermarkToFile,
};
