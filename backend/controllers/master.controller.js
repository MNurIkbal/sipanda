const masterService = require('../services/master.service');
const { successResponse, errorResponse } = require('../utils/response.util');

class MasterController {
  // ===================== UNITS =====================
  async getUnits(req, res) {
    try {
      const { search } = req.query;
      const units = await masterService.getAllUnits({ search });
      return successResponse(res, 'Data unit berhasil diambil.', units);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  async createUnit(req, res) {
    try {
      const { nama, keterangan, is_active } = req.body;
      const newUnit = await masterService.createUnit({ nama, keterangan, is_active });
      return successResponse(res, 'Unit berhasil ditambahkan.', newUnit, 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async updateUnit(req, res) {
    try {
      const { id } = req.params;
      const { nama, keterangan, is_active } = req.body;
      const updatedUnit = await masterService.updateUnit(parseInt(id, 10), { nama, keterangan, is_active });
      return successResponse(res, 'Unit berhasil diperbarui.', updatedUnit);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteUnit(req, res) {
    try {
      const { id } = req.params;
      await masterService.deleteUnit(parseInt(id, 10));
      return successResponse(res, 'Unit berhasil dihapus.');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  // ===================== JENIS DOKUMEN =====================
  async getJenisDokumen(req, res) {
    try {
      const { search, limit, offset } = req.query;
      const docs = await masterService.getAllJenisDokumen({ search, limit, offset });
      return successResponse(res, 'Data jenis dokumen berhasil diambil.', docs);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  async createJenisDokumen(req, res) {
    try {
      const { nama, keterangan, is_active } = req.body;
      const newDoc = await masterService.createJenisDokumen({ nama, keterangan, is_active });
      return successResponse(res, 'Jenis dokumen berhasil ditambahkan.', newDoc, 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async updateJenisDokumen(req, res) {
    try {
      const { id } = req.params;
      const { nama, keterangan, is_active } = req.body;
      const updatedDoc = await masterService.updateJenisDokumen(parseInt(id, 10), { nama, keterangan, is_active });
      return successResponse(res, 'Jenis dokumen berhasil diperbarui.', updatedDoc);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteJenisDokumen(req, res) {
    try {
      const { id } = req.params;
      await masterService.deleteJenisDokumen(parseInt(id, 10));
      return successResponse(res, 'Jenis dokumen berhasil dihapus.');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  // ===================== JENIS PEMBAYARAN =====================
  async getJenisPembayaran(req, res) {
    try {
      const { search, limit, offset } = req.query;
      const docs = await masterService.getAllJenisPembayaran({ search, limit, offset });
      return successResponse(res, 'Data jenis pembayaran berhasil diambil.', docs);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  async createJenisPembayaran(req, res) {
    try {
      const { nama, kategori, keterangan, is_active } = req.body;
      const newPayment = await masterService.createJenisPembayaran({ nama, kategori, keterangan, is_active });
      return successResponse(res, 'Jenis pembayaran berhasil ditambahkan.', newPayment, 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async updateJenisPembayaran(req, res) {
    try {
      const { id } = req.params;
      const { nama, kategori, keterangan, is_active } = req.body;
      const updated = await masterService.updateJenisPembayaran(parseInt(id, 10), { nama, kategori, keterangan, is_active });
      return successResponse(res, 'Jenis pembayaran berhasil diperbarui.', updated);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteJenisPembayaran(req, res) {
    try {
      const { id } = req.params;
      await masterService.deleteJenisPembayaran(parseInt(id, 10));
      return successResponse(res, 'Jenis pembayaran berhasil dihapus.');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  // ===================== JENIS TAGIHAN =====================
  async getJenisTagihan(req, res) {
    try {
      const { search, kategori, status } = req.query;
      const data = await masterService.getAllJenisTagihan({ search, kategori, status });
      return successResponse(res, 'Data jenis tagihan berhasil diambil.', data);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  async createJenisTagihan(req, res) {
    try {
      const { nama, kategori, keterangan, status, is_active } = req.body;
      const newTagihan = await masterService.createJenisTagihan({ nama, kategori, keterangan, status, is_active });
      return successResponse(res, 'Jenis tagihan berhasil ditambahkan.', newTagihan, 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async updateJenisTagihan(req, res) {
    try {
      const { id } = req.params;
      const { nama, kategori, keterangan, status, is_active } = req.body;
      const updatedTagihan = await masterService.updateJenisTagihan(parseInt(id, 10), { nama, kategori, keterangan, status, is_active });
      return successResponse(res, 'Jenis tagihan berhasil diperbarui.', updatedTagihan);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteJenisTagihan(req, res) {
    try {
      const { id } = req.params;
      await masterService.deleteJenisTagihan(parseInt(id, 10));
      return successResponse(res, 'Jenis tagihan berhasil dihapus.');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  // ===================== KATEGORI =====================
  async getKategori(req, res) {
    try {
      const { search, status, limit, offset } = req.query;
      const data = await masterService.getAllKategori({ search, status, limit, offset });
      return successResponse(res, 'Data master kategori berhasil diambil.', data);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  async createKategori(req, res) {
    try {
      const { nama, jenis_dokumen, status, is_active } = req.body;
      const newKategori = await masterService.createKategori({ nama, jenis_dokumen, status, is_active });
      return successResponse(res, 'Kategori berhasil ditambahkan.', newKategori, 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async updateKategori(req, res) {
    try {
      const { id } = req.params;
      const { nama, jenis_dokumen, status, is_active } = req.body;
      const updatedKategori = await masterService.updateKategori(parseInt(id, 10), { nama, jenis_dokumen, status, is_active });
      return successResponse(res, 'Kategori berhasil diperbarui.', updatedKategori);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteKategori(req, res) {
    try {
      const { id } = req.params;
      await masterService.deleteKategori(parseInt(id, 10));
      return successResponse(res, 'Kategori berhasil dihapus.');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  // ===================== MASTER DOKUMEN =====================
  async getDokumen(req, res) {
    try {
      const { search, limit, offset } = req.query;
      const docs = await masterService.getAllDokumen({ search, limit, offset });
      return successResponse(res, 'Data dokumen berhasil diambil.', docs);
    } catch (err) {
      return errorResponse(res, err.message, 500);
    }
  }

  async createDokumen(req, res) {
    try {
      const { nama, is_active } = req.body;
      const created = await masterService.createDokumen({ nama, is_active });
      return successResponse(res, 'Dokumen berhasil ditambahkan.', created, 201);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async updateDokumen(req, res) {
    try {
      const { id } = req.params;
      const { nama, is_active } = req.body;
      const updated = await masterService.updateDokumen(parseInt(id, 10), { nama, is_active });
      return successResponse(res, 'Dokumen berhasil diperbarui.', updated);
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }

  async deleteDokumen(req, res) {
    try {
      const { id } = req.params;
      await masterService.deleteDokumen(parseInt(id, 10));
      return successResponse(res, 'Dokumen berhasil dihapus.');
    } catch (err) {
      return errorResponse(res, err.message, 400);
    }
  }
}

module.exports = new MasterController();
