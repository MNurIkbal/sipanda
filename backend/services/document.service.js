const documentRepository = require('../repositories/document.repository');
const userRepository = require('../repositories/user.repository');
const auditService = require('./audit.service');
const { getLegendForStatus } = require('../utils/status.util');
const { applyWatermarkToFile } = require('../utils/watermark.util');
const AdmZip = require('adm-zip');
const path = require('path');
const fs = require('fs');
const config = require('../config/app.config');
const db = require('../config/db');

class DocumentService {
  async getAllDocuments(filters) {
    return documentRepository.findAll(filters);
  }

  async getDocumentById(id) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');
    return doc;
  }

  async createDocument(data, files = []) {
    const {
      nomor_surat,
      nomor_agenda,
      nama_kegiatan,
      kategori,
      ppk_name,
      unit_kerja,
      nilai_pembayaran,
      user_name,
      user_role,
      user_id,
      jenis_dokumen,
      jenis_tagihan,
      perihal,
      tanggal_dokumen,
      tanggal_diterima,
      pihak_eksternal,
      keterangan,
      status, // 'draft' | 'menunggu_verifikasi'
    } = data;

    // if (!nomor_surat) {
    //   throw new Error('Nomor Surat / Nomor Dokumen wajib diisi!');
    // }
     nomor_surat = "K7383s/jsuyw"
    const existing = await documentRepository.findByNomorSurat(nomor_surat);
    if (existing) {
      throw new Error(`Nomor Surat "${nomor_surat}" sudah terdaftar di database!`);
    }

    // Parse attachments dari metadata request form
    let attachmentMeta = [];
    try {
      if (data.attachment_meta) {
        attachmentMeta = JSON.parse(data.attachment_meta);
      }
    } catch (e) {
      attachmentMeta = [];
    }

    // Watermark semua berkas yang baru diupload
    const uploaderName = user_name || ppk_name || 'Petugas';
    for (const file of files) {
      if (file.path) {
        await applyWatermarkToFile(file.path, uploaderName);
      }
    }

    const attachments = files.map((file, idx) => {
      const meta = attachmentMeta[idx] || {};
      const paramsObj = meta.params || meta.metadata || {};
      return {
        file_name: file.originalname,
        file_path: `/uploads/${file.filename}`,
        file_size: file.size,
        mime_type: file.mimetype,
        document_type: meta.document_type || data[`doc_type_${idx}`] || 'Dokumen Pendukung',
        nomor_dokumen: meta.nomor_dokumen || data[`doc_num_${idx}`] || '',
        tanggal_dokumen: meta.tanggal_dokumen || data[`doc_date_${idx}`] || null,
        nilai_pembayaran: Number(meta.nilai_pembayaran) || 0,
        uraian: meta.uraian || '',
        nama_perusahaan: meta.nama_perusahaan || '',
        params: paramsObj,
        metadata: paramsObj,
        uploaded_by_id: user_id ? parseInt(user_id) : null,
      };
    });

    const seenDocTypes = new Set();
    for (const att of attachments) {
      const normalizedType = String(att.document_type || '').trim().toLowerCase();
      if (normalizedType) {
        if (seenDocTypes.has(normalizedType)) {
          throw Object.assign(
            new Error(`Judul dokumen "${att.document_type}" tidak boleh sama dengan dokumen pendukung lainnya!`),
            { statusCode: 400 }
          );
        }
        seenDocTypes.add(normalizedType);
      }
    }

    const docStatus = status === 'draft' ? 'draft' : 'menunggu_verifikasi';

    const newDoc = await documentRepository.create({
      nomor_surat,
      nomor_agenda: nomor_agenda || `AGD-${Date.now().toString().slice(-4)}`,
      nama_kegiatan: perihal || nama_kegiatan || jenis_dokumen || 'Pengajuan Pembayaran',
      kategori: data.kategori_pengadaan || kategori || jenis_dokumen || 'Pengadaan Barang / Jasa',
      ppk_name: ppk_name || 'Petugas Pengadaan',
      unit_kerja: unit_kerja || 'PPK Kegiatan Operasional',
      nilai_pembayaran: Number(nilai_pembayaran) || 0,
      jenis_dokumen: jenis_dokumen || '',
      jenis_tagihan: data.jenis_tagihan || jenis_tagihan || '',
      perihal: perihal || '',
      tanggal_dokumen: tanggal_dokumen || null,
      tanggal_diterima: tanggal_diterima || new Date(),
      pihak_eksternal: pihak_eksternal || '',
      keterangan: keterangan || '',
      sumber_anggaran: data.sumber_anggaran || '',
      verifikator_id: data.verifikator_id ? parseInt(data.verifikator_id, 10) : null,
      verifikator_name: data.verifikator_name || null,
      jenis_dokumen_id: data.jenis_dokumen_id ? parseInt(data.jenis_dokumen_id, 10) : null,
      kategori_id: data.kategori_id ? parseInt(data.kategori_id, 10) : null,
      jenis_tagihan_id: data.jenis_tagihan_id ? parseInt(data.jenis_tagihan_id, 10) : null,
      attachments,
      status: docStatus,
      created_by_id: (data.created_by_id || user_id) ? parseInt(data.created_by_id || user_id, 10) : null,
    });

    await auditService.log({
      document_id: newDoc.id,
      nomor_surat: newDoc.nomor_surat,
      user_name: user_name || ppk_name || 'Petugas',
      user_role: user_role || 'petugas',
      action: docStatus === 'draft' ? 'SAVE_DRAFT' : 'CREATE_DOCUMENT',
      description: `Mendaftarkan dokumen ${newDoc.nomor_surat} (${newDoc.jenis_dokumen || newDoc.nama_kegiatan}) dengan ${attachments.length} dokumen pendukung`,
      previous_status: '-',
      new_status: docStatus,
    });

    return newDoc;
  }

  async verifyDocument(id, { action, pesan, verifier_name, verifier_role, verifier_id, passphrase, attachment_decisions, official_decisions }) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    const prevStatus = doc.status;

    // Simpan status verifikasi per-attachment jika dikirim
    if (Array.isArray(attachment_decisions)) {
      for (const dec of attachment_decisions) {
        if (dec && dec.id && (dec.status === 'approved' || dec.status === 'rejected')) {
          await documentRepository.updateAttachment(Number(dec.id), {
            verification_status: dec.status,
            verification_note: dec.status === 'rejected' ? (dec.note || '').trim() : '',
          });
        }
      }
    }

    // Simpan status verifikasi berkas resmi (BAST, BAP, BAPP)
    const nextOfficialVerif = { ...(doc.official_docs_verification || {}) };
    if (official_decisions && typeof official_decisions === 'object') {
      for (const [offType, dec] of Object.entries(official_decisions)) {
        if (dec && (dec.status === 'approved' || dec.status === 'rejected')) {
          nextOfficialVerif[offType] = {
            status: dec.status,
            note: dec.status === 'rejected' ? String(dec.note || '').trim() : '',
          };
        }
      }
    }

    const refreshedDoc = await documentRepository.findById(id);
    const attachments = refreshedDoc?.attachments || [];
    const hasRejectedAtt = attachments.some((a) => a.verification_status === 'rejected');
    const hasRejectedOfficial = ['BAST', 'BAP', 'BAPP'].some(
      (t) =>
        (t === 'BAST' ? refreshedDoc.bast_generated : t === 'BAP' ? refreshedDoc.bap_generated : refreshedDoc.bapp_generated) &&
        nextOfficialVerif[t]?.status === 'rejected'
    );

    const effectiveAction = action === 'process' ? 'process' : (hasRejectedAtt || hasRejectedOfficial || action === 'reject') ? 'reject' : 'approve';

    if (effectiveAction === 'approve') {
      // Cek kelengkapan terhadap seluruh master_dokumen (cocokkan berdasarkan ID atau nama)
      const mdRes = await db.query('SELECT id, nama FROM master_dokumen WHERE is_active IS NOT FALSE');
      const masterRows = mdRes.rows.map((r) => ({
        id: String(r.id),
        nama: String(r.nama || '').trim().toLowerCase(),
      })).filter((r) => r.nama);
      const approvedMasterSet = new Set();

      const approvedAtts = attachments.filter((a) => a.verification_status === 'approved' || !Array.isArray(attachment_decisions));
      for (const att of approvedAtts) {
        const dt = String(att.document_type || '').trim().toLowerCase();
        if (!dt) continue;
        const matched = masterRows.find((m) => m.id === dt || m.nama === dt || m.nama.includes(dt) || dt.includes(m.nama));
        if (matched) approvedMasterSet.add(matched.id);
      }

      if (refreshedDoc.bast_generated && nextOfficialVerif.BAST?.status !== 'rejected') {
        const matched = masterRows.find((m) => m.nama.includes('bast') || m.nama.includes('serah terima'));
        if (matched) approvedMasterSet.add(matched.id);
      }
      if (refreshedDoc.bap_generated && nextOfficialVerif.BAP?.status !== 'rejected') {
        const matched = masterRows.find((m) => (m.nama.includes('bap') && !m.nama.includes('bapp')) || m.nama.includes('berita acara pembayaran'));
        if (matched) approvedMasterSet.add(matched.id);
      }
      if (refreshedDoc.bapp_generated && nextOfficialVerif.BAPP?.status !== 'rejected') {
        const matched = masterRows.find((m) => m.nama.includes('bapp') || m.nama.includes('penyelesaian pekerjaan'));
        if (matched) approvedMasterSet.add(matched.id);
      }

      const isAllMasterComplete = masterRows.length > 0 && approvedMasterSet.size >= masterRows.length;
      const targetStatus = isAllMasterComplete ? 'done' : 'disetujui';
      const targetLegend = isAllMasterComplete ? 'Done' : 'Disetujui';

      const updated = await documentRepository.update(id, {
        status: targetStatus,
        legend_status: targetLegend,
        legend_color: 'emerald',
        catatan_verifikasi: pesan || (isAllMasterComplete ? 'Seluruh dokumen master lengkap dan disetujui Biro 01.' : 'Berkas disetujui sebagian oleh Biro 01 (Menunggu kelengkapan cicilan berikutnya).'),
        tanggal_verifikasi: new Date(),
        verified_by_id: verifier_id ? parseInt(verifier_id) : null,
        official_docs_verification: JSON.stringify(nextOfficialVerif),
      });

      await auditService.log({
        document_id: doc.id,
        nomor_surat: doc.nomor_surat,
        user_name: verifier_name || 'Biro 01 Keuangan',
        user_role: verifier_role || 'biro_01',
        action: 'VERIFY_APPROVE',
        description: `Menyetujui dokumen ${doc.nomor_surat}. Status: ${targetLegend} (${approvedMasterSet.size}/${masterRows.length} dokumen master). Catatan: ${pesan || 'Lengkap & Valid'}`,
        previous_status: prevStatus,
        new_status: targetStatus,
      });

      return updated;
    } else if (effectiveAction === 'reject') {
      const rejectedLines = [];
      attachments
        .filter((a) => a.verification_status === 'rejected')
        .forEach((a) => rejectedLines.push(`- ${a.document_type || a.file_name}: ${a.verification_note || 'Perlu diperbaiki'}`));
      ['BAST', 'BAP', 'BAPP'].forEach((t) => {
        if (nextOfficialVerif[t]?.status === 'rejected') {
          rejectedLines.push(`- ${t}: ${nextOfficialVerif[t]?.note || 'Perlu diperbaiki'}`);
        }
      });

      const autoDetail = rejectedLines.length > 0 ? `Dokumen ditolak:\n${rejectedLines.join('\n')}` : '';
      const rejectNote = (pesan && pesan.trim()) || autoDetail || 'Dokumen belum memenuhi kelengkapan berkas dan dikembalikan.';

      const updated = await documentRepository.update(id, {
        status: 'dikembalikan',
        legend_status: 'Ditolak',
        legend_color: 'red',
        catatan_revisi: rejectNote,
        catatan_verifikasi: 'Ditolak oleh Biro 01',
        tanggal_verifikasi: new Date(),
        verified_by_id: verifier_id ? parseInt(verifier_id) : null,
        official_docs_verification: JSON.stringify(nextOfficialVerif),
      });

      await auditService.log({
        document_id: doc.id,
        nomor_surat: doc.nomor_surat,
        user_name: verifier_name || 'Biro 01 Keuangan',
        user_role: verifier_role || 'biro_01',
        action: 'VERIFY_REJECT',
        description: `Menolak dokumen ${doc.nomor_surat}. Status: Ditolak. Alasan: ${rejectNote}`,
        previous_status: prevStatus,
        new_status: 'dikembalikan',
      });

      return updated;
    } else if (effectiveAction === 'process') {
      const updated = await documentRepository.update(id, {
        status: 'review',
        legend_status: 'Review',
        legend_color: 'blue',
      });

      await auditService.log({
        document_id: doc.id,
        nomor_surat: doc.nomor_surat,
        user_name: verifier_name || 'Biro 01 Keuangan',
        user_role: verifier_role || 'biro_01',
        action: 'PROCESS_VERIFICATION',
        description: `Membuka dan memproses review berkas ${doc.nomor_surat}`,
        previous_status: prevStatus,
        new_status: 'review',
      });

      return updated;
    }

    throw new Error('Aksi verifikasi tidak valid!');
  }

  async reviseDocument(id, { nama_kegiatan, kategori, nilai_pembayaran, catatan_perbaikan, user_name, user_role }, files = []) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    const prevStatus = doc.status;

    let attachmentMeta = [];
    try {
      if (arguments[1]?.attachment_meta) {
        attachmentMeta = typeof arguments[1].attachment_meta === 'string'
          ? JSON.parse(arguments[1].attachment_meta)
          : arguments[1].attachment_meta;
      }
    } catch (e) {
      attachmentMeta = [];
    }

    // Watermark semua berkas baru hasil revisi
    const uploaderName = user_name || 'Petugas';
    for (const file of files) {
      if (file.path) {
        await applyWatermarkToFile(file.path, uploaderName);
      }
    }

    const newAttachments = files.map((file, idx) => {
      const meta = attachmentMeta[idx] || {};
      return {
        file_name: file.originalname,
        file_path: `/uploads/${file.filename}`,
        file_size: file.size,
        mime_type: file.mimetype,
        document_type: meta.document_type || meta.jenis_dokumen || 'File Revisi',
        nomor_dokumen: meta.nomor_dokumen || '',
        tanggal_dokumen: meta.tanggal_dokumen || meta.tanggal || null,
      };
    });

    if (newAttachments.length > 0) {
      await documentRepository.addAttachments(id, newAttachments);
    }

    const updateData = {
      nama_kegiatan: nama_kegiatan || doc.nama_kegiatan,
      kategori: kategori || doc.kategori,
      status: 'menunggu_verifikasi_ulang',
      legend_status: 'Pengajuan Ulang',
      legend_color: 'orange',
      catatan_revisi: null,
      catatan_perbaikan: catatan_perbaikan ? String(catatan_perbaikan).trim() : doc.catatan_perbaikan,
    };

    if (nilai_pembayaran) {
      updateData.nilai_pembayaran = Number(nilai_pembayaran);
    }

    const updated = await documentRepository.update(id, updateData);

    await auditService.log({
      document_id: doc.id,
      nomor_surat: doc.nomor_surat,
      user_name: user_name || doc.ppk_name,
      user_role: user_role || 'petugas',
      action: 'REVISE_DOCUMENT',
      description: `PPK mengirim ulang dokumen (Pengajuan Ulang) dan mengunggah ${newAttachments.length} file perbaikan. Catatan: ${catatan_perbaikan || 'Sudah disesuaikan.'}`,
      previous_status: prevStatus,
      new_status: 'menunggu_verifikasi_ulang',
    });

    return updated;
  }

  async updateStage(id, { next_stage, user_name, user_role, note }) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    const legend = getLegendForStatus(next_stage);
    const prevStatus = doc.status;

    const updated = await documentRepository.update(id, {
      status: next_stage,
      legend_status: legend.label,
      legend_color: legend.color,
    });

    await auditService.log({
      document_id: doc.id,
      nomor_surat: doc.nomor_surat,
      user_name: user_name || 'Biro 01 Keuangan',
      user_role: user_role || 'biro_01',
      action: `STAGE_${next_stage.toUpperCase()}`,
      description: note || `Tahapan diperbarui menjadi ${legend.label}`,
      previous_status: prevStatus,
      new_status: next_stage,
    });

    return updated;
  }

  async saveOfficialDoc(id, { type, formData, user_name, user_role }) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    const upperType = (type || '').toUpperCase();
    const existingOfficial = doc.official_docs_data || {};
    existingOfficial[upperType] = {
      formData: formData || {},
      generated_at: new Date().toISOString(),
      generated_by: user_name || 'PPK',
    };

    const updatePayload = {
      official_docs_data: existingOfficial,
    };

    if (upperType === 'BAST') updatePayload.bast_generated = true;
    if (upperType === 'BAP') updatePayload.bap_generated = true;
    if (upperType === 'BAPP') updatePayload.bapp_generated = true;

    const updated = await documentRepository.update(id, updatePayload);

    return updated;
  }

  async resetOfficialDocs(id, { user_name, user_role }) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    // Reset dokumen resmi boleh jika status masih draft atau ditolak (dikembalikan / ditolak)
    if (doc.status !== 'draft' && doc.status !== 'dikembalikan' && doc.status !== 'ditolak') {
      throw new Error('Dokumen resmi hanya dapat direset saat status masih Draft atau Ditolak!');
    }

    const updated = await documentRepository.update(id, {
      bast_generated: false,
      bap_generated: false,
      bapp_generated: false,
      official_docs_data: {},
    });

    await auditService.log({
      document_id: doc.id,
      nomor_surat: doc.nomor_surat,
      user_name: user_name || 'Petugas PPK',
      user_role: user_role || 'ppk',
      action: 'RESET_OFFICIAL_DOCS',
      description: `Mereset berkas resmi BAST, BAP, dan BAPP pada dokumen ${doc.nomor_surat} agar dapat diedit/digenerate ulang`,
      previous_status: doc.status,
      new_status: doc.status,
    });

    return updated;
  }

  async submitToBiro(id, { user_name, user_role }) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    // Cek apakah ini pengiriman pasca PPD (kategori pengadaan dan sudah disetujui / lengkap_valid / disetujui)
    const isApprovedState = doc.status === 'lengkap_valid' || doc.status === 'disetujui';
    const isPpdSubmit = false;

    let targetStatus = 'submit_dokumen';
    let targetLegend = 'Submit Dokumen';
    let targetColor = 'amber';

    if (isPpdSubmit) {
      targetStatus = 'selesai';
      targetLegend = 'Selesai';
      targetColor = 'emerald';
    } else if (
      doc.status === 'dikembalikan' ||
      doc.status === 'ditolak' ||
      doc.status === 'disetujui' ||
      doc.status === 'lengkap_valid'
    ) {
      targetStatus = 'menunggu_verifikasi_ulang';
      targetLegend = 'Pengajuan Ulang';
      targetColor = 'orange';
    }

    const updated = await documentRepository.update(id, {
      status: targetStatus,
      legend_status: targetLegend,
      legend_color: targetColor,
    });

    await auditService.log({
      document_id: doc.id,
      nomor_surat: doc.nomor_surat,
      user_name: user_name || 'Petugas PPK',
      user_role: user_role || 'ppk',
      action: isPpdSubmit
        ? 'SUBMIT_PPD_SELESAI'
        : doc.status === 'dikembalikan' ||
          doc.status === 'ditolak' ||
          doc.status === 'disetujui' ||
          doc.status === 'lengkap_valid'
        ? 'RESUBMIT_DOKUMEN'
        : 'SUBMIT_DOKUMEN',
      description: isPpdSubmit
        ? `PPK mengirim berkas PPD dokumen ${doc.nomor_surat} ke Biro 01 (Status: Selesai)`
        : (doc.status === 'dikembalikan' || doc.status === 'ditolak'
            ? `PPK mengirim ulang dokumen ${doc.nomor_surat} ke Biro 01 (Status: Pengajuan Ulang)`
            : `PPK mengirim dokumen ${doc.nomor_surat} ke Biro 01 (Status: Submit Dokumen)`),
      previous_status: doc.status,
      new_status: targetStatus,
    });

    return updated;
  }

  async markAsReview(id, { user_name, user_role } = {}) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    // Hanya ubah ke status review jika sebelumnya berstatus 'submit_dokumen', 'menunggu_verifikasi', atau 'menunggu_verifikasi_ulang' (pengajuan ulang)
    if (
      doc.status === 'submit_dokumen' ||
      doc.status === 'menunggu_verifikasi' ||
      doc.status === 'menunggu_verifikasi_ulang'
    ) {
      const updated = await documentRepository.update(id, {
        status: 'review',
        legend_status: 'Review',
        legend_color: 'blue',
      });

      await auditService.log({
        document_id: doc.id,
        nomor_surat: doc.nomor_surat,
        user_name: user_name || 'Biro 01 Keuangan',
        user_role: user_role || 'biro_01',
        action: 'REVIEW_DOCUMENT',
        description: `Biro 01 membuka berkas dokumen ${doc.nomor_surat} (Status: Review)`,
        previous_status: doc.status,
        new_status: 'review',
      });

      return updated;
    }

    return doc;
  }

  async editDocument(id, bodyData, files = []) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    // Aturan Kunci: PPK hanya diblokir jika dokumen sudah berstatus done (lengkap keseluruhan)
    if (doc.status === 'done' && bodyData.user_role !== 'biro_01' && bodyData.user_role !== 'superadmin') {
      throw new Error(`Dokumen ${doc.nomor_surat} sudah berstatus Done dan tidak dapat diedit oleh PPK.`);
    }

    const {
      nomor_surat,
      jenis_dokumen,
      jenis_tagihan,
      perihal,
      tanggal_dokumen,
      tanggal_diterima,
      pihak_eksternal,
      unit_kerja,
      ppk_name,
      nilai_pembayaran,
      keterangan,
      attachment_meta,
      user_name,
      user_role,
    } = bodyData;

    const updatePayload = {};
    if (nomor_surat) updatePayload.nomor_surat = nomor_surat.trim();
    if (jenis_dokumen) updatePayload.jenis_dokumen = jenis_dokumen.trim();
    if (jenis_tagihan) updatePayload.jenis_tagihan = jenis_tagihan.trim();
    if (bodyData.kategori_pengadaan || bodyData.kategori) {
      updatePayload.kategori = (bodyData.kategori_pengadaan || bodyData.kategori).trim();
    }
    if (perihal) {
      updatePayload.perihal = perihal.trim();
      updatePayload.nama_kegiatan = perihal.trim();
    }
    if (tanggal_dokumen) updatePayload.tanggal_dokumen = tanggal_dokumen;
    if (tanggal_diterima) updatePayload.tanggal_diterima = tanggal_diterima;
    if (pihak_eksternal !== undefined) updatePayload.pihak_eksternal = pihak_eksternal.trim();
    if (unit_kerja) updatePayload.unit_kerja = unit_kerja.trim();
    if (ppk_name) updatePayload.ppk_name = ppk_name.trim();
    if (nilai_pembayaran !== undefined) updatePayload.nilai_pembayaran = Number(nilai_pembayaran) || 0;
    if (keterangan !== undefined) updatePayload.keterangan = keterangan.trim();
    if (bodyData.sumber_anggaran !== undefined) updatePayload.sumber_anggaran = bodyData.sumber_anggaran.trim();
    if (bodyData.verifikator_id !== undefined) {
      updatePayload.verifikator_id = bodyData.verifikator_id ? parseInt(bodyData.verifikator_id, 10) : null;
    }
    if (bodyData.jenis_dokumen_id !== undefined) {
      updatePayload.jenis_dokumen_id = bodyData.jenis_dokumen_id ? parseInt(bodyData.jenis_dokumen_id, 10) : null;
    }
    if (bodyData.kategori_id !== undefined) {
      updatePayload.kategori_id = bodyData.kategori_id ? parseInt(bodyData.kategori_id, 10) : null;
    }
    if (bodyData.jenis_tagihan_id !== undefined) {
      updatePayload.jenis_tagihan_id = bodyData.jenis_tagihan_id ? parseInt(bodyData.jenis_tagihan_id, 10) : null;
    }
    if (bodyData.verifikator_name !== undefined) {
      updatePayload.verifikator_name = bodyData.verifikator_name ? bodyData.verifikator_name.trim() : null;
    }
    if (bodyData.catatan_perbaikan) {
      updatePayload.catatan_perbaikan = bodyData.catatan_perbaikan.trim();
    }

    if (bodyData.status === 'review') {
      updatePayload.status = 'review';
      updatePayload.legend_status = 'Review';
      updatePayload.legend_color = 'blue';
      updatePayload.catatan_revisi = null;
    }

    // Update metadata dokumen pendukung yang sudah ada di database (lewati yg sudah disetujui Biro 01)
    if (bodyData.existing_attachments) {
      let existingList = [];
      try {
        existingList = typeof bodyData.existing_attachments === 'string'
          ? JSON.parse(bodyData.existing_attachments)
          : bodyData.existing_attachments;
      } catch (e) {}

      if (Array.isArray(existingList)) {
        for (const item of existingList) {
          if (item && item.id) {
            const dbAtt = await documentRepository.findAttachmentById(Number(item.id));
            if (dbAtt && dbAtt.verification_status === 'approved' && user_role !== 'biro_01' && user_role !== 'superadmin') {
              continue; // Dokumen pendukung yg sudah disetujui Biro 01 terkunci untuk PPK
            }
            const paramsObj = item.params || item.metadata;
            await documentRepository.updateAttachment(Number(item.id), {
              document_type: item.document_type || item.jenis_dokumen,
              nomor_dokumen: item.nomor_dokumen,
              tanggal_dokumen: item.tanggal_dokumen || item.tanggal,
              nilai_pembayaran: item.nilai_pembayaran,
              uraian: item.uraian,
              nama_perusahaan: item.nama_perusahaan,
              params: paramsObj,
              metadata: paramsObj,
            });
          }
        }
      }
    }

    // Tambah atau ganti berkas jika ada yang diupload saat edit
    if (files && files.length > 0) {
      let metaList = [];
      try {
        if (attachment_meta) {
          metaList = typeof attachment_meta === 'string' ? JSON.parse(attachment_meta) : attachment_meta;
        }
      } catch (e) {}

      // Watermark semua berkas baru hasil revisi
      const uploaderName = user_name || 'Petugas';
      for (const file of files) {
        if (file.path) {
          await applyWatermarkToFile(file.path, uploaderName);
        }
      }

      const brandNewAttachments = [];
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        const meta = metaList[idx] || {};
        const paramsObj = meta.params || meta.metadata || {};
        if (meta.replace_attachment_id) {
          const existingAtt = await documentRepository.findAttachmentById(Number(meta.replace_attachment_id));
          if (existingAtt && existingAtt.verification_status === 'approved' && user_role !== 'biro_01' && user_role !== 'superadmin') {
            continue;
          }
          await documentRepository.updateAttachment(Number(meta.replace_attachment_id), {
            file_name: file.originalname,
            file_path: `/uploads/${file.filename}`,
            file_size: file.size,
            mime_type: file.mimetype,
            document_type: meta.document_type || meta.jenis_dokumen || existingAtt?.document_type || 'Dokumen Pendukung',
            nomor_dokumen: meta.nomor_dokumen || '-',
            tanggal_dokumen: meta.tanggal_dokumen || meta.tanggal || null,
            nilai_pembayaran: Number(meta.nilai_pembayaran) || 0,
            uraian: meta.uraian || '',
            nama_perusahaan: meta.nama_perusahaan || '',
            params: paramsObj,
            metadata: paramsObj,
            verification_status: 'pending',
            verification_note: '',
          });
        } else {
          brandNewAttachments.push({
            file_name: file.originalname,
            file_path: `/uploads/${file.filename}`,
            file_size: file.size,
            mime_type: file.mimetype,
            document_type: meta.document_type || meta.jenis_dokumen || 'Dokumen Pendukung Tambahan',
            nomor_dokumen: meta.nomor_dokumen || '-',
            tanggal_dokumen: meta.tanggal_dokumen || meta.tanggal || null,
            nilai_pembayaran: Number(meta.nilai_pembayaran) || 0,
            uraian: meta.uraian || '',
            nama_perusahaan: meta.nama_perusahaan || '',
            params: paramsObj,
            metadata: paramsObj,
          });
        }
      }

      if (brandNewAttachments.length > 0) {
        await documentRepository.addAttachments(id, brandNewAttachments);
      }
    }

    const updated = await documentRepository.update(id, updatePayload);

    await auditService.log({
      document_id: doc.id,
      nomor_surat: updated.nomor_surat,
      user_name: user_name || ppk_name || 'Petugas',
      user_role: user_role || 'ppk',
      action: 'EDIT_DOCUMENT',
      description: `Memperbarui data dokumen ${updated.nomor_surat}`,
      previous_status: doc.status,
      new_status: updated.status,
    });

    return updated;
  }

  async deleteAttachment(attachmentId, { user_name, user_role } = {}) {
    const existing = await documentRepository.findAttachmentById(attachmentId);
    if (!existing) throw new Error('Dokumen pendukung tidak ditemukan atau telah dihapus!');
    if (existing.verification_status === 'approved' && user_role !== 'biro_01' && user_role !== 'superadmin') {
      throw new Error('Dokumen pendukung ini sudah disetujui Biro 01 dan terkunci sehingga tidak dapat dihapus.');
    }
    const deleted = await documentRepository.deleteAttachment(attachmentId);
    if (!deleted) throw new Error('Dokumen pendukung tidak ditemukan atau telah dihapus!');

    await auditService.log({
      document_id: deleted.document_id,
      user_name: user_name || 'Petugas',
      user_role: user_role || 'ppk',
      action: 'DELETE_ATTACHMENT',
      description: `Menghapus berkas dokumen pendukung ${deleted.file_name} (${deleted.document_type || 'Lampiran'}) dari database`,
    });

    return deleted;
  }

  async deleteDocument(id, { user_name, user_role } = {}) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan atau gagal dihapus!');

    // Aturan Kunci: Dokumen boleh dihapus jika berstatus draft atau ditolak
    if (doc.status !== 'draft' && doc.status !== 'dikembalikan' && doc.status !== 'ditolak') {
      throw new Error(`Dokumen ${doc.nomor_surat} berstatus "${doc.legend_status || doc.status}" dan tidak dapat dihapus.`);
    }

    const deleted = await documentRepository.delete(id);

    await auditService.log({
      document_id: null,
      nomor_surat: doc.nomor_surat,
      user_name: user_name || 'Admin',
      user_role: user_role || 'admin',
      action: 'DELETE_DOCUMENT',
      description: `Menghapus dokumen permohonan pembayaran ${doc.nomor_surat} (${doc.nama_kegiatan}) dari database`,
      previous_status: doc.status,
      new_status: 'DIHAPUS',
    });

    return deleted;
  }

  async generateDocumentZip(id) {
    const doc = await documentRepository.findById(id);
    if (!doc) throw new Error('Dokumen tidak ditemukan!');

    const zip = new AdmZip();
    const safeNomorSurat = (doc.nomor_surat || `DOC_${doc.id}`).replace(/[/\\?%*:|"<>]/g, '_');
    const zipFilename = `Dokumen_${safeNomorSurat}.zip`;

    const attachments = doc.attachments || [];
    let fileCount = 0;

    for (let i = 0; i < attachments.length; i++) {
      const att = attachments[i];
      if (!att.file_path) continue;

      // Hapus leading /uploads atau uploads dari file_path
      const relativePath = att.file_path.replace(/^\/?uploads\/?/, '');
      const fullPath = path.join(__dirname, '..', config.uploadDir || 'uploads', relativePath);

      if (fs.existsSync(fullPath)) {
        // Tentukan nama file yang informatif di dalam zip
        const prefix = att.document_type ? `${att.document_type.replace(/[/\\?%*:|"<>]/g, '_')}_` : '';
        const originalName = att.file_name || path.basename(fullPath);
        const entryName = `${i + 1}_${prefix}${originalName}`.replace(/\s+/g, '_');

        if (entryName.toLowerCase().endsWith('.docx')) {
          try {
            const now = new Date();
            const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
            const pad = (n) => String(n).padStart(2, '0');
            const wmText = `${doc.ppk_name || 'Petugas'} | ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
            const docxZip = new AdmZip(fullPath);
            const footerPath = 'word/footer1.xml';
            const wmPara = `<w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:color w:val="64748B"/><w:sz w:val="16"/></w:rPr><w:t>${wmText}</w:t></w:r></w:p>`;
            if (docxZip.getEntry(footerPath)) {
              let fXml = docxZip.readAsText(footerPath);
              fXml = fXml.replace('</w:ftr>', `${wmPara}</w:ftr>`);
              docxZip.updateFile(footerPath, Buffer.from(fXml, 'utf8'));
            } else {
              const newFooter = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${wmPara}</w:ftr>`;
              docxZip.addFile(footerPath, Buffer.from(newFooter, 'utf8'));
              let ct = docxZip.readAsText('[Content_Types].xml');
              if (ct && !ct.includes('/word/footer1.xml')) {
                ct = ct.replace('</Types>', '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
                docxZip.updateFile('[Content_Types].xml', Buffer.from(ct, 'utf8'));
              }
              let rels = docxZip.readAsText('word/_rels/document.xml.rels');
              if (rels && !rels.includes('footer1.xml')) {
                rels = rels.replace('</Relationships>', '<Relationship Id="rIdWmFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>');
                docxZip.updateFile('word/_rels/document.xml.rels', Buffer.from(rels, 'utf8'));
              }
              let docXml = docxZip.readAsText('word/document.xml');
              if (docXml && docXml.includes('<w:sectPr')) {
                docXml = docXml.replace(/<w:sectPr([^>]*)>/, '<w:sectPr$1><w:footerReference w:type="default" r:id="rIdWmFooter"/>');
                docxZip.updateFile('word/document.xml', Buffer.from(docXml, 'utf8'));
              }
            }
            zip.addFile(entryName, docxZip.toBuffer());
          } catch (wmErr) {
            zip.addLocalFile(fullPath, '', entryName);
          }
        } else {
          zip.addLocalFile(fullPath, '', entryName);
        }
        fileCount++;
      }
    }

    // Sertakan Berkas Resmi yang sudah di-upload (BAST, BAP, BAPP)
    const officialFiles = [
      { label: 'BAST', filePath: doc.bast_signed_file },
      { label: 'BAP', filePath: doc.bap_signed_file },
      { label: 'BAPP', filePath: doc.bapp_signed_file },
    ];
    for (const off of officialFiles) {
      if (!off.filePath) continue;
      const relativePath = off.filePath.replace(/^\/?uploads\/?/, '');
      const fullPath = path.join(__dirname, '..', config.uploadDir || 'uploads', relativePath);
      if (fs.existsSync(fullPath)) {
        const entryName = `Berkas_Resmi_${off.label}_${path.basename(fullPath)}`.replace(/\s+/g, '_');
        zip.addLocalFile(fullPath, '', entryName);
        fileCount++;
      }
    }

    if (fileCount === 0) {
      // Jika belum ada file fisik yang tersimpan di disk, tambahkan file info text
      const infoText = `Dokumen: ${doc.nomor_surat}\nPerihal: ${doc.perihal || doc.nama_kegiatan || '-'}\nPPK: ${doc.ppk_name || '-'}\nStatus: ${doc.legend_status || doc.status}\n\nCatatan: Tidak ada berkas fisik lampiran yang tersedia untuk dokumen ini.`;
      zip.addFile('informasi_dokumen.txt', Buffer.from(infoText, 'utf8'));
    }

    const zipBuffer = zip.toBuffer();
    return {
      filename: zipFilename,
      buffer: zipBuffer,
      fileCount,
    };
  }
}

module.exports = new DocumentService();
