const documentService = require('../services/document.service');
const { successResponse, errorResponse } = require('../utils/response.util');

class DocumentController {
  async getAllDocuments(req, res) {
    try {
      const { status, search, unit_kerja, jenis_dokumen, start_date, end_date, page, limit, user_role, ppk_id, verifikator_id } = req.query;
      const documents = await documentService.getAllDocuments({ status, search, unit_kerja, jenis_dokumen, start_date, end_date, page, limit, user_role, ppk_id, verifikator_id });
      return successResponse(res, 'Berhasil memuat daftar dokumen', documents);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  async getDocumentById(req, res) {
    try {
      const doc = await documentService.getDocumentById(req.params.id);
      return successResponse(res, 'Berhasil memuat detail dokumen', doc);
    } catch (err) {
      return errorResponse(res, err.message, 404);
    }
  }

  async downloadDocumentZip(req, res) {
    try {
      const zipData = await documentService.generateDocumentZip(req.params.id);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${zipData.filename}"`);
      res.setHeader('Content-Length', zipData.buffer.length);
      return res.send(zipData.buffer);
    } catch (err) {
      return errorResponse(res, err.message || 'Gagal mengunduh berkas zip dokumen', 500);
    }
  }

  async createDocument(req, res) {
    try {
      const doc = await documentService.createDocument(req.body, req.files || []);
      return successResponse(res, 'Dokumen berhasil disimpan dan diajukan ke Biro 01!', doc, 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async verifyDocument(req, res) {
    try {
      const { action, pesan, verifier_name, verifier_role, verifier_id, passphrase, attachment_decisions, official_decisions } = req.body;
      const doc = await documentService.verifyDocument(req.params.id, {
        action,
        pesan,
        verifier_name,
        verifier_role,
        verifier_id,
        passphrase,
        attachment_decisions,
        official_decisions,
      });

      const message =
        action === 'approve'
          ? 'Dokumen berhasil disetujui (Lengkap/Valid)!'
          : action === 'reject'
          ? 'Dokumen dikembalikan ke PPK dengan catatan revisi!'
          : 'Status dokumen berhasil diperbarui';

      return successResponse(res, message, doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async reviseDocument(req, res) {
    try {
      const doc = await documentService.reviseDocument(req.params.id, req.body, req.files || []);
      return successResponse(res, 'Revisi berhasil disimpan dan diteruskan ke Biro 01!', doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async editDocument(req, res) {
    try {
      const doc = await documentService.editDocument(req.params.id, req.body, req.files || []);
      return successResponse(res, 'Perubahan data dokumen berhasil disimpan!', doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async updateStage(req, res) {
    try {
      const doc = await documentService.updateStage(req.params.id, req.body);
      return successResponse(res, 'Tahapan pembayaran berhasil diperbarui!', doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async saveOfficialDoc(req, res) {
    try {
      const { type, formData, user_name, user_role } = req.body;
      const doc = await documentService.saveOfficialDoc(req.params.id, { type, formData, user_name, user_role });
      return successResponse(res, `Dokumen ${type} berhasil digenerate dan dikunci!`, doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async resetOfficialDocs(req, res) {
    try {
      const { user_name, user_role } = req.body;
      const doc = await documentService.resetOfficialDocs(req.params.id, { user_name, user_role });
      return successResponse(res, 'Berkas resmi BAST, BAP, dan BAPP berhasil direset!', doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async submitToBiro(req, res) {
    try {
      const { user_name, user_role } = req.body;
      const doc = await documentService.submitToBiro(req.params.id, { user_name, user_role });
      return successResponse(res, 'Dokumen berhasil dikirim ke Biro 01 Keuangan!', doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async markAsReview(req, res) {
    try {
      const { user_name, user_role } = req.body;
      const doc = await documentService.markAsReview(req.params.id, { user_name, user_role });
      return successResponse(res, 'Status dokumen diperbarui menjadi Review', doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteDocument(req, res) {
    try {
      const { user_name, user_role } = req.query;
      const doc = await documentService.deleteDocument(req.params.id, { user_name, user_role });
      return successResponse(res, `Dokumen ${doc.nomor_surat} berhasil dihapus dari database!`, doc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteAttachment(req, res) {
    try {
      const { user_name, user_role } = req.query;
      const deleted = await documentService.deleteAttachment(req.params.attachmentId, { user_name, user_role });
      return successResponse(res, `Berkas lampiran ${deleted.file_name} berhasil dihapus dari database!`, deleted);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  // VeriText OCR & Intelligent Document Metadata Extraction
  async extractDocumentMetadata(req, res) {
    try {
      if (!req.file) {
        return errorResponse(res, 'Silakan unggah file dokumen untuk diekstrak oleh VeriText!', 400);
      }
      const veritextService = require('../services/veritext.service');
      const extractionResult = await veritextService.extractDocument(
        req.file.path,
        req.file.originalname,
        req.file.mimetype
      );

      return successResponse(
        res,
        'Metadata dokumen berhasil diekstrak dengan sukses!',
        {
          file_name: req.file.originalname,
          file_path: `/uploads/${req.file.filename}`,
          file_size: req.file.size,
          mime_type: req.file.mimetype,
          ...extractionResult,
        }
      );
    } catch (err) {
      return errorResponse(res, `Gagal memproses ekstraksi VeriText: ${err.message}`, 500);
    }
  }

  async uploadSignedOfficialDoc(req, res) {
    try {
      const { id } = req.params;
      const { doc_type } = req.body;
      if (!req.file) {
        return errorResponse(res, 'File PDF wajib diunggah!', 400);
      }
      if (req.file.mimetype !== 'application/pdf' && !req.file.originalname.toLowerCase().endsWith('.pdf')) {
        return errorResponse(res, 'Hanya file PDF yang diperbolehkan!', 400);
      }
      if (req.file.size > 10 * 1024 * 1024) {
        return errorResponse(res, 'Ukuran file maksimal 10 MB!', 400);
      }
      const upperType = String(doc_type || '').toUpperCase();
      if (!['BAST', 'BAP', 'BAPP'].includes(upperType)) {
        return errorResponse(res, 'Tipe dokumen harus BAST, BAP, atau BAPP!', 400);
      }

      const colMap = {
        BAST: 'bast_signed_file',
        BAP: 'bap_signed_file',
        BAPP: 'bapp_signed_file',
      };
      const filePath = `/uploads/${req.file.filename}`;
      const db = require('../config/db');
      await db.query(
        `UPDATE payment_documents
         SET ${colMap[upperType]} = $1,
             official_docs_verification = jsonb_set(
               COALESCE(official_docs_verification, '{}'::jsonb),
               ARRAY[$3],
               '{"status": "pending", "note": ""}'::jsonb,
               true
             ),
             updated_at = NOW()
         WHERE id = $2`,
        [filePath, parseInt(id, 10), upperType]
      );

      const docRes = await db.query('SELECT nomor_surat, status FROM payment_documents WHERE id = $1', [parseInt(id, 10)]);
      const docInfo = docRes.rows[0] || {};
      const auditService = require('../services/audit.service');
      await auditService.log({
        document_id: parseInt(id, 10),
        nomor_surat: docInfo.nomor_surat || `DOC-${id}`,
        user_name: req.body?.user_name || 'PPK',
        user_role: req.body?.user_role || 'ppk',
        action: 'UPLOAD_OFFICIAL_DOC',
        description: `Mengunggah berkas resmi ${upperType} bertanda tangan basah untuk dokumen ${docInfo.nomor_surat || id}`,
        previous_status: docInfo.status || 'draft',
        new_status: docInfo.status || 'draft',
      });

      return successResponse(res, `File ${upperType} bertanda tangan basah berhasil diunggah.`, {
        doc_type: upperType,
        file_path: filePath,
      });
    } catch (err) {
      return errorResponse(res, err.message || 'Gagal mengunggah file bertanda tangan basah.', 500);
    }
  }
}

module.exports = new DocumentController();
