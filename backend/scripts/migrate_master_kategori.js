const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function migrate() {
  console.log('🔄 Menjalankan migrasi tabel master_kategori...');

  const ddl = `
    CREATE TABLE IF NOT EXISTS master_kategori (
      id SERIAL PRIMARY KEY,
      nama VARCHAR(150) NOT NULL,
      jenis_dokumen TEXT,
      status VARCHAR(20) DEFAULT 'aktif',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE master_kategori ADD COLUMN IF NOT EXISTS jenis_dokumen TEXT;

    CREATE INDEX IF NOT EXISTS idx_master_kategori_nama ON master_kategori(nama);
  `;

  await db.query(ddl);
  console.log('✅ Tabel master_kategori berhasil dibuat / sudah ada.');

  const countRes = await db.query('SELECT COUNT(*) as count FROM master_kategori');
  const count = parseInt(countRes.rows[0].count, 10);

  if (count === 0) {
    console.log('🌱 Melakukan seeding data awal master kategori...');
    const seedQuery = `
      INSERT INTO master_kategori (nama, status, is_active) VALUES
      ('Harwat', 'aktif', true),
      ('Pengadaan Barang / Jasa', 'aktif', true);
    `;
    await db.query(seedQuery);
    console.log('✅ Seed data master kategori berhasil ditambahkan.');
  } else {
    console.log(`ℹ️ Tabel master_kategori sudah memiliki ${count} baris data.`);
  }

  // Cek apakah kolom kategori di master_jenis_tagihan tipe VARCHAR atau TEXT, kita pastikan bisa simpan nama kategori atau array/json/comma-separated jika multi-select
  // Biasanya nama-nama kategori disimpan sebagai string (bisa comma-separated misalnya 'Harwat, Pengadaan' atau json/array)
  const result = await db.query('SELECT * FROM master_kategori ORDER BY id ASC');
  console.log('📋 Data master kategori saat ini:', result.rows);
}

migrate()
  .then(() => {
    console.log('🎉 Migrasi master_kategori selesai.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Terjadi kesalahan saat migrasi:', err);
    process.exit(1);
  });
