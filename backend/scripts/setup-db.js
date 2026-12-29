// Membuat database, tabel, data layanan awal, dan akun admin.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { config, database } = require('../config/db');
const layanan = require('../database/layanan.seed.json');

(async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    throw new Error('Isi ADMIN_EMAIL dan ADMIN_PASSWORD (min. 8 karakter) di .env');
  }

  const db = await mysql.createConnection({ ...config, multipleStatements: true });
  try {
    await db.query('CREATE DATABASE IF NOT EXISTS ??', [database]);
    await db.query('USE ??', [database]);
    await db.query(fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8'));

    // INSERT IGNORE: aman dijalankan berulang, data yang sudah ada tidak ditimpa
    for (const l of layanan) {
      await db.execute(
        'INSERT IGNORE INTO layanan (slug, judul, ringkas, isi, poin) VALUES (?, ?, ?, ?, ?)',
        [l.slug, l.judul, l.ringkas, l.isi, JSON.stringify(l.poin)]
      );
    }
    await db.execute(
      "INSERT IGNORE INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, 'admin')",
      ['Administrator', ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 10)]
    );
    console.log(`Database "${database}" siap.`);
  } finally {
    await db.end();
  }
})().catch((err) => {
  console.error('Setup gagal:', err.message || err.code);
  process.exit(1);
});
