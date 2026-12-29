const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { hanyaAdmin } = require('../middleware/auth');
const v = require('../middleware/validasi');

// password_hash sengaja tidak pernah dikirim ke client
const KOLOM = 'id, nama, email, role, created_at, updated_at';
const cari = async (id) => (await pool.execute(`SELECT ${KOLOM} FROM users WHERE id = ?`, [id]))[0][0];
const tidakAda = (res) => res.status(404).json({ message: 'User tidak ditemukan' });
const roleValid = (r) => r === 'admin' || r === 'user';

router.use(hanyaAdmin);

router.get('/', async (req, res) => {
  const [rows] = await pool.query(`SELECT ${KOLOM} FROM users ORDER BY id`);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const user = await cari(req.params.id);
  return user ? res.json(user) : tidakAda(res);
});

router.post('/', async (req, res) => {
  const { nama, email, password, role = 'user' } = req.body || {};
  if (!v.teks(nama, 100) || !v.email(email) || !v.password(password) || !roleValid(role)) {
    return res.status(400).json({ message: 'Data user tidak valid' });
  }
  const [hasil] = await pool.execute(
    'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [nama.trim(), email.trim().toLowerCase(), await bcrypt.hash(password, 10), role]
  );
  res.status(201).json(await cari(hasil.insertId));
});

// Boleh mengirim sebagian field saja
router.put('/:id', async (req, res) => {
  const lama = await cari(req.params.id);
  if (!lama) return tidakAda(res);

  const { nama = lama.nama, email = lama.email, role = lama.role, password } = req.body || {};
  if (!v.teks(nama, 100) || !v.email(email) || !roleValid(role) ||
      (password !== undefined && !v.password(password))) {
    return res.status(400).json({ message: 'Data user tidak valid' });
  }
  if (lama.id === req.user.id && role !== 'admin') {
    return res.status(400).json({ message: 'Tidak bisa menurunkan role akun sendiri' });
  }

  const hash = password ? await bcrypt.hash(password, 10) : null;
  await pool.execute(
    'UPDATE users SET nama = ?, email = ?, role = ?, password_hash = COALESCE(?, password_hash) WHERE id = ?',
    [nama.trim(), email.trim().toLowerCase(), role, hash, lama.id]
  );
  res.json(await cari(lama.id));
});

router.delete('/:id', async (req, res) => {
  const user = await cari(req.params.id);
  if (!user) return tidakAda(res);
  if (user.id === req.user.id) {
    return res.status(400).json({ message: 'Tidak bisa menghapus akun sendiri' });
  }
  await pool.execute('DELETE FROM users WHERE id = ?', [user.id]);
  res.json({ message: 'User dihapus' });
});

module.exports = router;
