const { getLegendForStatus } = require('../utils/status.util');

class PaymentDocument {
  constructor({
    id,
    nomor_surat,
    nomor_agenda,
    nama_kegiatan,
    kategori = 'LS-Kontraktual',
    kategori_nama = null,
    ppk_id = null,
    ppk_name,
    unit_kerja,
    nilai_pembayaran = 0,
    tanggal_pengajuan = new Date().toISOString().split('T')[0],
    jenis_dokumen = '',
    jenis_dokumen_nama = null,
    jenis_tagihan = '',
    jenis_tagihan_nama = null,
    perihal = '',
    tanggal_dokumen = null,
    tanggal_diterima = new Date().toISOString().split('T')[0],
    pihak_eksternal = '',
    keterangan = '',

    bast_generated = false,
    bap_generated = false,
    bapp_generated = false,
    bast_signed_file = null,
    bap_signed_file = null,
    bapp_signed_file = null,
    sumber_anggaran = '',
    verifikator_id = null,
    verifikator_name = null,
    jenis_dokumen_id = null,
    kategori_id = null,
    jenis_tagihan_id = null,
    official_docs_data = {},
    official_docs_verification = {},
    status = 'menunggu_verifikasi',
    catatan_revisi = '',
    catatan_verifikasi = '',
    tanggal_verifikasi = null,
    verified_by_name = null,
    verified_by_unit = null,
    verified_by_role = null,
    attachments = [],
    created_at = new Date().toISOString(),
    updated_at = new Date().toISOString(),
  }) {
    this.id = id;
    this.nomor_surat = nomor_surat;
    this.nomor_agenda = nomor_agenda || `AGD-${Date.now().toString().slice(-4)}`;
    this.nama_kegiatan = nama_kegiatan || perihal || '-';
    this.kategori = kategori || jenis_dokumen || 'LS-Kontraktual';
    this.kategori_nama = kategori_nama || null;
    this.ppk_id = ppk_id || null;
    this.ppk_name = ppk_name;
    this.unit_kerja = unit_kerja;
    this.nilai_pembayaran = Number(nilai_pembayaran) || 0;
    this.tanggal_pengajuan = tanggal_pengajuan;

    this.jenis_dokumen = jenis_dokumen;
    this.jenis_dokumen_nama = jenis_dokumen_nama || null;
    this.jenis_tagihan = jenis_tagihan;
    this.jenis_tagihan_nama = jenis_tagihan_nama || null;
    this.perihal = perihal;
    this.tanggal_dokumen = tanggal_dokumen;
    this.tanggal_diterima = tanggal_diterima;
    this.pihak_eksternal = pihak_eksternal;
    this.keterangan = keterangan;

    this.status = status;
    this.bast_generated = Boolean(bast_generated);
    this.bap_generated = Boolean(bap_generated);
    this.bapp_generated = Boolean(bapp_generated);
    this.bast_signed_file = bast_signed_file || null;
    this.bap_signed_file = bap_signed_file || null;
    this.bapp_signed_file = bapp_signed_file || null;
    this.sumber_anggaran = sumber_anggaran || '';
    this.verifikator_id = verifikator_id || null;
    this.verifikator_name = verifikator_name || null;
    this.jenis_dokumen_id = jenis_dokumen_id || null;
    this.kategori_id = kategori_id || null;
    this.jenis_tagihan_id = jenis_tagihan_id || null;
    this.official_docs_data = official_docs_data || {};
    this.official_docs_verification = official_docs_verification || {};
    this.catatan_revisi = catatan_revisi;
    this.catatan_verifikasi = catatan_verifikasi;
    this.tanggal_verifikasi = tanggal_verifikasi;
    this.verified_by_name = verified_by_name;
    this.verified_by_unit = verified_by_unit;
    this.verified_by_role = verified_by_role;
    this.attachments = attachments;
    this.created_at = created_at;
    this.updated_at = updated_at;

    const legend = getLegendForStatus(status);
    this.legend_status = legend.label;
    this.legend_color = legend.color;
  }
}

module.exports = PaymentDocument;
