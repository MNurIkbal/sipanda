import { PaymentDocument } from "@/types/sipandu.types";
import QRCode from "qrcode";
import { GARUDA_ICON_BASE64 } from "@/lib/garudaBase64";
import { encryptDocId } from "@/lib/cryptoId";

export function numberToIndonesianWords(n: number): string {
  const units = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
  n = Math.floor(Math.abs(n));
  if (n < 12) return units[n];
  if (n < 20) return `${units[n - 10]} Belas`;
  if (n < 100) return `${units[Math.floor(n / 10)]} Puluh${n % 10 !== 0 ? ` ${units[n % 10]}` : ""}`;
  if (n < 200) return `Seratus${n % 100 !== 0 ? ` ${numberToIndonesianWords(n % 100)}` : ""}`;
  if (n < 1000) return `${units[Math.floor(n / 100)]} Ratus${n % 100 !== 0 ? ` ${numberToIndonesianWords(n % 100)}` : ""}`;
  if (n < 2000) return `Seribu${n % 1000 !== 0 ? ` ${numberToIndonesianWords(n % 1000)}` : ""}`;
  if (n < 1000000) return `${numberToIndonesianWords(Math.floor(n / 1000))} Ribu${n % 1000 !== 0 ? ` ${numberToIndonesianWords(n % 1000)}` : ""}`;
  if (n < 1000000000) return `${numberToIndonesianWords(Math.floor(n / 1000000))} Juta${n % 1000000 !== 0 ? ` ${numberToIndonesianWords(n % 1000000)}` : ""}`;
  if (n < 1000000000000) return `${numberToIndonesianWords(Math.floor(n / 1000000000))} Miliar${n % 1000000000 !== 0 ? ` ${numberToIndonesianWords(n % 1000000000)}` : ""}`;
  if (n < 1000000000000000) return `${numberToIndonesianWords(Math.floor(n / 1000000000000))} Triliun${n % 1000000000000 !== 0 ? ` ${numberToIndonesianWords(n % 1000000000000)}` : ""}`;
  return String(n);
}

export function formatRupiahTerbilang(val: string | number): string {
  if (val === undefined || val === null || val === "") return "";
  // Bersihkan karakter non-digit selain koma/titik jika ada
  let num: number;
  if (typeof val === "number") {
    num = Math.floor(val);
  } else {
    // String, misalnya "134.259.000", "Rp 134.259.000", "134259000"
    const cleaned = val.replace(/[^0-9]/g, "");
    num = parseInt(cleaned, 10);
  }
  if (isNaN(num) || num <= 0) return "";
  const words = numberToIndonesianWords(num);
  return `${words} Rupiah`;
}

export const INDONESIAN_DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const INDONESIAN_MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export function convertIndonesianDateDetails(dateStr: string) {
  if (!dateStr) return null;
  // Parse date string (format YYYY-MM-DD)
  const parts = dateStr.split("-");
  let d: Date;
  if (parts.length === 3) {
    d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  } else {
    d = new Date(dateStr);
  }
  if (isNaN(d.getTime())) return null;

  const dayIndex = d.getDay();
  const dateNum = d.getDate();
  const monthIndex = d.getMonth();
  const yearNum = d.getFullYear();

  return {
    hari: INDONESIAN_DAYS[dayIndex] || "Senin",
    tanggalTerbilang: numberToIndonesianWords(dateNum),
    bulanTerbilang: INDONESIAN_MONTHS[monthIndex] || "Januari",
    tahunTerbilang: numberToIndonesianWords(yearNum),
    formattedDate: `${INDONESIAN_DAYS[dayIndex]}, ${dateNum} ${INDONESIAN_MONTHS[monthIndex]} ${yearNum}`,
    standardDate: `${dateNum} ${INDONESIAN_MONTHS[monthIndex]} ${yearNum}`,
    yearNum,
    monthName: INDONESIAN_MONTHS[monthIndex],
  };
}

export type GeneratorType = "BAST" | "BAP" | "BAPP" | "PPD";

export function getDefaultTitle(type: GeneratorType) {
  if (type === "BAST") return "BERITA ACARA SERAH TERIMA PEKERJAAN";
  if (type === "BAP") return "BERITA ACARA PEMBAYARAN";
  if (type === "PPD") return "SURAT PERMINTAAN PENCAIRAN DANA";
  return "BERITA ACARA PENYELESAIAN PEKERJAAN";
}

export function formatWatermarkDateTime(date = new Date()): string {
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year} ${hours}:${minutes}`;
}

export async function getOfficialDocHtml(doc: PaymentDocument, type: GeneratorType, customData?: any, currentUser?: any): Promise<string> {
  const savedData = customData || doc.official_docs_data?.[type]?.formData || {};

  // Text watermark pojok kanan bawah
  const watermarkUser = currentUser?.full_name || doc.ppk_name || "Petugas";
  const watermarkText = `${watermarkUser} | ${formatWatermarkDateTime(new Date())}`;

  // Generate QR Code untuk tanda tangan digital dokumen resmi
  const isApproved =
    doc.status === "lengkap_valid" ||
    doc.status === "disetujui" ||
    doc.status === "sedang_diproses" ||
    doc.status === "pengajuan_kppn" ||
    doc.status === "menunggu_pencairan" ||
    doc.status === "dana_cair" ||
    doc.status === "selesai";

  let qrCodeDataUrl = "";
  if (isApproved && typeof window !== "undefined") {
    try {
      // Enkripsi ID dokumen agar tidak tampak angka ID asli pada URL yang tertera di QR Code
      const encryptedToken = encryptDocId(doc.id);
      const verifyUrl = `${window.location.origin}/verify/${encryptedToken}`;
      qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: 140,
        margin: 1,
        errorCorrectionLevel: "H",
      });
    } catch (e) {
      console.error("Gagal generate QRCode untuk cetak berkas resmi:", e);
    }
  }

  const instansi = savedData.instansi || "BADAN INTELIJEN NEGARA";
  const judulSurat = savedData.judulSurat || getDefaultTitle(type);
  const nomorDokumen = savedData.nomorDokumen || `${type}-${doc.id || "2079"} / IX / 2024`;
  const namaPekerjaan = savedData.namaPekerjaan || doc.perihal || doc.nama_kegiatan || "PEKERJAAN PEMELIHARAAN DAN PERAWATAN JARINGAN DOKUMENTASI DAN INFORMASI HUKUM (JDIH)";
  const bebanDipa = savedData.bebanDipa || "ATAS BEBAN DIPA BIN TAHUN ANGGARAN 2024";

  // Tanggal Pelaksanaan
  const convertedDate = savedData.tanggalPelaksanaan
    ? convertIndonesianDateDetails(savedData.tanggalPelaksanaan)
    : null;

  const hari = convertedDate?.hari || savedData.hari || "Senin";
  const tanggalTerbilang = convertedDate?.tanggalTerbilang || savedData.tanggalTerbilang || "Tiga Puluh";
  const bulanTerbilang = convertedDate?.bulanTerbilang || savedData.bulanTerbilang || "September";
  const tahunTerbilang = convertedDate?.tahunTerbilang || savedData.tahunTerbilang || "Dua Ribu Dua Puluh Empat";
  const tanggalPelaksanaanFormatText = convertedDate?.formattedDate || `${hari}, ${tanggalTerbilang} ${bulanTerbilang} ${tahunTerbilang}`;
  const pihak1Nama = savedData.pihak1Nama || doc.ppk_name || "Edy Susanto, S.H., M.H.";
  const pihak1Jabatan = savedData.pihak1Jabatan || "Pejabat Pembuat Komitmen BIN";
  const pihak1Alamat = savedData.pihak1Alamat || "Jalan Seno Raya Pejaten Timur Pasar Minggu Jakarta Selatan";
  const pihak1AtasNama = savedData.pihak1AtasNama || "Badan Intelijen Negara, selanjutnya disebut PPK.";
  const pihak2Nama = savedData.pihak2Nama || "";
  const pihak2Jabatan = savedData.pihak2Jabatan || (doc.pihak_eksternal ? `Direktur ${doc.pihak_eksternal}` : "");
  const pihak2Alamat = savedData.pihak2Alamat || "Gedung Sentral Senayan II Lt. 16, Jl. Asia Afrika No. 8, Jakarta Pusat 10270";
  const pihak2AtasNama = savedData.pihak2AtasNama || (doc.pihak_eksternal ? `${doc.pihak_eksternal}, yang selanjutnya disebut PENYEDIA.` : " yang selanjutnya disebut PENYEDIA.");
  const suratPerjanjian = savedData.suratPerjanjian || (doc.nomor_surat ? `Surat Perjanjian Nomor : ${doc.nomor_surat} tanggal 8 Januari 2024;` : "Surat Perjanjian Nomor : SP-1177 / I /2024 tanggal 8 Januari 2024;");
  const buktiKerja = savedData.buktiKerja || "Bukti Kerja Pekerjaan Pemeliharaan dan Perawatan Jaringan Dokumentasi dan Informasi Hukum (JDIH) bulan September 2024.";
  const presentasePenyedia = savedData.presentasePenyedia || (type === "BAST" ? "91.67%" : "75%");
  const lokasiPekerjaan = savedData.lokasiPekerjaan || "Jakarta";
  const instansiPenerima = savedData.instansiPenerima || "Badan Intelijen Negara";

  // Data khusus BAST (Berita Acara Serah Terima Pekerjaan)
  const bastPenyelesaianNomor = savedData.bastPenyelesaianNomor || `BAPP-2406 / XI /2024`;
  const rawBastPenyelesaianTanggal = savedData.bastPenyelesaianTanggal || `29 November 2024`;
  const bastPenyelesaianTanggal = (() => {
    const m = rawBastPenyelesaianTanggal.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return rawBastPenyelesaianTanggal;
    const bulanIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember",
    ];
    const d = parseInt(m[3], 10);
    const mon = bulanIndo[parseInt(m[2], 10) - 1] || m[2];
    return `${d} ${mon} ${m[1]}`;
  })();
  const bastPeriodePekerjaan = savedData.bastPeriodePekerjaan || `bulan September s.d. November 2024`;

  // Data khusus BAP (Berita Acara Pembayaran)
  const bapTanggalSurat = savedData.bapTanggalSurat || "02 Desember 2024";
  const bapDasarList: string[] = savedData.bapDasarList || [
    "Surat Perjanjian Nomor : SP-1177 / I /2024 tanggal 8 Januari 2024;",
    "Berita Acara Penyelesaian Pekerjaan Nomor : BAPP-2079/IX/2024 tanggal 30 September 2024;",
    "Berita Acara Penyelesaian Pekerjaan Nomor : BAPP-2249/X/2024 tanggal 31 Oktober 2024;",
    "Berita Acara Penyelesaian Pekerjaan Nomor : BAPP-2406/XI/2024 tanggal 29 November 2024;",
    "Berita Acara Serah Terima Pekerjaan Nomor : BAST-1969/XI/2024 tanggal 29 November 2024.",
  ];
  const bapPeriodePembayaran = savedData.bapPeriodePembayaran || "bulan September s/d November 2024";
  const bapNilaiPembayaranAngka = savedData.bapNilaiPembayaranAngka || (doc.nilai_pembayaran ? new Intl.NumberFormat("id-ID").format(doc.nilai_pembayaran) : "134.259.000");
  const bapNilaiPembayaranTerbilang = formatRupiahTerbilang(bapNilaiPembayaranAngka) || savedData.bapNilaiPembayaranTerbilang || "Seratus Tiga Puluh Empat Juta Dua Ratus Lima Puluh Sembilan Ribu Rupiah";
  const bapKppn = savedData.bapKppn || "Kantor Pelayanan Perbendaharaan Negara (KPPN) Jakarta V";
  const bapNilaiKontrak = savedData.bapNilaiKontrak || "537.036.000,-";
  const bapNilaiBapLalu = savedData.bapNilaiBapLalu || "358.024.000,-";
  const bapNilaiPekerjaanSaatIni = savedData.bapNilaiPekerjaanSaatIni || "134.259.000,-";
  const bapDikurangiLalu = savedData.bapDikurangiLalu || "358.024.000,-";
  const bapSisaPembayaran = savedData.bapSisaPembayaran || "44.753.000,-";
  const bapNilaiDibayarkan = savedData.bapNilaiDibayarkan || "134.259.000,-";
  const bapTotalBapIni = savedData.bapTotalBapIni || "492.283.000,-";

  const ttdKiriJabatan1 = savedData.ttdKiriJabatan1 || "Kepala Badan Intelijen Negara";
  const ttdKiriJabatan2 = savedData.ttdKiriJabatan2 || "Pejabat Pembuat Komitmen";
  const ttdKiriNama = savedData.ttdKiriNama || doc.ppk_name || "Edy Susanto, S.H., M.H.";
  const ttdKananInstansi = savedData.ttdKananInstansi || doc.pihak_eksternal || "";
  const ttdKananJabatan = savedData.ttdKananJabatan || "";
  const ttdKananNama = savedData.ttdKananNama || "";

  // Data khusus PPD (Surat Permintaan Pencairan Dana)
  const ppdKopInstansi = savedData.ppdKopInstansi || "";
  const ppdAlamatInstansi = savedData.ppdAlamatInstansi || "";
  const ppdTelpInstansi = savedData.ppdTelpInstansi || "";
  const ppdEmailInstansi = savedData.ppdEmailInstansi || "";
  const ppdNomorSurat = savedData.ppdNomorSurat || nomorDokumen;
  const ppdTujuanPejabat = savedData.ppdTujuanPejabat || "";
  const ppdTujuanInstansi = savedData.ppdTujuanInstansi || "";
  const ppdNamaKegiatan = savedData.ppdNamaKegiatan || namaPekerjaan;
  const ppdNomorKontrakSpk = savedData.ppdNomorKontrakSpk || "";
  const ppdNamaPemohon = savedData.ppdNamaPemohon || "";
  const ppdUraianKegiatan = savedData.ppdUraianKegiatan || "";
  const ppdNomorInvoice = savedData.ppdNomorInvoice || "";
  const ppdTanggalInvoice = savedData.ppdTanggalInvoice || "";
  const ppdJumlahDiminta = savedData.ppdJumlahDiminta || (doc.nilai_pembayaran ? new Intl.NumberFormat("id-ID").format(doc.nilai_pembayaran) : "");
  const ppdTerbilang = savedData.ppdTerbilang || "";
  const ppdNamaBank = savedData.ppdNamaBank || "";
  const ppdNomorRekening = savedData.ppdNomorRekening || "";
  const ppdNamaPemilikRekening = savedData.ppdNamaPemilikRekening || "";
  const ppdKotaTtd = savedData.ppdKotaTtd || "Jakarta";
  const ppdTanggalTtd = savedData.ppdTanggalTtd || "";
  const ppdJabatanPemohonTtd = savedData.ppdJabatanPemohonTtd || "";
  const ppdNamaLengkapTtd = savedData.ppdNamaLengkapTtd || "";
  const ppdNipJabatanTtd = savedData.ppdNipJabatanTtd || "";

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <title>${judulSurat} - ${nomorDokumen}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 18mm 20mm 18mm 20mm;
        }
        * {
          box-sizing: border-box;
        }
        body {
          font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
          color: #111;
          line-height: 1.4;
          font-size: 10.5pt;
          margin: 0;
          padding: 0;
        }
        .header-instansi {
          font-size: 11pt;
          font-weight: bold;
          margin-bottom: 22px;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .title-section {
          text-align: center;
          margin-bottom: 22px;
        }
        .main-title {
          font-size: 12pt;
          font-weight: bold;
          text-decoration: underline;
          margin-bottom: 5px;
          letter-spacing: 0.3px;
        }
        .doc-num {
          font-size: 10.5pt;
          font-weight: bold;
          margin-bottom: 5px;
        }
        .tentang {
          font-size: 10.5pt;
          margin-bottom: 5px;
        }
        .pekerjaan-title {
          font-size: 10.5pt;
          font-weight: bold;
          text-transform: uppercase;
          max-width: 90%;
          margin: 0 auto 5px auto;
          line-height: 1.35;
        }
        .beban-dipa {
          font-size: 10.5pt;
          font-weight: bold;
          text-transform: uppercase;
          line-height: 1.35;
        }
        .p-intro {
          text-align: justify;
          margin-top: 14px;
          margin-bottom: 12px;
          line-height: 1.45;
        }
        .party-block {
          margin-bottom: 14px;
        }
        .party-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 4px;
          font-size: 10.5pt;
        }
        .party-table td {
          vertical-align: top;
          padding: 2.5px 0;
          line-height: 1.35;
        }
        .col-num {
          width: 32px;
          text-align: left;
        }
        .col-label {
          width: 80px;
        }
        .col-colon {
          width: 18px;
          text-align: center;
        }
        .party-closing {
          margin-left: 32px;
          margin-top: 4px;
          margin-bottom: 10px;
          text-align: justify;
          line-height: 1.4;
        }
        .paragraph {
          text-align: justify;
          margin-bottom: 10px;
          line-height: 1.45;
        }
        .point-item {
          display: flex;
          align-items: flex-start;
          margin-bottom: 10px;
          text-align: justify;
          line-height: 1.45;
        }
        .point-num {
          width: 24px;
          flex-shrink: 0;
          font-weight: normal;
        }
        .point-body {
          flex: 1;
        }
        .list-dasar {
          margin-top: 4px;
          margin-bottom: 10px;
          padding-left: 20px;
        }
        .list-dasar li {
          margin-bottom: 4px;
          text-align: justify;
          line-height: 1.4;
        }
        .item-summary {
          margin-left: 10px;
          margin-bottom: 12px;
        }
        .item-summary table {
          font-size: 10.5pt;
          border-collapse: collapse;
        }
        .item-summary td {
          padding: 2px 0;
          vertical-align: top;
        }
        .table-bap {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
          margin-bottom: 14px;
          font-size: 10pt;
          page-break-inside: auto;
        }
        .table-bap th, .table-bap td {
          border: 1px solid #000;
          padding: 6px 8px;
          vertical-align: top;
          line-height: 1.35;
        }
        .table-bap th {
          text-align: center;
          font-weight: bold;
        }
        .table-header-bap {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #000;
          margin-bottom: 14px;
        }
        .table-header-bap td, .table-header-bap th {
          border: 1px solid #000;
          padding: 8px 10px;
          vertical-align: middle;
        }
        .table-ppd {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
          margin-bottom: 14px;
          font-size: 10pt;
        }
        .table-ppd th, .table-ppd td {
          border: 1px solid #000;
          padding: 5px 8px;
          vertical-align: top;
          line-height: 1.35;
        }
        .ttd-section {
          width: 100%;
          margin-top: 24px;
          border-collapse: collapse;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .ttd-col {
          width: 50%;
          text-align: center;
          vertical-align: top;
          font-size: 10.5pt;
          line-height: 1.35;
        }
        .ttd-space {
          height: 55px;
        }
        .ttd-qr-container {
          position: relative;
          display: inline-block;
          width: 95px;
          height: 95px;
          margin: 6px auto;
        }
        .ttd-qr-img {
          width: 95px;
          height: 95px;
          display: block;
        }
        .ttd-garuda-overlay {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 28px;
          height: 28px;
          object-fit: contain;
          background: transparent;
          border: none;
          box-shadow: none;
          padding: 0;
        }
        .ttd-name {
          font-weight: bold;
        }
        .doc-watermark-corner {
          position: fixed;
          bottom: 12px;
          right: 18px;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 8.5pt;
          font-weight: bold;
          color: #64748b;
          background: transparent;
          border: none;
          padding: 0;
          pointer-events: none;
          z-index: 9999;
          letter-spacing: 0.2px;
        }
        @media print {
          html, body {
            height: auto;
            overflow: visible;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .doc-watermark-corner {
            position: fixed;
            bottom: 10mm;
            right: 10mm;
            font-size: 8pt;
            color: #64748b;
            background: transparent;
            border: none;
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      ${type === "PPD"
      ? `
      <!-- FORMAT KHUSUS SURAT PERMINTAAN PENCAIRAN DANA (PPD) SESUAI TEMPLATE GAMBAR -->
      <div style="text-align: center; margin-bottom: 12px;">
        <div style="font-weight: bold; font-size: 11pt; text-transform: uppercase;">
          ${ppdKopInstansi || "[KOP SURAT INSTANSI / PERUSAHAAN]"}
        </div>
        <div style="font-size: 9pt; margin-top: 3px;">
          Alamat: ${ppdAlamatInstansi || "[Alamat Lengkap]"} | Telp: ${ppdTelpInstansi || "[Nomor Telepon]"} | Email: ${ppdEmailInstansi || "[Email Resmi]"}
        </div>
        <hr style="border: 0; border-top: 1.5px solid #000; margin: 10px 0 16px 0;" />
      </div>

      <div style="text-align: center; margin-bottom: 20px;">
        <div style="font-weight: bold; font-size: 11pt; text-transform: uppercase; letter-spacing: 0.5px;">
          SURAT PERMINTAAN PENCAIRAN DANA
        </div>
        <div style="font-size: 10pt; margin-top: 4px;">
          Nomor: ${ppdNomorSurat || "[Nomor Surat]"}
        </div>
      </div>

      <div style="margin-bottom: 16px; font-size: 10pt; line-height: 1.4;">
        <div>Kepada Yth.</div>
        <div style="font-weight: bold;">${ppdTujuanPejabat || "[Nama Pejabat/Bagian Keuangan]"}</div>
        <div style="font-weight: bold;">${ppdTujuanInstansi || "[Nama Instansi/Perusahaan]"}</div>
        <div>di tempat</div>
      </div>

      <div style="margin-bottom: 8px; font-size: 10pt;">
        Dengan hormat,
      </div>

      <div style="margin-bottom: 10px; font-size: 10pt; text-align: justify; line-height: 1.4;">
        Sehubungan dengan ${ppdNamaKegiatan || "[nama kegiatan/pekerjaan/transaksi]"} berdasarkan ${ppdNomorKontrakSpk || "[nomor dan tanggal kontrak/SPK/surat pesanan, jika ada]"}, bersama ini kami mengajukan permintaan pencairan dana dengan rincian sebagai berikut:
      </div>

      <table class="table-ppd">
        <tbody>
          <tr>
            <td style="width: 40%;">Nama pemohon/penyedia</td>
            <td style="width: 60%;">${ppdNamaPemohon || "[Nama lengkap / nama perusahaan]"}</td>
          </tr>
          <tr>
            <td>Nomor kontrak/SPK/pesanan</td>
            <td>${ppdNomorKontrakSpk || "[Nomor dokumen atau tidak berlaku]"}</td>
          </tr>
          <tr>
            <td>Uraian kegiatan/barang/jasa</td>
            <td>${ppdUraianKegiatan || "[Uraian singkat]"}</td>
          </tr>
          <tr>
            <td>Nomor invoice/tagihan</td>
            <td>${ppdNomorInvoice || "[Nomor invoice, jika ada]"}</td>
          </tr>
          <tr>
            <td>Tanggal invoice/tagihan</td>
            <td>${ppdTanggalInvoice || "[Tanggal]"}</td>
          </tr>
          <tr>
            <td>Jumlah yang diminta</td>
            <td style="font-weight: bold;">Rp ${ppdJumlahDiminta || "[Nomor]"}</td>
          </tr>
          <tr>
            <td>Terbilang</td>
            <td style="font-style: italic;">${ppdTerbilang || "[Nominal dalam huruf]"}</td>
          </tr>
          <tr>
            <td>Nama bank</td>
            <td>${ppdNamaBank || "[Nama bank]"}</td>
          </tr>
          <tr>
            <td>Nomor rekening</td>
            <td>${ppdNomorRekening || "[Nomor rekening]"}</td>
          </tr>
          <tr>
            <td>Nama pemilik rekening</td>
            <td>${ppdNamaPemilikRekening || "[Nama sesuai rekening]"}</td>
          </tr>
        </tbody>
      </table>

      <div style="margin-top: 10px; margin-bottom: 8px; font-size: 10pt; line-height: 1.4;">
        Sebagai bahan pemeriksaan dan kelengkapan administrasi, bersama surat ini kami lampirkan dokumen pendukung sesuai ketentuan yang berlaku, yaitu:
      </div>

      <ul style="margin: 4px 0 12px 18px; padding: 0; font-size: 10pt; line-height: 1.5;">
        <li>Invoice/tagihan;</li>
        <li>Kwitansi, apabila dipersyaratkan;</li>
        <li>Kontrak/SPK/surat pesanan, apabila ada;</li>
        <li>BAST atau berita acara pemeriksaan, apabila dipersyaratkan;</li>
        <li>Dokumen pendukung lainnya: [sebutkan].</li>
      </ul>

      <div style="margin-bottom: 10px; font-size: 10pt; text-align: justify; line-height: 1.4;">
        Kami mohon agar permintaan pencairan dana tersebut dapat diperiksa dan diproses sesuai prosedur yang berlaku. Apabila terdapat dokumen atau informasi tambahan yang diperlukan, kami siap melengkapinya.
      </div>

      <div style="margin-bottom: 24px; font-size: 10pt; text-align: justify; line-height: 1.4;">
        Demikian surat permintaan ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.
      </div>

      <table style="width: 100%; border-collapse: collapse; page-break-inside: avoid; font-size: 10pt;">
        <tr>
          <td style="width: 50%;"></td>
          <td style="width: 50%; text-align: right; vertical-align: top;">
            <div>${ppdKotaTtd || "[Kota]"}, ${ppdTanggalTtd || "[Tanggal Bulan Tahun]"}</div>
            <div style="margin-top: 4px;">Hormat kami,</div>
            <div style="font-weight: bold;">${ppdJabatanPemohonTtd || "[Jabatan pemohon/penyedia]"}</div>
            <div style="height: 60px;"></div>
            <div style="font-weight: bold; text-decoration: underline;">${ppdNamaLengkapTtd || "[Nama lengkap]"}</div>
            <div>${ppdNipJabatanTtd || "[NIP / Jabatan, jika berlaku]"}</div>
          </td>
        </tr>
      </table>
      `
      : `
      <div class="header-instansi">${instansi}</div>

      ${type === "BAP"
      ? `
      <table class="table-header-bap">
        <tr>
          <td style="width: 50%; text-align: center; font-weight: bold; font-size: 10pt; text-transform: uppercase;">
            URAIAN PEKERJAAN
          </td>
          <td style="width: 50%; text-align: center; font-weight: bold; font-size: 10pt; text-transform: uppercase;">
            BERITA ACARA PEMBAYARAN
          </td>
        </tr>
        <tr>
          <td style="width: 50%; vertical-align: top; font-weight: bold; font-size: 10pt; padding: 6px 10px;">
            ${namaPekerjaan}
          </td>
          <td style="width: 50%; vertical-align: top; font-size: 10pt; padding: 6px 10px;">
            <div>Nomor &nbsp;&nbsp;: ${nomorDokumen}</div>
            <div>Tanggal : ${bapTanggalSurat}</div>
          </td>
        </tr>
      </table>
      `
      : `
      <div class="title-section">
        <div class="main-title">${judulSurat}</div>
        <div class="doc-num">${nomorDokumen}</div>
        <div class="tentang">tentang</div>
        <div class="pekerjaan-title">${namaPekerjaan}</div>
        <div class="beban-dipa">${bebanDipa}</div>
      </div>
      `
    }

      <div class="p-intro">
        Pada hari ini <strong>${hari}</strong> tanggal <strong>${tanggalTerbilang}</strong> bulan <strong>${bulanTerbilang}</strong> tahun <strong>${tahunTerbilang}</strong>, yang bertanda tangan di bawah ini :
      </div>

      <!-- Pihak 1 (PPK) -->
      <div class="party-block">
        <table class="party-table">
          <tr>
            <td class="col-num">1.</td>
            <td class="col-label">Nama</td>
            <td class="col-colon">:</td>
            <td><strong>${pihak1Nama}</strong></td>
          </tr>
          <tr>
            <td></td>
            <td class="col-label">Jabatan</td>
            <td class="col-colon">:</td>
            <td>${pihak1Jabatan}</td>
          </tr>
          <tr>
            <td></td>
            <td class="col-label">Alamat</td>
            <td class="col-colon">:</td>
            <td>${pihak1Alamat}</td>
          </tr>
        </table>
        <div class="party-closing">
          Dalam hal ini bertindak untuk dan atas nama <strong>${pihak1AtasNama}</strong>
        </div>
      </div>

      <!-- Pihak 2 (Penyedia) -->
      <div class="party-block">
        <table class="party-table">
          <tr>
            <td class="col-num">2.</td>
            <td class="col-label">Nama</td>
            <td class="col-colon">:</td>
            <td><strong>${pihak2Nama}</strong></td>
          </tr>
          <tr>
            <td></td>
            <td class="col-label">Jabatan</td>
            <td class="col-colon">:</td>
            <td>${pihak2Jabatan}</td>
          </tr>
          <tr>
            <td></td>
            <td class="col-label">Alamat</td>
            <td class="col-colon">:</td>
            <td>${pihak2Alamat}</td>
          </tr>
        </table>
        <div class="party-closing">
          Dalam hal ini bertindak untuk dan atas nama <strong>${pihak2AtasNama}</strong>
        </div>
      </div>

      ${type === "BAST"
      ? `
      <div class="paragraph" style="margin-top: 14px; margin-bottom: 10px;">
        Dengan ini <strong>PPK</strong> dan <strong>PENYEDIA</strong> menyatakan sebagai berikut :
      </div>

      <div class="point-item">
        <div class="point-num">1.</div>
        <div class="point-body">
          <strong>PENYEDIA</strong> menyerahkan kepada <strong>PPK</strong> sebesar <strong>${presentasePenyedia}</strong> <strong>${namaPekerjaan}</strong>, ${bastPeriodePekerjaan} berdasarkan Berita Acara Penyelesaian Pekerjaan Nomor : ${bastPenyelesaianNomor} tanggal ${bastPenyelesaianTanggal}.
        </div>
      </div>

      <div class="point-item">
        <div class="point-num">2.</div>
        <div class="point-body">
          <strong>PPK</strong> menerima dari <strong>PENYEDIA</strong> sebesar <strong>${presentasePenyedia}</strong> dan telah diperiksa dalam keadaan baik pekerjaan tersebut yang dilaksanakan berdasarkan Berita Acara Penyelesaian Pekerjaan Nomor : ${bastPenyelesaianNomor} tanggal ${bastPenyelesaianTanggal}.
        </div>
      </div>

      <div class="paragraph" style="margin-top: 12px; margin-bottom: 16px;">
        Demikian Berita Acara Serah Terima Pekerjaan ini dibuat dengan sesungguhnya dan ditanda tangani oleh kedua pihak untuk dipergunakan sebagaimana mestinya.
      </div>
      `
      : type === "BAP"
        ? `
      <div class="paragraph" style="margin-bottom: 4px;">
        Berdasarkan hal-hal sebagai berikut:
      </div>

      <div style="margin-left: 5px; margin-bottom: 6px; font-size: 9.5pt;">
        ${(bapDasarList || [])
          .filter((d: string) => d && d.trim())
          .map(
            (dasar: string, idx: number) => `
          <div style="margin-bottom: 2px;">
            ${idx + 1}. ${dasar}
          </div>
        `
          )
          .join("")}
      </div>

      <div class="paragraph" style="margin-bottom: 6px;">
        Bahwa kedua belah pihak menyatakan sebagai berikut:
      </div>

      <div class="paragraph" style="margin-bottom: 4px;">
        1. <strong>PENYEDIA</strong> berdasarkan hal-hal tersebut di atas berhak menerima pembayaran ${bapPeriodePembayaran} sebesar Rp${bapNilaiPembayaranAngka},- (${bapNilaiPembayaranTerbilang}) dari <strong>PPK</strong>, dengan rincian pembayaran sebagai berikut :
      </div>

      <table class="table-bap">
        <thead>
          <tr>
            <th style="width: 35px;">No</th>
            <th>Rincian Pembayaran</th>
            <th style="width: 140px;">Jumlah (Rp.)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="text-align: center;">1</td>
            <td>Nilai Kontrak</td>
            <td style="text-align: right;">${bapNilaiKontrak}</td>
          </tr>
          <tr>
            <td style="text-align: center;">2</td>
            <td>Nilai Pembayaran s/d Berita Acara Pembayaran (BAP) yang lalu:</td>
            <td style="text-align: right;">${bapNilaiBapLalu}</td>
          </tr>
          <tr>
            <td style="text-align: center;">3</td>
            <td>
              <div>a. Perhitungan Nilai Pembayaran s.d Nilai Pekerjaan saat ini</div>
              <div style="padding-left: 12px;">&gt; Nilai Pekerjaan pada BAP ini:</div>
              <div style="padding-left: 12px;">&gt; Dikurangi nilai pekerjaan pada Berita Acara yang lalu:</div>
              <div style="padding-left: 12px;">&gt; Nilai sisa pembayaran s.d pekerjaan saat ini:</div>
            </td>
            <td style="text-align: right;">
              <div>&nbsp;</div>
              <div>${bapNilaiPekerjaanSaatIni}</div>
              <div>${bapDikurangiLalu}</div>
              <div>${bapSisaPembayaran}</div>
            </td>
          </tr>
          <tr>
            <td>&nbsp;</td>
            <td>b. Nilai Dibayarkan (termasuk pajak-pajak)</td>
            <td style="text-align: right;">${bapNilaiDibayarkan}</td>
          </tr>
          <tr>
            <td style="text-align: center;">4</td>
            <td>Nilai Pembayaran s/d Berita Acara Pembayaran (BAP) ini (termasuk pajak)</td>
            <td style="text-align: right; font-weight: bold;">${bapTotalBapIni}</td>
          </tr>
        </tbody>
      </table>

      <div class="paragraph" style="margin-top: 6px; margin-bottom: 6px;">
        2. <strong>PPK</strong> akan melakukan pembayaran sebagaimana dimaksud pada poin 1 kepada <strong>PENYEDIA</strong> melalui ${bapKppn}
      </div>

      <div class="paragraph">
        Demikian Berita Acara Pembayaran ini dibuat untuk dipergunakan sebagaimana mestinya.
      </div>
      `
        : `
      <div class="paragraph">
        Berdasarkan hal-hal sebagai berikut :
      </div>

      <ul class="list-dasar" style="list-style-type: circle;">
        <li>${suratPerjanjian}</li>
        <li>${buktiKerja}</li>
      </ul>

      <div class="paragraph">
        Dengan ini menyatakan <strong>${namaPekerjaan}</strong> untuk bulan <strong>${bulanTerbilang} ${tahunTerbilang.includes("Empat") ? "2024" : ""}</strong> telah selesai dilaksanakan dengan presentase sebesar <strong>${presentasePenyedia}</strong> dari target 100% yang akan dicapai pada bulan Desember 2024.
      </div>

      <div class="paragraph">
        <strong>PENYEDIA</strong> telah menyelesaikan pekerjaan dengan presentase sebesar <strong>${presentasePenyedia}</strong> dan <strong>PPK</strong> menyatakan menerima dari <strong>PENYEDIA</strong> atas hasil pekerjaan yang telah selesai sebagai berikut :
      </div>

      <div class="item-summary">
        <table>
          <tr>
            <td style="width: 100px;">1. Pekerjaan</td>
            <td style="width: 15px; text-align: center;">:</td>
            <td><strong>${namaPekerjaan}</strong>;</td>
          </tr>
          <tr>
            <td>2. Lokasi</td>
            <td style="text-align: center;">:</td>
            <td>${lokasiPekerjaan};</td>
          </tr>
          <tr>
            <td>3. Instansi</td>
            <td style="text-align: center;">:</td>
            <td>${instansiPenerima}</td>
          </tr>
        </table>
      </div>

      <div class="paragraph">
        Demikian ${judulSurat} ini dibuat dengan sesungguhnya dan ditanda tangani oleh kedua pihak untuk dipergunakan sebagaimana mestinya.
      </div>
      `
    }

      <table class="ttd-section">
        <tr>
          <td class="ttd-col">
            <div style="font-weight: bold;">Untuk dan atas nama</div>
            <div style="font-weight: bold;">${ttdKiriJabatan1}</div>
            ${
              qrCodeDataUrl
                ? `
            <div class="ttd-qr-container">
              <img src="${qrCodeDataUrl}" alt="QR Code Tanda Tangan" class="ttd-qr-img" />
              <img src="${GARUDA_ICON_BASE64}" alt="Garuda" class="ttd-garuda-overlay" />
            </div>
            `
                : `<div class="ttd-space"></div>`
            }
            <div class="ttd-name">${ttdKiriNama}</div>
          </td>
          <td class="ttd-col">
            <div style="font-weight: bold;">Untuk dan atas nama</div>
            <div style="font-weight: bold;">${ttdKananInstansi}</div>
            <div style="font-weight: bold;">${ttdKananJabatan}</div>
            <div class="ttd-space"></div>
            <div class="ttd-name">${ttdKananNama}</div>
          </td>
        </tr>
      </table>
      `
    }

      <script>
        window.onload = function() {
          window.print();
        };
      </script>
    </body>
    </html>
  `;
}

export async function printOfficialDoc(doc: PaymentDocument, type: GeneratorType, customData?: any, currentUser?: any) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Popup terblokir oleh browser. Harap izinkan popup untuk mencetak dokumen.");
    return false;
  }

  const html = await getOfficialDocHtml(doc, type, customData, currentUser);
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return true;
}


export async function downloadOfficialDocPdf(doc: PaymentDocument, type: GeneratorType, customData?: any, currentUser?: any) {
  if (typeof window === "undefined") return false;

  const rawHtml = await getOfficialDocHtml(doc, type, customData, currentUser);
  const cleanNomor = String(doc.nomor_surat || doc.id || "berkas").replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `${type}_${cleanNomor}.pdf`;

  try {
    const html2pdfModule = (await import("html2pdf.js")).default;

    const container = document.createElement("div");
    container.innerHTML = rawHtml;
    const bodyContent = container.querySelector("body") || container;

    const opt = {
      margin: [10, 15, 10, 15] as [number, number, number, number],
      filename: fileName,
      image: { type: "jpeg" as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: "mm" as const, format: "a4" as const, orientation: "portrait" as const },
      pagebreak: { mode: ["avoid-all", "css", "legacy"] as any },
    };

    await html2pdfModule().set(opt).from(bodyContent).save();
    return true;
  } catch (err) {
    console.error("Gagal download PDF via html2pdf, membuka jendela cetak/simpan PDF...", err);
    return printOfficialDoc(doc, type, customData, currentUser);
  }
}


