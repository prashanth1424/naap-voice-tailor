const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SHOP_NAME = process.env.SHOP_NAME || 'NaapVoice Tailor Studio';

app.use(express.json({ limit: '256kb' }));
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Canonical garment templates with realistic min/max inch ranges
 * and Hinglish aliases for Indian tailoring workflows.
 */
const GARMENT_TEMPLATES = {
  blouse: {
    id: 'blouse',
    label: 'Blouse',
    hindiLabel: 'ब्लाउज़',
    fields: [
      { key: 'length', label: 'Length', hindi: 'Lambai', min: 11, max: 19, required: true },
      { key: 'chest', label: 'Chest', hindi: 'Chhati / Seena', min: 26, max: 54, required: true },
      { key: 'waist', label: 'Waist', hindi: 'Kamar', min: 22, max: 48, required: true },
      { key: 'shoulder', label: 'Shoulder', hindi: 'Kandha / Teera', min: 11, max: 19, required: true },
      { key: 'sleeve', label: 'Sleeve', hindi: 'Baju / Aasteen', min: 3, max: 24, required: false },
      { key: 'armhole', label: 'Armhole', hindi: 'Mudda', min: 12, max: 24, required: false },
      { key: 'frontNeck', label: 'Front Neck', hindi: 'Aage Gala', min: 4, max: 11, required: false },
      { key: 'backNeck', label: 'Back Neck', hindi: 'Peeche Gala', min: 4, max: 14, required: false },
      { key: 'apex', label: 'Dot Point', hindi: 'Apex', min: 7, max: 13, required: false }
    ]
  },
  kurta: {
    id: 'kurta',
    label: 'Kurta',
    hindiLabel: 'कुर्ता',
    fields: [
      { key: 'length', label: 'Length', hindi: 'Lambai', min: 30, max: 54, required: true },
      { key: 'chest', label: 'Chest', hindi: 'Chhati / Seena', min: 28, max: 58, required: true },
      { key: 'waist', label: 'Waist', hindi: 'Kamar', min: 24, max: 54, required: true },
      { key: 'hip', label: 'Hip / Seat', hindi: 'Hip', min: 30, max: 62, required: true },
      { key: 'shoulder', label: 'Shoulder', hindi: 'Kandha / Teera', min: 12, max: 22, required: true },
      { key: 'sleeve', label: 'Sleeve', hindi: 'Baju / Aasteen', min: 5, max: 27, required: false },
      { key: 'armhole', label: 'Armhole', hindi: 'Mudda', min: 14, max: 26, required: false },
      { key: 'neck', label: 'Neck', hindi: 'Gala', min: 4, max: 12, required: false },
      { key: 'slit', label: 'Slit / Chak', hindi: 'Chak', min: 14, max: 28, required: false }
    ]
  },
  salwar: {
    id: 'salwar',
    label: 'Salwar Suit',
    hindiLabel: 'सलवार सूट',
    fields: [
      { key: 'kameezLength', label: 'Kameez Length', hindi: 'Kameez Lambai', min: 32, max: 52, required: true },
      { key: 'chest', label: 'Chest', hindi: 'Chhati / Seena', min: 28, max: 56, required: true },
      { key: 'waist', label: 'Waist', hindi: 'Kamar', min: 24, max: 52, required: true },
      { key: 'hip', label: 'Hip / Seat', hindi: 'Hip', min: 30, max: 60, required: true },
      { key: 'shoulder', label: 'Shoulder', hindi: 'Kandha / Teera', min: 12, max: 20, required: false },
      { key: 'sleeve', label: 'Sleeve', hindi: 'Baju / Aasteen', min: 4, max: 25, required: false },
      { key: 'salwarLength', label: 'Salwar Length', hindi: 'Salwar Lambai', min: 34, max: 46, required: true },
      { key: 'mohri', label: 'Mohri / Poncha', hindi: 'Mohri', min: 5, max: 16, required: false },
      { key: 'neck', label: 'Neck', hindi: 'Gala', min: 4, max: 12, required: false }
    ]
  }
};

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'NaapVoice',
    shopName: SHOP_NAME,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/templates', (_req, res) => {
  res.json({
    shopName: SHOP_NAME,
    templates: GARMENT_TEMPLATES
  });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NaapVoice server listening on http://localhost:${PORT}`);
});
