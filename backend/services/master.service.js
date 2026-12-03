const masterRepository = require('../repositories/master.repository');
const db = require('../config/db');

class MasterService {
  // ===================== UNITS =====================
  async getAllUnits(query) {
    return await masterRepository.findAllUnits(query);
  }

  async createUnit(data) {
    if (!data.nama || !data.nama.trim()) {
      throw new Error('Nama unit wajib diisi!');
    }
    const cleanName = data.nama.trim();

    // Validasi duplikasi nama unit (case-insensitive)
    const existing = await masterRepository.findUnitByName(cleanName);
    if (existing) {
      throw new Error(`Unit dengan nama "${cleanName}" sudah ada! Nama unit tidak boleh sama.`);
    }

    return await masterRepository.createUnit({
      nama: cleanName,
      keterangan: data.keterangan,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });
  }

  async updateUnit(id, data) {
    const existingUnit = await masterRepository.findUnitById(id);
    if (!existingUnit) {
      throw new Error('Unit tidak ditemukan!');
    }

    if (data.nama !== undefined && !data.nama.trim()) {
      throw new Error('Nama unit wajib diisi!');
    }
    const cleanName = data.nama ? data.nama.trim() : existingUnit.nama;

    // Validasi duplikasi dengan record lain
    const duplicate = await masterRepository.findUnitByName(cleanName, id);
    if (duplicate) {
      throw new Error(`Unit dengan nama "${cleanName}" sudah digunakan! Nama unit tidak boleh sama.`);
    }

    return await masterRepository.updateUnit(id, {
      nama: data.nama !== undefined ? cleanName : undefined,
      keterangan: data.keterangan,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : undefined,
    });
  }

  async deleteUnit(id) {
    const existing = await masterRepository.findUnitById(id);
    if (!existing) {
      throw new Error('Unit tidak ditemukan!');
    }

    // CEK RELASI: Apakah unit kerja ini digunakan di payment_documents atau users?
    const checkDoc = await db.query(
      'SELECT COUNT(*) as count FROM payment_documents WHERE LOWER(TRIM(unit_kerja)) = LOWER(TRIM($1))',
      [existing.nama]
    );
    if (parseInt(checkDoc.rows[0].count, 10) > 0) {
      throw new Error(
        `Unit "${existing.nama}" tidak dapat dihapus karena sudah berelasi dengan ${checkDoc.rows[0].count} dokumen pembayaran!`
      );
    }

    const checkUser = await db.query(
      'SELECT COUNT(*) as count FROM users WHERE LOWER(TRIM(unit_kerja)) = LOWER(TRIM($1))',
      [existing.nama]
    );
    if (parseInt(checkUser.rows[0].count, 10) > 0) {
      throw new Error(
        `Unit "${existing.nama}" tidak dapat dihapus karena sudah digunakan oleh ${checkUser.rows[0].count} pengguna (user)!`
      );
    }

    return await masterRepository.deleteUnit(id);
  }

  // ===================== JENIS DOKUMEN =====================
  async getAllJenisDokumen(query) {
    return await masterRepository.findAllJenisDokumen(query);
  }

  async createJenisDokumen(data) {
    if (!data.nama || !data.nama.trim()) {
      throw new Error('Nama jenis dokumen wajib diisi!');
    }
    const cleanName = data.nama.trim();

    // Validasi duplikasi nama jenis dokumen (case-insensitive)
    const existing = await masterRepository.findJenisDokumenByName(cleanName);
    if (existing) {
      throw new Error(`Jenis dokumen dengan nama "${cleanName}" sudah ada! Nama jenis dokumen tidak boleh sama.`);
    }

    return await masterRepository.createJenisDokumen({
      nama: cleanName,
      keterangan: data.keterangan,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });
  }

  async updateJenisDokumen(id, data) {
    const existing = await masterRepository.findJenisDokumenById(id);
    if (!existing) {
      throw new Error('Jenis dokumen tidak ditemukan!');
    }

    if (data.nama !== undefined && !data.nama.trim()) {
      throw new Error('Nama jenis dokumen wajib diisi!');
    }
    const cleanName = data.nama ? data.nama.trim() : existing.nama;

    // Validasi duplikasi dengan record lain
    const duplicate = await masterRepository.findJenisDokumenByName(cleanName, id);
    if (duplicate) {
      throw new Error(`Jenis dokumen dengan nama "${cleanName}" sudah digunakan! Nama jenis dokumen tidak boleh sama.`);
    }

    return await masterRepository.updateJenisDokumen(id, {
      nama: data.nama !== undefined ? cleanName : undefined,
      keterangan: data.keterangan,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : undefined,
    });
  }

  async deleteJenisDokumen(id) {
    const existing = await masterRepository.findJenisDokumenById(id);
    if (!existing) {
      throw new Error('Jenis dokumen tidak ditemukan!');
    }

    // CEK RELASI 1: Digunakan di tabel document_attachments
    const checkAtt = await db.query(
      'SELECT COUNT(*) as count FROM document_attachments WHERE LOWER(TRIM(document_type)) = LOWER(TRIM($1))',
      [existing.nama]
    );
    if (parseInt(checkAtt.rows[0].count, 10) > 0) {
      throw new Error(
        `Jenis dokumen "${existing.nama}" tidak dapat dihapus karena sudah berelasi dengan ${checkAtt.rows[0].count} berkas lampiran dokumen pendukung!`
      );
    }

    // CEK RELASI 2: Digunakan di master_kategori (kolom jenis_dokumen)
    const checkKat = await db.query(
      'SELECT nama FROM master_kategori WHERE jenis_dokumen ILIKE $1',
      [`%${existing.nama.trim()}%`]
    );
    if (checkKat.rows.length > 0) {
      const katNames = checkKat.rows.map((r) => r.nama).join(', ');
      throw new Error(
        `Jenis dokumen "${existing.nama}" tidak dapat dihapus karena masih digunakan dalam master kategori: ${katNames}!`
      );
    }

    // CEK RELASI 3: Digunakan di payment_documents (kolom jenis_dokumen)
    const checkDoc = await db.query(
      'SELECT COUNT(*) as count FROM payment_documents WHERE LOWER(TRIM(jenis_dokumen)) = LOWER(TRIM($1))',
      [existing.nama]
    );
    if (parseInt(checkDoc.rows[0].count, 10) > 0) {
      throw new Error(
        `Jenis dokumen "${existing.nama}" tidak dapat dihapus karena sudah berelasi dengan ${checkDoc.rows[0].count} dokumen pembayaran!`
      );
    }

    return await masterRepository.deleteJenisDokumen(id);
  }

  // ===================== JENIS PEMBAYARAN =====================
  async getAllJenisPembayaran(query) {
    return await masterRepository.findAllJenisPembayaran(query);
  }

  async createJenisPembayaran(data) {
    if (!data.nama || !data.nama.trim()) {
      throw new Error('Nama jenis pembayaran wajib diisi!');
    }
    const cleanName = data.nama.trim();

    const existing = await masterRepository.findJenisPembayaranByName(cleanName);
    if (existing) {
      throw new Error(`Jenis pembayaran dengan nama "${cleanName}" sudah ada! Nama jenis pembayaran tidak boleh sama.`);
    }

    return await masterRepository.createJenisPembayaran({
      nama: cleanName,
      kategori: data.kategori,
      keterangan: data.keterangan,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });
  }

  async updateJenisPembayaran(id, data) {
    const existing = await masterRepository.findJenisPembayaranById(id);
    if (!existing) {
      throw new Error('Jenis pembayaran tidak ditemukan!');
    }

    if (data.nama !== undefined && !data.nama.trim()) {
      throw new Error('Nama jenis pembayaran wajib diisi!');
    }
    const cleanName = data.nama ? data.nama.trim() : existing.nama;

    const duplicate = await masterRepository.findJenisPembayaranByName(cleanName, id);
    if (duplicate) {
      throw new Error(`Jenis pembayaran dengan nama "${cleanName}" sudah digunakan! Nama jenis pembayaran tidak boleh sama.`);
    }

    return await masterRepository.updateJenisPembayaran(id, {
      nama: data.nama !== undefined ? cleanName : undefined,
      kategori: data.kategori,
      keterangan: data.keterangan,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : undefined,
    });
  }

  async deleteJenisPembayaran(id) {
    const existing = await masterRepository.findJenisPembayaranById(id);
    if (!existing) {
      throw new Error('Jenis pembayaran tidak ditemukan!');
    }

    // CEK RELASI: Digunakan di payment_documents (kolom jenis_dokumen atau kategori pembayaran)
    const checkDoc = await db.query(
      'SELECT COUNT(*) as count FROM payment_documents WHERE LOWER(TRIM(jenis_dokumen)) = LOWER(TRIM($1)) OR LOWER(TRIM(kategori)) = LOWER(TRIM($1))',
      [existing.nama]
    );
    if (parseInt(checkDoc.rows[0].count, 10) > 0) {
      throw new Error(
        `Jenis pembayaran "${existing.nama}" tidak dapat dihapus karena sudah berelasi dengan ${checkDoc.rows[0].count} dokumen pembayaran!`
      );
    }

    return await masterRepository.deleteJenisPembayaran(id);
  }

  // ===================== JENIS TAGIHAN =====================
  async getAllJenisTagihan(query) {
    return await masterRepository.findAllJenisTagihan(query);
  }

  async createJenisTagihan(data) {
    if (!data.nama || !data.nama.trim()) {
      throw new Error('Nama jenis tagihan wajib diisi!');
    }
    const cleanName = data.nama.trim();

    if (!data.kategori || !data.kategori.trim()) {
      throw new Error('Kategori jenis tagihan wajib dipilih!');
    }
    const cleanKategori = data.kategori.trim();

    // Validasi duplikasi nama jenis tagihan (case-insensitive)
    const existing = await masterRepository.findJenisTagihanByName(cleanName);
    if (existing) {
      throw new Error(`Jenis tagihan dengan nama "${cleanName}" sudah ada! Nama jenis tagihan tidak boleh sama.`);
    }

    return await masterRepository.createJenisTagihan({
      nama: cleanName,
      kategori: cleanKategori,
      keterangan: data.keterangan,
      status: data.status,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });
  }

  async updateJenisTagihan(id, data) {
    const existing = await masterRepository.findJenisTagihanById(id);
    if (!existing) {
      throw new Error('Jenis tagihan tidak ditemukan!');
    }

    let cleanName = existing.nama;
    if (data.nama !== undefined) {
      if (!data.nama.trim()) {
        throw new Error('Nama jenis tagihan wajib diisi!');
      }
      cleanName = data.nama.trim();

      // Validasi duplikasi dengan record lain
      const duplicate = await masterRepository.findJenisTagihanByName(cleanName, id);
      if (duplicate) {
        throw new Error(`Jenis tagihan dengan nama "${cleanName}" sudah digunakan! Nama jenis tagihan tidak boleh sama.`);
      }
    }

    let cleanKategori = existing.kategori;
    if (data.kategori !== undefined) {
      if (!data.kategori.trim()) {
        throw new Error('Kategori jenis tagihan wajib dipilih!');
      }
      cleanKategori = data.kategori.trim();
    }

    return await masterRepository.updateJenisTagihan(id, {
      nama: data.nama !== undefined ? cleanName : undefined,
      kategori: data.kategori !== undefined ? cleanKategori : undefined,
      keterangan: data.keterangan,
      status: data.status,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : undefined,
    });
  }

  async deleteJenisTagihan(id) {
    const existing = await masterRepository.findJenisTagihanById(id);
    if (!existing) {
      throw new Error('Jenis tagihan tidak ditemukan!');
    }

    // CEK RELASI: Apakah jenis tagihan ini digunakan pada payment_documents (nama_kegiatan / perihal / keterangan)?
    const checkDoc = await db.query(
      `SELECT COUNT(*) as count FROM payment_documents 
       WHERE LOWER(TRIM(nama_kegiatan)) = LOWER(TRIM($1)) 
          OR LOWER(TRIM(COALESCE(perihal, ''))) = LOWER(TRIM($1))
          OR nama_kegiatan ILIKE $2`,
      [existing.nama, `%${existing.nama.trim()}%`]
    );
    if (parseInt(checkDoc.rows[0].count, 10) > 0) {
      throw new Error(
        `Jenis tagihan "${existing.nama}" tidak dapat dihapus karena sudah berelasi dengan ${checkDoc.rows[0].count} dokumen pembayaran!`
      );
    }

    return await masterRepository.deleteJenisTagihan(id);
  }

  // ===================== MASTER KATEGORI =====================
  async getAllKategori(query) {
    return await masterRepository.findAllKategori(query);
  }

  async createKategori(data) {
    if (!data.nama || !data.nama.trim()) {
      throw new Error('Nama kategori wajib diisi!');
    }
    const cleanName = data.nama.trim();

    // Validasi duplikasi nama kategori (case-insensitive)
    const existing = await masterRepository.findKategoriByName(cleanName);
    if (existing) {
      throw new Error(`Kategori dengan nama "${cleanName}" sudah ada! Nama kategori tidak boleh sama.`);
    }

    return await masterRepository.createKategori({
      nama: cleanName,
      jenis_dokumen: data.jenis_dokumen,
      status: data.status,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
    });
  }

  async updateKategori(id, data) {
    const existing = await masterRepository.findKategoriById(id);
    if (!existing) {
      throw new Error('Kategori tidak ditemukan!');
    }

    let cleanName = existing.nama;
    if (data.nama !== undefined) {
      if (!data.nama.trim()) {
        throw new Error('Nama kategori wajib diisi!');
      }
      cleanName = data.nama.trim();

      // Validasi duplikasi nama kategori dengan record lain
      const duplicate = await masterRepository.findKategoriByName(cleanName, id);
      if (duplicate) {
        throw new Error(`Kategori dengan nama "${cleanName}" sudah digunakan! Nama kategori tidak boleh sama.`);
      }
    }

    return await masterRepository.updateKategori(id, {
      nama: data.nama !== undefined ? cleanName : undefined,
      jenis_dokumen: data.jenis_dokumen !== undefined ? data.jenis_dokumen : undefined,
      status: data.status,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : undefined,
    });
  }

  async deleteKategori(id) {
    const existing = await masterRepository.findKategoriById(id);
    if (!existing) {
      throw new Error('Kategori tidak ditemukan!');
    }

    // CEK RELASI 1: Digunakan di tabel master_jenis_tagihan (kolom kategori)
    const checkTagihan = await db.query(
      'SELECT COUNT(*) as count FROM master_jenis_tagihan WHERE kategori ILIKE $1',
      [`%${existing.nama.trim()}%`]
    );
    if (parseInt(checkTagihan.rows[0].count, 10) > 0) {
      throw new Error(
        `Kategori "${existing.nama}" tidak dapat dihapus karena masih digunakan oleh ${checkTagihan.rows[0].count} jenis tagihan!`
      );
    }

    // CEK RELASI 2: Digunakan di tabel payment_documents (kolom kategori atau kategori_pengadaan)
    const checkDoc = await db.query(
      'SELECT COUNT(*) as count FROM payment_documents WHERE LOWER(TRIM(kategori)) = LOWER(TRIM($1)) OR kategori ILIKE $2',
      [existing.nama, `%${existing.nama.trim()}%`]
    );
    if (parseInt(checkDoc.rows[0].count, 10) > 0) {
      throw new Error(
        `Kategori "${existing.nama}" tidak dapat dihapus karena sudah berelasi dengan ${checkDoc.rows[0].count} dokumen pembayaran!`
      );
    }

    return await masterRepository.deleteKategori(id);
  }
  // ===================== MASTER DOKUMEN =====================
  async getAllDokumen(query) {
    return await masterRepository.findAllDokumen(query);
  }

  async createDokumen(data) {
    if (!data.nama || !data.nama.trim()) {
      throw new Error('Nama dokumen wajib diisi!');
    }
    const cleanName = data.nama.trim();
    const existing = await masterRepository.findDokumenByName(cleanName);
    if (existing) {
      throw new Error(`Dokumen "${cleanName}" sudah ada!`);
    }
    return await masterRepository.createDokumen({ nama: cleanName, is_active: data.is_active !== false });
  }

  async updateDokumen(id, data) {
    const existing = await masterRepository.findDokumenById(id);
    if (!existing) throw new Error('Dokumen tidak ditemukan!');
    if (data.nama !== undefined && !data.nama.trim()) {
      throw new Error('Nama dokumen wajib diisi!');
    }
    const cleanName = data.nama ? data.nama.trim() : existing.nama;
    const duplicate = await masterRepository.findDokumenByName(cleanName, id);
    if (duplicate) throw new Error(`Dokumen "${cleanName}" sudah digunakan!`);
    return await masterRepository.updateDokumen(id, {
      nama: data.nama !== undefined ? cleanName : undefined,
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : undefined,
    });
  }

  async deleteDokumen(id) {
    const existing = await masterRepository.findDokumenById(id);
    if (!existing) throw new Error('Dokumen tidak ditemukan!');
    return await masterRepository.deleteDokumen(id);
  }
}

module.exports = new MasterService();
