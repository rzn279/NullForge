// Fungsi validasi input yang dipakai bersama oleh semua route
const teks = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
const email = (v) => teks(v, 150) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
// bcrypt hanya memakai 72 byte pertama
const password = (v) => typeof v === 'string' && v.length >= 8 && Buffer.byteLength(v) <= 72;

module.exports = { teks, email, password };
