// Mengecek apakah aplikasi bisa terhubung ke database.
const { pool, database } = require('../config/db');

(async () => {
  try {
    const [[info]] = await pool.query('SELECT VERSION() AS versi');
    const [tabel] = await pool.query('SHOW TABLES');
    console.log('Koneksi BERHASIL');
    console.log('Database :', database);
    console.log('Server   :', info.versi);
    console.log('Tabel    :', tabel.map((t) => Object.values(t)[0]).join(', ') || '(belum ada)');
  } catch (err) {
    console.error('Koneksi GAGAL:', err.code || err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
