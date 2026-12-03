const db = require('../config/db');

class MasterRepository {
  // ===================== MASTER UNITS =====================
  async findAllUnits({ search } = {}) {
    let query = 'SELECT * FROM master_units WHERE 1=1';
    const params = [];

    if (search) {
      params.push(`%${search.toLowerCase().trim()}%`);
      query += ` AND LOWER(nama) LIKE $${params.length}`;
    }

    query += ' ORDER BY id ASC';
    const res = await db.query(query, params);
    return res.rows;
  }

  async findUnitById(id) {
    const res = await db.query('SELECT * FROM master_units WHERE id = $1', [id]);
    return res.rows[0] || null;
  }

  async findUnitByName(name, excludeId = null) {
    if (!name) return null;
    let query = 'SELECT * FROM master_units WHERE LOWER(nama) = $1';
    const params = [name.toLowerCase().trim()];

    if (excludeId) {
      params.push(excludeId);
      query += ` AND id != $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows[0] || null;
  }

  async createUnit({ nama, keterangan, is_active = true }) {
    const res = await db.query(
      `INSERT INTO master_units (nama, keterangan, is_active, updated_at) 
       VALUES ($1, $2, $3, NOW()) 
       RETURNING *`,
      [nama.trim(), keterangan ? keterangan.trim() : null, is_active !== false]
    );
    return res.rows[0];
  }

  async updateUnit(id, { nama, keterangan, is_active }) {
    let query = 'UPDATE master_units SET updated_at = NOW()';
    const params = [];

    if (nama !== undefined) {
      params.push(nama.trim());
      query += `, nama = $${params.length}`;
    }
    if (keterangan !== undefined) {
      params.push(keterangan ? keterangan.trim() : null);
      query += `, keterangan = $${params.length}`;
    }
    if (is_active !== undefined) {
      params.push(Boolean(is_active));
      query += `, is_active = $${params.length}`;
    }

    params.push(id);
    query += ` WHERE id = $${params.length} RETURNING *`;

    const res = await db.query(query, params);
    return res.rows[0];
  }

  async deleteUnit(id) {
    const res = await db.query('DELETE FROM master_units WHERE id = $1 RETURNING *', [id]);
    return res.rows[0] || null;
  }

  // ===================== MASTER JENIS DOKUMEN =====================
  async findAllJenisDokumen({ search, limit, offset } = {}) {
    let query = 'SELECT * FROM master_jenis_dokumen WHERE 1=1';
    const params = [];

    if (search) {
      params.push(`%${search.toLowerCase().trim()}%`);
      query += ` AND LOWER(nama) LIKE $${params.length}`;
    }

    query += ' ORDER BY id ASC';

    if (limit) {
      params.push(parseInt(limit, 10));
      query += ` LIMIT $${params.length}`;
    }

    if (offset) {
      params.push(parseInt(offset, 10));
      query += ` OFFSET $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows;
  }

  async findJenisDokumenById(id) {
    const res = await db.query('SELECT * FROM master_jenis_dokumen WHERE id = $1', [id]);
    return res.rows[0] || null;
  }

  async findJenisDokumenByName(name, excludeId = null) {
    if (!name) return null;
    let query = 'SELECT * FROM master_jenis_dokumen WHERE LOWER(nama) = $1';
    const params = [name.toLowerCase().trim()];

    if (excludeId) {
      params.push(excludeId);
      query += ` AND id != $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows[0] || null;
  }

  async createJenisDokumen({ nama, keterangan, is_active = true }) {
    const res = await db.query(
      `INSERT INTO master_jenis_dokumen (nama, keterangan, is_active, updated_at) 
       VALUES ($1, $2, $3, NOW()) 
       RETURNING *`,
      [nama.trim(), keterangan ? keterangan.trim() : null, is_active !== false]
    );
    return res.rows[0];
  }

  async updateJenisDokumen(id, { nama, keterangan, is_active }) {
    let query = 'UPDATE master_jenis_dokumen SET updated_at = NOW()';
    const params = [];

    if (nama !== undefined) {
      params.push(nama.trim());
      query += `, nama = $${params.length}`;
    }
    if (keterangan !== undefined) {
      params.push(keterangan ? keterangan.trim() : null);
      query += `, keterangan = $${params.length}`;
    }
    if (is_active !== undefined) {
      params.push(Boolean(is_active));
      query += `, is_active = $${params.length}`;
    }

    params.push(id);
    query += ` WHERE id = $${params.length} RETURNING *`;

    const res = await db.query(query, params);
    return res.rows[0];
  }

  async deleteJenisDokumen(id) {
    const res = await db.query('DELETE FROM master_jenis_dokumen WHERE id = $1 RETURNING *', [id]);
    return res.rows[0] || null;
  }

  // ===================== MASTER JENIS PEMBAYARAN =====================
  async findAllJenisPembayaran({ search, limit, offset } = {}) {
    let query = 'SELECT * FROM master_jenis_pembayaran WHERE 1=1';
    const params = [];

    if (search) {
      params.push(`%${search.toLowerCase().trim()}%`);
      query += ` AND LOWER(nama) LIKE $${params.length}`;
    }

    query += ' ORDER BY id ASC';

    if (limit) {
      params.push(parseInt(limit, 10));
      query += ` LIMIT $${params.length}`;
    }

    if (offset) {
      params.push(parseInt(offset, 10));
      query += ` OFFSET $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows;
  }

  async findJenisPembayaranById(id) {
    const res = await db.query('SELECT * FROM master_jenis_pembayaran WHERE id = $1', [id]);
    return res.rows[0] || null;
  }

  async findJenisPembayaranByName(name, excludeId = null) {
    if (!name) return null;
    let query = 'SELECT * FROM master_jenis_pembayaran WHERE LOWER(nama) = $1';
    const params = [name.toLowerCase().trim()];

    if (excludeId) {
      params.push(excludeId);
      query += ` AND id != $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows[0] || null;
  }

  async createJenisPembayaran({ nama, kategori, keterangan, is_active = true }) {
    const res = await db.query(
      `INSERT INTO master_jenis_pembayaran (nama, kategori, keterangan, is_active, updated_at) 
       VALUES ($1, $2, $3, $4, NOW()) 
       RETURNING *`,
      [nama.trim(), kategori ? kategori.trim() : null, keterangan ? keterangan.trim() : null, is_active !== false]
    );
    return res.rows[0];
  }

  async updateJenisPembayaran(id, { nama, kategori, keterangan, is_active }) {
    let query = 'UPDATE master_jenis_pembayaran SET updated_at = NOW()';
    const params = [];

    if (nama !== undefined) {
      params.push(nama.trim());
      query += `, nama = $${params.length}`;
    }
    if (kategori !== undefined) {
      params.push(kategori ? kategori.trim() : null);
      query += `, kategori = $${params.length}`;
    }
    if (keterangan !== undefined) {
      params.push(keterangan ? keterangan.trim() : null);
      query += `, keterangan = $${params.length}`;
    }
    if (is_active !== undefined) {
      params.push(Boolean(is_active));
      query += `, is_active = $${params.length}`;
    }

    params.push(id);
    query += ` WHERE id = $${params.length} RETURNING *`;

    const res = await db.query(query, params);
    return res.rows[0];
  }

  async deleteJenisPembayaran(id) {
    const res = await db.query('DELETE FROM master_jenis_pembayaran WHERE id = $1 RETURNING *', [id]);
    return res.rows[0] || null;
  }

  // ===================== MASTER JENIS TAGIHAN =====================
  async findAllJenisTagihan({ search, kategori, status } = {}) {
    let query = 'SELECT * FROM master_jenis_tagihan WHERE 1=1';
    const params = [];

    if (search) {
      params.push(`%${search.toLowerCase().trim()}%`);
      query += ` AND (LOWER(nama) LIKE $${params.length} OR LOWER(COALESCE(keterangan, '')) LIKE $${params.length})`;
    }

    if (kategori && kategori !== 'ALL') {
      params.push(kategori.trim());
      query += ` AND kategori = $${params.length}`;
    }

    if (status && status !== 'ALL') {
      if (typeof status === 'boolean') {
        params.push(status);
        query += ` AND is_active = $${params.length}`;
      } else {
        params.push(status.trim().toLowerCase());
        query += ` AND LOWER(status) = $${params.length}`;
      }
    }

    query += ' ORDER BY id ASC';
    const res = await db.query(query, params);
    return res.rows;
  }

  async findJenisTagihanById(id) {
    const res = await db.query('SELECT * FROM master_jenis_tagihan WHERE id = $1', [id]);
    return res.rows[0] || null;
  }

  async findJenisTagihanByName(name, excludeId = null) {
    if (!name) return null;
    let query = 'SELECT * FROM master_jenis_tagihan WHERE LOWER(nama) = $1';
    const params = [name.toLowerCase().trim()];

    if (excludeId) {
      params.push(excludeId);
      query += ` AND id != $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows[0] || null;
  }

  async createJenisTagihan({ nama, kategori, keterangan, status = 'aktif', is_active = true }) {
    const active = is_active !== false && status !== 'tidak_aktif';
    const finalStatus = status || (active ? 'aktif' : 'tidak_aktif');

    const res = await db.query(
      `INSERT INTO master_jenis_tagihan (nama, kategori, keterangan, status, is_active, updated_at) 
       VALUES ($1, $2, $3, $4, $5, NOW()) 
       RETURNING *`,
      [nama.trim(), kategori.trim(), keterangan ? keterangan.trim() : null, finalStatus, active]
    );
    return res.rows[0];
  }

  async updateJenisTagihan(id, { nama, kategori, keterangan, status, is_active }) {
    let query = 'UPDATE master_jenis_tagihan SET updated_at = NOW()';
    const params = [];

    if (nama !== undefined) {
      params.push(nama.trim());
      query += `, nama = $${params.length}`;
    }
    if (kategori !== undefined) {
      params.push(kategori.trim());
      query += `, kategori = $${params.length}`;
    }
    if (keterangan !== undefined) {
      params.push(keterangan ? keterangan.trim() : null);
      query += `, keterangan = $${params.length}`;
    }
    if (status !== undefined || is_active !== undefined) {
      let finalActive;
      let finalStatus;

      if (is_active !== undefined) {
        finalActive = Boolean(is_active);
        finalStatus = status || (finalActive ? 'aktif' : 'tidak_aktif');
      } else {
        finalStatus = status;
        finalActive = status.toLowerCase() === 'aktif';
      }

      params.push(finalStatus);
      query += `, status = $${params.length}`;

      params.push(finalActive);
      query += `, is_active = $${params.length}`;
    }

    params.push(id);
    query += ` WHERE id = $${params.length} RETURNING *`;

    const res = await db.query(query, params);
    return res.rows[0];
  }

  async deleteJenisTagihan(id) {
    const res = await db.query('DELETE FROM master_jenis_tagihan WHERE id = $1 RETURNING *', [id]);
    return res.rows[0] || null;
  }

  // ===================== MASTER KATEGORI =====================
  async findAllKategori({ search, status, limit, offset } = {}) {
    let query = 'SELECT * FROM master_kategori WHERE 1=1';
    const params = [];

    if (search) {
      params.push(`%${search.toLowerCase().trim()}%`);
      query += ` AND LOWER(nama) LIKE $${params.length}`;
    }

    if (status && status !== 'ALL') {
      if (status.toLowerCase() === 'aktif') {
        query += ' AND is_active = TRUE';
      } else if (status.toLowerCase() === 'tidak_aktif') {
        query += ' AND is_active = FALSE';
      } else {
        params.push(status.trim().toLowerCase());
        query += ` AND LOWER(status) = $${params.length}`;
      }
    }

    query += ' ORDER BY id ASC';

    if (limit) {
      params.push(parseInt(limit, 10));
      query += ` LIMIT $${params.length}`;
    }

    if (offset) {
      params.push(parseInt(offset, 10));
      query += ` OFFSET $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows;
  }

  async findKategoriById(id) {
    const res = await db.query('SELECT * FROM master_kategori WHERE id = $1', [id]);
    return res.rows[0] || null;
  }

  async findKategoriByName(name, excludeId = null) {
    if (!name) return null;
    let query = 'SELECT * FROM master_kategori WHERE LOWER(nama) = $1';
    const params = [name.toLowerCase().trim()];

    if (excludeId) {
      params.push(excludeId);
      query += ` AND id != $${params.length}`;
    }

    const res = await db.query(query, params);
    return res.rows[0] || null;
  }

  async createKategori({ nama, jenis_dokumen, status = 'aktif', is_active = true }) {
    const active = is_active !== false && status !== 'tidak_aktif';
    const finalStatus = status || (active ? 'aktif' : 'tidak_aktif');

    const res = await db.query(
      `INSERT INTO master_kategori (nama, jenis_dokumen, status, is_active, updated_at) 
       VALUES ($1, $2, $3, $4, NOW()) 
       RETURNING *`,
      [nama.trim(), jenis_dokumen ? jenis_dokumen.trim() : null, finalStatus, active]
    );
    return res.rows[0];
  }

  async updateKategori(id, { nama, jenis_dokumen, status, is_active }) {
    let query = 'UPDATE master_kategori SET updated_at = NOW()';
    const params = [];

    if (nama !== undefined) {
      params.push(nama.trim());
      query += `, nama = $${params.length}`;
    }

    if (jenis_dokumen !== undefined) {
      params.push(jenis_dokumen ? jenis_dokumen.trim() : null);
      query += `, jenis_dokumen = $${params.length}`;
    }

    if (status !== undefined || is_active !== undefined) {
      let finalActive;
      let finalStatus;

      if (is_active !== undefined) {
        finalActive = Boolean(is_active);
        finalStatus = status || (finalActive ? 'aktif' : 'tidak_aktif');
      } else {
        finalStatus = status;
        finalActive = status.toLowerCase() === 'aktif';
      }

      params.push(finalStatus);
      query += `, status = $${params.length}`;

      params.push(finalActive);
      query += `, is_active = $${params.length}`;
    }

    params.push(id);
    query += ` WHERE id = $${params.length} RETURNING *`;

    const res = await db.query(query, params);
    return res.rows[0];
  }

  async deleteKategori(id) {
    const res = await db.query('DELETE FROM master_kategori WHERE id = $1 RETURNING *', [id]);
    return res.rows[0] || null;
  }

  // ===================== MASTER DOKUMEN =====================
  async findAllDokumen({ search, limit, offset } = {}) {
    let query = 'SELECT * FROM master_dokumen WHERE 1=1';
    const params = [];
    if (search) {
      params.push(`%${search.toLowerCase().trim()}%`);
      query += ` AND LOWER(nama) LIKE $${params.length}`;
    }
    query += ' ORDER BY id ASC';
    if (limit) {
      params.push(parseInt(limit, 10));
      query += ` LIMIT $${params.length}`;
    }
    if (offset) {
      params.push(parseInt(offset, 10));
      query += ` OFFSET $${params.length}`;
    }
    const res = await db.query(query, params);
    return res.rows;
  }

  async findDokumenById(id) {
    const res = await db.query('SELECT * FROM master_dokumen WHERE id = $1', [id]);
    return res.rows[0] || null;
  }

  async findDokumenByName(name, excludeId = null) {
    if (!name) return null;
    let query = 'SELECT * FROM master_dokumen WHERE LOWER(nama) = $1';
    const params = [name.toLowerCase().trim()];
    if (excludeId) {
      params.push(excludeId);
      query += ` AND id != $${params.length}`;
    }
    const res = await db.query(query, params);
    return res.rows[0] || null;
  }

  async createDokumen({ nama, is_active = true }) {
    const res = await db.query(
      'INSERT INTO master_dokumen (nama, is_active, updated_at) VALUES ($1, $2, NOW()) RETURNING *',
      [nama.trim(), is_active !== false]
    );
    return res.rows[0];
  }

  async updateDokumen(id, { nama, is_active }) {
    let query = 'UPDATE master_dokumen SET updated_at = NOW()';
    const params = [];
    if (nama !== undefined) {
      params.push(nama.trim());
      query += `, nama = $${params.length}`;
    }
    if (is_active !== undefined) {
      params.push(Boolean(is_active));
      query += `, is_active = $${params.length}`;
    }
    params.push(id);
    query += ` WHERE id = $${params.length} RETURNING *`;
    const res = await db.query(query, params);
    return res.rows[0];
  }

  async deleteDokumen(id) {
    const res = await db.query('DELETE FROM master_dokumen WHERE id = $1 RETURNING *', [id]);
    return res.rows[0] || null;
  }
}

module.exports = new MasterRepository();
