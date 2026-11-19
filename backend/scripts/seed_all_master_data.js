const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const db = require('../config/db');

async function seedAllMasterData() {
  console.log('🔄 Menyiapkan dan melengkapi seluruh data master...');

  // 1. MASTER UNIT
  console.log('🏢 Menyiapkan data Master Unit...');
  const unitList = [
    { nama: 'PPK Kegiatan Operasional', ket: 'Pejabat Pembuat Komitmen Operasional & Rutin' },
    { nama: 'PPK Infrastruktur & Pengadaan', ket: 'Pejabat Pembuat Komitmen Sarana & Prasarana' },
    { nama: 'PPK Pelayanan Publik & TI', ket: 'Pejabat Pembuat Komitmen Layanan TI dan Publik' },
    { nama: 'PPK Belanja Modal', ket: 'Pejabat Pembuat Komitmen Belanja Modal Satker' },
    { nama: 'PPK Gaji & Tunjangan', ket: 'Pejabat Pembuat Komitmen Gaji dan Tunjangan Kinerja' },
    { nama: 'Biro Umum & Pengadaan', ket: 'Bagian Rumah Tangga dan Pengadaan Barang' },
    { nama: 'Biro Perencanaan & Keuangan', ket: 'Pengelolaan Anggaran dan Verifikasi Keuangan' },
    { nama: 'Biro Hukum & Organisasi', ket: 'Bagian Konsultasi Regulasi dan Organisasi' },
    { nama: 'Biro Sumber Daya Manusia', ket: 'Pengelolaan Pegawai dan Kepegawaian' },
    { nama: 'Inspektorat Utama', ket: 'Satuan Pengawas Internal (SPI)' }
  ];

  for (const u of unitList) {
    const exist = await db.query('SELECT id FROM master_units WHERE LOWER(TRIM(nama)) = LOWER(TRIM($1))', [u.nama]);
    if (exist.rows.length === 0) {
      await db.query('INSERT INTO master_units (nama, keterangan, is_active) VALUES ($1, $2, true)', [u.nama, u.ket]);
    }
  }

  // 2. MASTER JENIS PEMBAYARAN
  console.log('💳 Menyiapkan data Master Jenis Pembayaran...');
  const pembayaranList = [
    { nama: 'Pembayaran LS (Langsung)', ket: 'Pembayaran langsung kepada rekening rekanan/pihak ketiga' },
    { nama: 'Pembayaran UP (Uang Persediaan)', ket: 'Uang persediaan awal kerja operasional satker' },
    { nama: 'Pembayaran TUP (Tambah Uang Persediaan)', ket: 'Tambahan uang persediaan untuk kebutuhan mendesak' },
    { nama: 'Pembayaran GUP (Ganti Uang Persediaan)', ket: 'Penggantian uang persediaan setelah dipertanggungjawabkan' },
    { nama: 'Pembayaran Termin', ket: 'Pembayaran bertahap sesuai capaian prestasi kontrak' }
  ];

  for (const p of pembayaranList) {
    const exist = await db.query('SELECT id FROM master_jenis_pembayaran WHERE LOWER(TRIM(nama)) = LOWER(TRIM($1))', [p.nama]);
    if (exist.rows.length === 0) {
      await db.query('INSERT INTO master_jenis_pembayaran (nama, keterangan, is_active) VALUES ($1, $2, true)', [p.nama, p.ket]);
    }
  }

  // 3. MASTER JENIS DOKUMEN (Dokumen fisik/pendukung)
  console.log('📄 Menyiapkan data Master Jenis Dokumen...');
  // Hapus duplikat id 17 jika namanya sama persis
  await db.query(`
    DELETE FROM master_jenis_dokumen 
    WHERE id NOT IN (
      SELECT MIN(id) FROM master_jenis_dokumen GROUP BY LOWER(TRIM(nama))
    )
  `);

  const dokumenList = [
    { nama: 'Kuitansi / Bukti Pembelian' },
    { nama: 'Berita Acara Pembayaran (BAP)' },
    { nama: 'Berita Acara Serah Terima (BAST)' },
    { nama: 'Surat Perjanjian / Kontrak' },
    { nama: 'Surat Pesanan (SP)' },
    { nama: 'Faktur Pajak & SSP' },
    { nama: 'Surat Perintah Pembayaran (SPP)' },
    { nama: 'Surat Perintah Membayar (SPM)' },
    { nama: 'Honorarium / Uang Saku' },
    { nama: 'Surat Perjalanan Dinas (SPD)' },
    { nama: 'Surat Permohonan Pembayaran' },
    { nama: 'Invoice / Penagihan Rekanan' },
    { nama: 'Laporan Progres Prestasi Pekerjaan' },
    { nama: 'Jaminan Uang Muka / Jaminan Pelaksanaan' }
  ];

  for (const d of dokumenList) {
    const exist = await db.query('SELECT id FROM master_jenis_dokumen WHERE LOWER(TRIM(nama)) = LOWER(TRIM($1))', [d.nama]);
    if (exist.rows.length === 0) {
      await db.query('INSERT INTO master_jenis_dokumen (nama, is_active) VALUES ($1, true)', [d.nama]);
    }
  }

  // 4. MASTER KATEGORI
  console.log('📁 Menyiapkan data Master Kategori...');
  const kategoriList = [
    {
      nama: 'Harwat',
      jenis_dokumen: 'Kuitansi / Bukti Pembelian, Berita Acara Pembayaran (BAP), Berita Acara Serah Terima (BAST), Faktur Pajak & SSP'
    },
    {
      nama: 'Pengadaan Barang / Jasa',
      jenis_dokumen: 'Surat Perjanjian / Kontrak, Surat Pesanan (SP), Berita Acara Serah Terima (BAST), Berita Acara Pembayaran (BAP), Faktur Pajak & SSP'
    },
    {
      nama: 'Belanja Pegawai & Operasional',
      jenis_dokumen: 'Honorarium / Uang Saku, Surat Perjalanan Dinas (SPD), Surat Perintah Pembayaran (SPP)'
    },
    {
      nama: 'Jasa Konsultansi & Konstruksi',
      jenis_dokumen: 'Surat Perjanjian / Kontrak, Laporan Progres Prestasi Pekerjaan, Berita Acara Serah Terima (BAST), Jaminan Uang Muka / Jaminan Pelaksanaan, Faktur Pajak & SSP'
    }
  ];

  for (const k of kategoriList) {
    const exist = await db.query('SELECT id FROM master_kategori WHERE LOWER(TRIM(nama)) = LOWER(TRIM($1))', [k.nama]);
    if (exist.rows.length === 0) {
      await db.query('INSERT INTO master_kategori (nama, jenis_dokumen, status, is_active) VALUES ($1, $2, $3, $4)', [
        k.nama,
        k.jenis_dokumen,
        'aktif',
        true
      ]);
    } else {
      // update jenis_dokumen jika masih kosong
      await db.query('UPDATE master_kategori SET jenis_dokumen = $1 WHERE id = $2 AND (jenis_dokumen IS NULL OR jenis_dokumen = \'\')', [
        k.jenis_dokumen,
        exist.rows[0].id
      ]);
    }
  }

  // 5. MASTER JENIS TAGIHAN
  console.log('🏷️ Menyiapkan data Master Jenis Tagihan...');
  // Hapus data testing seperti 'dfgfg'
  await db.query("DELETE FROM master_jenis_tagihan WHERE nama = 'dfgfg'");

  const tagihanList = [
    {
      nama: 'Pemeliharaan Gedung & Fasilitas',
      kategori: 'Harwat',
      keterangan: 'Tagihan pemeliharaan berkala gedung dan kantor'
    },
    {
      nama: 'Perawatan Kendaraan Operasional',
      kategori: 'Harwat',
      keterangan: 'Servis rutin dan penggantian suku cadang kendaraan dinas'
    },
    {
      nama: 'Pemeliharaan Jaringan & Server TI',
      kategori: 'Harwat',
      keterangan: 'Pemeliharaan berkala infrastruktur jaringan data dan server satker'
    },
    {
      nama: 'Pengadaan Perangkat Komputer & IT',
      kategori: 'Pengadaan Barang / Jasa',
      keterangan: 'Pembelian PC, laptop, printer, dan perangkat IT pendukung'
    },
    {
      nama: 'Pengadaan Alat Tulis Kantor (ATK)',
      kategori: 'Pengadaan Barang / Jasa',
      keterangan: 'Belanja persediaan alat tulis dan bahan operasional perkantoran'
    },
    {
      nama: 'Pengadaan Lisensi Software & Aplikasi',
      kategori: 'Pengadaan Barang / Jasa',
      keterangan: 'Langganan dan pembelian lisensi software pendukung kerja'
    },
    {
      nama: 'Honorarium Narasumber & Tim Kegiatan',
      kategori: 'Belanja Pegawai & Operasional',
      keterangan: 'Pembayaran uang honorarium narasumber dan panitia'
    },
    {
      nama: 'Biaya Perjalanan Dinas Satker',
      kategori: 'Belanja Pegawai & Operasional',
      keterangan: 'Uang harian, akomodasi, dan transportasi tugas dinas'
    },
    {
      nama: 'Pekerjaan Renovasi Gedung & Konstruksi',
      kategori: 'Jasa Konsultansi & Konstruksi',
      keterangan: 'Termin pembayaran pelaksanaan renovasi fisik gedung'
    },
    {
      nama: 'Konsultansi Pengawasan Proyek',
      kategori: 'Jasa Konsultansi & Konstruksi',
      keterangan: 'Jasa konsultan pengawas teknis pekerjaan konstruksi'
    }
  ];

  for (const t of tagihanList) {
    const exist = await db.query('SELECT id FROM master_jenis_tagihan WHERE LOWER(TRIM(nama)) = LOWER(TRIM($1))', [t.nama]);
    if (exist.rows.length === 0) {
      await db.query('INSERT INTO master_jenis_tagihan (nama, kategori, keterangan, status, is_active) VALUES ($1, $2, $3, $4, $5)', [
        t.nama,
        t.kategori,
        t.keterangan,
        'aktif',
        true
      ]);
    }
  }

  console.log('🎉 Seluruh data master berhasil disiapkan secara lengkap!');
}

seedAllMasterData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Gagal menyiapkan data master:', err);
    process.exit(1);
  });
