const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function migrate() {
  console.log('🔄 Menjalankan migrasi tabel master_jenis_tagihan...');

  const ddl = `
    CREATE TABLE IF NOT EXISTS master_jenis_tagihan (
      id SERIAL PRIMARY KEY,
      nama VARCHAR(150) NOT NULL,
      kategori VARCHAR(100) NOT NULL,
      keterangan TEXT,
      status VARCHAR(20) DEFAULT 'aktif',
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_master_jenis_tagihan_nama ON master_jenis_tagihan(nama);
    CREATE INDEX IF NOT EXISTS idx_master_jenis_tagihan_kategori ON master_jenis_tagihan(kategori);
  `;

  await db.query(ddl);
  console.log('✅ Tabel master_jenis_tagihan berhasil dibuat / sudah ada.');

  const countRes = await db.query('SELECT COUNT(*) as count FROM master_jenis_tagihan');
  const count = parseInt(countRes.rows[0].count, 10);

  if (count === 0) {
    console.log('🌱 Melakukan seeding data awal master jenis tagihan...');
    const seedQuery = `
      INSERT INTO master_jenis_tagihan (nama, kategori, keterangan, status, is_active) VALUES
      ('Pemeliharaan Gedung & Fasilitas', 'Harwat', 'Tagihan pemeliharaan berkala gedung dan kantor', 'aktif', true),
      ('Perawatan Kendaraan Operasional', 'Harwat', 'Servis rutin dan penggantian suku cadang kendaraan dinas', 'aktif', true),
      ('Pengadaan Perangkat Komputer & IT', 'Pengadaan Barang / Jasa', 'Pembelian PC, laptop, printer, dan perangkat IT pendukung', 'aktif', true),
      ('Pengadaan Alat Tulis Kantor (ATK)', 'Pengadaan Barang / Jasa', 'Belanja persediaan alat tulis dan bahan operasional perkantoran', 'aktif', true);
    `;
    await db.query(seedQuery);
    console.log('✅ Seed data master jenis tagihan berhasil ditambahkan.');
  } else {
    console.log(`ℹ️ Tabel master_jenis_tagihan sudah memiliki ${count} baris data.`);
  }

  const result = await db.query('SELECT * FROM master_jenis_tagihan ORDER BY id ASC');
  console.log('📋 Data saat ini:', result.rows);
}

migrate()
  .then(() => {
    console.log('🎉 Migrasi master_jenis_tagihan selesai.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Terjadi kesalahan saat migrasi:', err);
    process.exit(1);
  });
