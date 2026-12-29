const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

// Hanya meloloskan request dengan token valid milik admin
async function hanyaAdmin(req, res, next) {
  const [tipe, token] = (req.headers.authorization || '').split(' ');
  if (tipe !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Token tidak ada' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa' });
  }

  // Role dibaca dari database, jadi perubahan role langsung berlaku
  const [[user]] = await pool.execute('SELECT id, role FROM users WHERE id = ?', [payload.id]);
  if (!user) return res.status(401).json({ message: 'Akun sudah tidak ada' });
  if (user.role !== 'admin') return res.status(403).json({ message: 'Khusus admin' });

  req.user = user;
  next();
}

module.exports = { hanyaAdmin };
