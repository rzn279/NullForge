require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const { pool } = require('./config/db');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET di .env wajib diisi (min. 32 karakter)');
  process.exit(1);
}

const app = express();
app.use(cors()); // untuk development; batasi origin saat online
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'terhubung' });
  } catch {
    res.status(503).json({ status: 'error', database: 'tidak terhubung' });
  }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/layanan', require('./routes/layanan'));

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));

app.use((err, req, res, next) => {
  if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email atau slug sudah dipakai' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Format JSON salah' });
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server' });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`API jalan di http://localhost:${port}`));
