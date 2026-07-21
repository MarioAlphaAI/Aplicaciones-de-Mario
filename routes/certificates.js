const express = require('express');
const router = express.Router();
const multer = require('multer');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const archiver = require('archiver');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post('/generate', upload.single('template'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No template image file provided' });
    }

    const { names, x, y, fontSize, textColor } = req.body;
    if (!names) {
      return res.status(400).json({ error: 'No student names provided' });
    }

    const students = JSON.parse(names);
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ error: 'Invalid names list format' });
    }

    const posX = parseFloat(x || 50);
    const posY = parseFloat(y || 50);
    const size = parseInt(fontSize || 30, 10);
    
    // Parse color
    let colorRgb = rgb(0, 0, 0); // Default black
    if (textColor) {
      const hex = textColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16) / 255;
      const g = parseInt(hex.substring(2, 4), 16) / 255;
      const b = parseInt(hex.substring(4, 6), 16) / 255;
      colorRgb = rgb(r, g, b);
    }

    const fileBuffer = req.file.buffer;
    const isPng = fileBuffer.slice(0, 8).toString('hex') === '89504e470d0a1a0a';
    const isJpg = fileBuffer.slice(0, 3).toString('hex') === 'ffd8ff';

    if (!isPng && !isJpg) {
      return res.status(400).json({ error: 'Invalid image format. Must be PNG or JPG/JPEG.' });
    }

    // Set up archiving
    const archive = archiver('zip', { zlib: { level: 9 } });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="certificates.zip"');
    archive.pipe(res);

    for (let i = 0; i < students.length; i++) {
      const name = students[i].trim();
      if (!name) continue;

      const pdfDoc = await PDFDocument.create();
      let embedImg;
      if (isPng) {
        embedImg = await pdfDoc.embedPng(fileBuffer);
      } else {
        embedImg = await pdfDoc.embedJpg(fileBuffer);
      }

      const { width, height } = embedImg.scale(1.0);
      const page = pdfDoc.addPage([width, height]);
      
      // Draw template image
      page.drawImage(embedImg, {
        x: 0,
        y: 0,
        width,
        height,
      });

      const helveticaFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const textWidth = helveticaFont.widthOfTextAtSize(name, size);

      // Calculations according to specs:
      // pdfX = (x / 100) * width
      // pdfY = ((100 - y) / 100) * height
      // Centered: pdfX - textWidth / 2
      const pdfX = ((posX / 100) * width) - (textWidth / 2);
      const pdfY = ((100 - posY) / 100) * height;

      page.drawText(name, {
        x: pdfX,
        y: pdfY,
        size,
        font: helveticaFont,
        color: colorRgb,
      });

      const pdfBytes = await pdfDoc.save();
      archive.append(Buffer.from(pdfBytes), { name: `certificado_${name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf` });
    }

    archive.finalize();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
