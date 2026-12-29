const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const v = require('../middleware/validasi');

router.post('/register', async (req, res) => {
  const { nama, email, password } = req.body || {};
  if (!v.teks(nama, 100) || !v.email(email) || !v.password(password)) {
    return res.status(400).json({ message: 'Nama, email valid, dan password (min. 8 karakter) wajib diisi' });
  }
  // role tidak diambil dari request, sehingga pendaftar selalu jadi "user"
  const [hasil] = await pool.execute(
    'INSERT INTO users (nama, email, password_hash) VALUES (?, ?, ?)',
    [nama.trim(), email.trim().toLowerCase(), await bcrypt.hash(password, 10)]
  );
  res.status(201).json({ message: 'Registrasi berhasil', id: hasil.insertId });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: 'Email dan password wajib diisi' });
  }
  const [[user]] = await pool.execute('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Email atau password salah' });
  }
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '2h' });
  res.json({ token, user: { id: user.id, nama: user.nama, email: user.email, role: user.role } });
});

module.exports = router;
