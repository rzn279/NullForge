const router = require('express').Router();
const { pool } = require('../config/db');
const { hanyaAdmin } = require('../middleware/auth');
const v = require('../middleware/validasi');

const format = (row) => ({ ...row, poin: JSON.parse(row.poin) });
const cari = async (slug) => {
  const [[row]] = await pool.execute('SELECT * FROM layanan WHERE slug = ?', [slug]);
  return row && format(row);
};
const tidakAda = (res) => res.status(404).json({ message: 'Layanan tidak ditemukan' });
const valid = ({ slug, judul, ringkas, isi, poin }) =>
  v.teks(slug, 50) && /^[a-z0-9-]+$/.test(slug) &&
  v.teks(judul, 100) && v.teks(ringkas, 255) && v.teks(isi, 5000) &&
  Array.isArray(poin) && poin.length <= 20 && poin.every((p) => v.teks(p, 150));

// Publik
router.get('/', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM layanan ORDER BY id');
  res.json(rows.map(format));
});

router.get('/:slug', async (req, res) => {
  const data = await cari(req.params.slug);
  return data ? res.json(data) : tidakAda(res);
});

// Khusus admin
router.post('/', hanyaAdmin, async (req, res) => {
  const data = req.body || {};
  if (!valid(data)) return res.status(400).json({ message: 'Data layanan tidak valid' });

  await pool.execute(
    'INSERT INTO layanan (slug, judul, ringkas, isi, poin) VALUES (?, ?, ?, ?, ?)',
    [data.slug, data.judul, data.ringkas, data.isi, JSON.stringify(data.poin)]
  );
  res.status(201).json(await cari(data.slug));
});

router.put('/:slug', hanyaAdmin, async (req, res) => {
  const lama = await cari(req.params.slug);
  if (!lama) return tidakAda(res);

  const data = { ...lama, ...req.body };
  if (!valid(data)) return res.status(400).json({ message: 'Data layanan tidak valid' });

  await pool.execute(
    'UPDATE layanan SET slug = ?, judul = ?, ringkas = ?, isi = ?, poin = ? WHERE id = ?',
    [data.slug, data.judul, data.ringkas, data.isi, JSON.stringify(data.poin), lama.id]
  );
  res.json(await cari(data.slug));
});

router.delete('/:slug', hanyaAdmin, async (req, res) => {
  const [hasil] = await pool.execute('DELETE FROM layanan WHERE slug = ?', [req.params.slug]);
  return hasil.affectedRows ? res.json({ message: 'Layanan dihapus' }) : tidakAda(res);
});

module.exports = router;
