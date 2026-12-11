# Dokumentasi 12 Modul & Menu SIPANDA

Dokumen ini menjelaskan fungsi dan alur kerja **12 modul/menu** pada aplikasi **SIPANDA** (*Platform Monitoring, Pengendalian, Kepatuhan dan Tata Kelola Pembayaran*).

---

## 1. Login & Autentikasi SSO (`/login`)
- **Fungsi:** Gerbang masuk aplikasi yang terintegrasi dengan **ASISGO SSO (Keycloak)** serta dilengkapi verifikasi keamanan CAPTCHA.
- **Fitur Utama:**
  - Login menggunakan email/username dan password SSO.
  - Perpanjangan sesi otomatis menggunakan `refresh_token` sebelum token JWT kedaluwarsa.
  - Pengalihan otomatis sesuai hak akses role pengguna (`ppk`, `biro_01`, `delegate`, `superadmin`).

---

## 2. Dashboard (`/dashboard`)
- **Fungsi:** Ringkasan statistik pengajuan dokumen pembayaran secara keseluruhan maupun berdasarkan role pengguna yang sedang login.
- **Informasi yang Ditampilkan:**
  - Total pengajuan dokumen, dokumen dalam proses, dokumen ditolak/perlu revisi, dan dokumen yang telah disetujui/selesai (`Done`).
  - Grafik dan ringkasan aktivitas terbaru.

---

## 3. Monitoring (`/monitoring`)
- **Fungsi:** Memantau progres kelengkapan dokumen master dan alur tahapan verifikasi setiap pengajuan secara *real-time*.
- **Fitur Utama:**
  - **Daftar Pengajuan (Panel Kiri):** Kartu pengajuan lengkap dengan nomor surat, perihal, PPK, nominal pembayaran, persentase kelengkapan master dokumen, progress bar multi-warna, dan pagination.
  - **Ringkasan & Filter 5 Status (Panel Kanan Atas):**
    - `01 Belum Diupload` (abu-abu): Dokumen master yang belum diunggah.
    - `02 Draft` (biru): Dokumen yang sudah diunggah dan menunggu review Biro 01.
    - `03 Ditolak` (merah): Dokumen yang ditolak oleh Biro 01 dan perlu diperbaiki PPK.
    - `04 Ajuan Ulang` (oranye): Dokumen perbaikan yang diajukan ulang oleh PPK.
    - `05 Disetujui` (hijau): Dokumen yang telah diverifikasi dan disetujui Biro 01.
  - **Tab Pengumpulan Dokumen:** Tabel checklist seluruh Master Data Dokumen beserta status, tombol ikon mata (`Eye`) untuk preview dokumen pendukung maupun berkas resmi (`BAST`, `BAP`, `BAPP`), serta catatan verifikasi dari Biro 01.
  - **Tab Riwayat:** Menampilkan **Timeline Proses** secara kronologis (termasuk jumlah pengajuan ulang) serta **Riwayat Status** dari Audit Trail.
  - **Modal Master Data Dokumen (Ikon Mata di Header):** Daftar seluruh jenis dokumen master yang terdaftar dalam format 4 kolom.
- **Hak Akses:** Khusus `ppk`, `biro_01`, dan `delegate` (tidak untuk `superadmin`).

---

## 4. Daftar Dokumen (`/documents`)
- **Fungsi:** Mengelola seluruh pengajuan dokumen pembayaran (lihat daftar, detail, edit/revisi, verifikasi, dan hapus).
- **Fitur Utama:**
  - Pencarian nomor surat/perihal/PPK, filter periode tanggal, dan filter status (opsi `Draft` dan `Ditolak` tampil khusus untuk `ppk`).
  - **Lihat Detail (`DocumentDetailModal`):** Menampilkan preview PDF berkas pendukung dan berkas resmi (`BAST`, `BAP`, `BAPP`), data teridentifikasi, alert catatan penolakan Biro 01, Timeline Proses, dan Riwayat Status.
  - **Hapus Dokumen:** Dilengkapi modal konfirmasi dengan tombol **Batal** dan **Ya, Hapus Dokumen** (khusus status `draft` / `ditolak`), serta tetap tercatat di Audit Trail.

---

## 5. Tambah & Edit / Revisi Dokumen (`/documents/create` & `/documents/[id]/edit`)
- **Fungsi:** Form pengajuan baru maupun perbaikan/revisi dokumen oleh PPK.
- **Fitur Utama:**
  - Input data utama pengajuan dengan validasi schema (`Nomor Surat`, `Jenis Dokumen`, `Kategori`, `Jenis Pembayaran`, `Pilih Verifikator`, dll.).
  - Upload dokumen pendukung yang otomatis diekstrak oleh **VeriText OCR Engine** (`Field Additional Data` bersifat *read-only*).
  - Validasi **Judul Dokumen** wajib diisi dan tidak boleh duplikat antar dokumen pendukung.
  - Tombol **Edit Dokumen** otomatis disembunyikan apabila seluruh dokumen master sudah disetujui dan status menjadi `Done`.

---

## 6. Dokumen Pendukung & Generate Berkas Resmi (`/documents/supporting`)
- **Fungsi:** Mengelola berkas resmi berita acara (**BAST**, **BAP**, **BAPP**), pengiriman berkas ke Biro 01, dan pengunduhan arsip.
- **Fitur Utama:**
  - **Generate Berkas Resmi:** Membuat/mengedit parameter dan mencetak/mengunduh PDF **BAST**, **BAP**, dan **BAPP**.
  - **Upload Berkas Bertanda Tangan Basah:** Mengunggah scan PDF `BAST`, `BAP`, atau `BAPP` yang telah ditandatangani (tombol `Upload` & `Edit` otomatis disembunyikan jika berkas resmi tersebut sudah berstatus `Disetujui`).
  - **Kirim / Kirim Ulang ke Biro 01:** Mengirimkan pengajuan ke Biro 01 untuk diverifikasi (otomatis tersembunyi jika masih ada berkas `Ditolak` atau sedang dalam status `Pengajuan Ulang`).
  - **Download All Dokumen (ZIP):** Mengunduh seluruh lampiran pendukung dan berkas resmi dalam satu file `.zip`.

---

## 7. Verifikasi Dokumen (Biro 01 / Delegate)
- **Fungsi:** Modul pemeriksaan dan persetujuan berkas pengajuan oleh verifikator Biro 01.
- **Fitur Utama:**
  - Menyetujui (`Disetujui`) atau menolak (`Ditolak`) per item dokumen pendukung maupun berkas resmi (`BAST`, `BAP`, `BAPP`) disertai catatan penolakan.
  - Jika ada minimal 1 item ditolak, status pengajuan otomatis menjadi `Ditolak`.
  - Jika semua item disetujui, status menjadi `Disetujui` (atau otomatis `Done` apabila seluruh dokumen pada Master Data Dokumen telah lengkap dan disetujui).

---

## 8. Laporan (`/reports`)
- **Fungsi:** Rekapitulasi dan ekspor laporan data pengajuan dokumen pembayaran.
- **Fitur Utama:**
  - Filter berdasarkan periode tanggal, pencarian kata kunci, dan status pengajuan (filter `Draft` & `Ditolak` khusus `ppk`).
  - Cetak laporan / ekspor data sesuai filter yang dipilih.

---

## 9. Master Data (`/master`)
- **Fungsi:** Mengelola data referensi utama yang digunakan pada form pengajuan dan monitoring kelengkapan dokumen.
- **Sub-data yang Dikelola:**
  - **Master Jenis Dokumen:** Pengelompokan utama jenis pengadaan (misal: `Kontraktual`, `Non-Kontraktual`). Data yang sudah berelasi dengan pengajuan tidak dapat dihapus.
  - **Master Kategori:** Kategori pengadaan yang terhubung dengan Jenis Dokumen.
  - **Master Jenis Pembayaran:** Jenis tagihan/pembayaran (misal: `Uang Muka`, `Termin`, `Sekaligus`).
  - **Master Data Dokumen:** Daftar dokumen persyaratan wajib yang menjadi acuan checklist pada form upload dan menu Monitoring.

---

## 10. Manajemen User (`/users`)
- **Fungsi:** Mengelola akun pengguna sistem SIPANDA (khusus Administrator/Superadmin).
- **Fitur Utama:** Tambah, edit, aktif/nonaktifkan user, serta pengaturan role (`ppk`, `biro_01`, `delegate`, `superadmin`) dan unit kerja.

---

## 11. Audit Trail (`/audit`)
- **Fungsi:** Mencatat seluruh jejak aktivitas pengguna secara transparan dan permanen.
- **Aktivitas yang Tercatat:**
  - Pendaftaran, pembaruan, dan penghapusan dokumen (`CREATE_DOCUMENT`, `UPDATE_DOCUMENT`, `DELETE_DOCUMENT`).
  - Generate dan upload berkas resmi (`BAST`, `BAP`, `BAPP`).
  - Pengiriman dan pengajuan ulang ke Biro 01 (`SUBMIT_DOKUMEN`, `RESUBMIT_DOKUMEN`).
  - Proses review dan keputusan verifikasi Biro 01 (`REVIEW_DOCUMENT`, `VERIFY_APPROVE`, `VERIFY_REJECT`).

---

## 12. Notifikasi (Ikon Lonceng di Header)
- **Fungsi:** Memberikan informasi cepat terkait pembaruan status pengajuan (dokumen baru masuk untuk Biro 01, atau dokumen disetujui/ditolak untuk PPK).
- **Perilaku:** Klik pada item notifikasi akan menandai notifikasi tersebut sebagai sudah dibaca.
