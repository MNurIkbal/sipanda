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
      const { action, pesan, verifier_name, verifier_role, verifier_id, passphrase } = req.body;
      const doc = await documentService.verifyDocument(req.params.id, {
        action,
        pesan,
        verifier_name,
        verifier_role,
        verifier_id,
        passphrase,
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
}

module.exports = new DocumentController();
