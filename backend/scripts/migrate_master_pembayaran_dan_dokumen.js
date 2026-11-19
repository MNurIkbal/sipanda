const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function migrate() {
  console.log('🔄 Menjalankan migrasi pemisahan Master Jenis Pembayaran dan Master Jenis Dokumen...');

  // 1. Buat tabel master_jenis_pembayaran jika belum ada
  const ddlPembayaran = `
    CREATE TABLE IF NOT EXISTS master_jenis_pembayaran (
      id SERIAL PRIMARY KEY,
      nama VARCHAR(150) NOT NULL,
      keterangan TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_master_jenis_pembayaran_nama ON master_jenis_pembayaran(nama);
  `;
  await db.query(ddlPembayaran);
  console.log('✅ Tabel master_jenis_pembayaran siap.');

  // 2. Buat tabel master_jenis_dokumen jika belum ada
  const ddlDokumen = `
    CREATE TABLE IF NOT EXISTS master_jenis_dokumen (
      id SERIAL PRIMARY KEY,
      nama VARCHAR(150) NOT NULL,
      keterangan TEXT,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_master_jenis_dokumen_nama ON master_jenis_dokumen(nama);
  `;
  await db.query(ddlDokumen);
  console.log('✅ Tabel master_jenis_dokumen siap.');

  // 3. Seeding data Master Jenis Pembayaran (LS, UP, TUP, GUP, Termin)
  const countPembayaran = await db.query('SELECT COUNT(*) as count FROM master_jenis_pembayaran');
  if (parseInt(countPembayaran.rows[0].count, 10) === 0) {
    console.log('🌱 Seeding master_jenis_pembayaran...');
    await db.query(`
      INSERT INTO master_jenis_pembayaran (nama, keterangan, is_active) VALUES
      ('Pembayaran LS (Langsung)', 'Pembayaran langsung kepada pihak ketiga atau rekanan', true),
      ('Pembayaran UP (Uang Persediaan)', 'Uang muka kerja untuk keperluan operasional satker', true),
      ('Pembayaran TUP (Tambah Uang Persediaan)', 'Tambahan uang persediaan untuk kebutuhan mendesak', true),
      ('Pembayaran GUP (Ganti Uang Persediaan)', 'Penggantian uang persediaan yang telah dipertanggungjawabkan', true),
      ('Pembayaran Termin', 'Pembayaran bertahap sesuai progres prestasi pekerjaan', true);
    `);
    console.log('✅ Seed master_jenis_pembayaran selesai.');
  }

  // 4. Seeding data Master Jenis Dokumen (BAST, BAP, Kuitansi, SPP, SPM, Faktur Pajak, Kontrak, Surat Pesanan, dll.)
  // Cek apakah tabel master_jenis_dokumen sudah ada data jenis dokumen
  const countDokumen = await db.query('SELECT COUNT(*) as count FROM master_jenis_dokumen');
  // Jika masih kosong atau berisi LS/UP yang lama, kita pastikan ada dokumen-dokumen fisik / pendukung
  const cekLS = await db.query("SELECT COUNT(*) as count FROM master_jenis_dokumen WHERE nama LIKE '%Pembayaran LS%'");
  if (parseInt(cekLS.rows[0].count, 10) > 0) {
    console.log('🔄 Menyesuaikan data lama di master_jenis_dokumen agar menjadi data dokumen murni...');
    // Kita pindahkan data pembayaran ke master_jenis_pembayaran jika belum ada
    await db.query(`
      INSERT INTO master_jenis_pembayaran (nama, keterangan, is_active)
      SELECT nama, keterangan, is_active FROM master_jenis_dokumen 
      WHERE nama LIKE 'Pembayaran%' 
      AND nama NOT IN (SELECT nama FROM master_jenis_pembayaran);
    `);
    // Hapus data Pembayaran dari master_jenis_dokumen agar tabel dokumen hanya berisi jenis dokumen
    await db.query("DELETE FROM master_jenis_dokumen WHERE nama LIKE 'Pembayaran%'");
  }

  const standardDocs = [
    { nama: 'Kuitansi / Bukti Pembelian', ket: 'Tanda bukti pembayaran sah bermeterai' },
    { nama: 'Berita Acara Pembayaran (BAP)', ket: 'Berita acara pengajuan pembayaran' },
    { nama: 'Berita Acara Serah Terima (BAST)', ket: 'Berita acara serah terima hasil pekerjaan/barang' },
    { nama: 'Surat Perjanjian / Kontrak', ket: 'Dokumen kontrak atau surat perjanjian kerja' },
    { nama: 'Surat Pesanan (SP)', ket: 'Dokumen pesanan e-katalog atau pengadaan langsung' },
    { nama: 'Faktur Pajak & SSP', ket: 'Bukti pungutan dan setor pajak PPN/PPh' },
    { nama: 'Surat Perintah Pembayaran (SPP)', ket: 'Dokumen penerbitan perintah bayar dari PPK' },
    { nama: 'Surat Perintah Membayar (SPM)', ket: 'Dokumen pembayaran yang diterbitkan PPSPM ke KPPN' },
    { nama: 'Honorarium / Uang Saku', ket: 'Daftar rincian penerima honor kegiatan' },
    { nama: 'Surat Perjalanan Dinas (SPD)', ket: 'Surat tugas dan pertanggungjawaban dinas luar' }
  ];

  for (const doc of standardDocs) {
    const existing = await db.query('SELECT id FROM master_jenis_dokumen WHERE LOWER(nama) = LOWER($1)', [doc.nama]);
    if (existing.rows.length === 0) {
      await db.query('INSERT INTO master_jenis_dokumen (nama, keterangan, is_active) VALUES ($1, $2, true)', [doc.nama, doc.ket]);
    }
  }
  console.log('✅ Seed master_jenis_dokumen berhasil dipastikan.');

  const resPem = await db.query('SELECT id, nama FROM master_jenis_pembayaran ORDER BY id ASC');
  console.log('📋 Data Master Jenis Pembayaran:', resPem.rows);

  const resDok = await db.query('SELECT id, nama FROM master_jenis_dokumen ORDER BY id ASC');
  console.log('📋 Data Master Jenis Dokumen:', resDok.rows);
}

migrate()
  .then(() => {
    console.log('🎉 Migrasi master_jenis_pembayaran & dokumen selesai.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Terjadi kesalahan saat migrasi:', err);
    process.exit(1);
  });
