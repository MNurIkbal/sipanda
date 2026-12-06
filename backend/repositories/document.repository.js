const PaymentDocument = require('../models/document.model');
const db = require('../config/db');

class DocumentRepository {
  async findAll({ status, search, unit_kerja, jenis_dokumen, start_date, end_date, page, limit, user_role, ppk_id, verifikator_id } = {}) {
    let baseWhere = `WHERE 1=1`;
    const params = [];

    // Filter khusus PPK: setiap PPK hanya bisa melihat dokumen miliknya sendiri (private)
    if (user_role === 'ppk' && ppk_id) {
      params.push(parseInt(ppk_id, 10));
      baseWhere += ` AND d.created_by_id = $${params.length}`;
    }

    // Filter khusus Biro 01: hanya melihat dokumen yang di-assign ke verifikator tersebut
    if (user_role === 'biro_01' && verifikator_id) {
      params.push(parseInt(verifikator_id, 10));
      baseWhere += ` AND d.verifikator_id = $${params.length}`;
    }

    // Filter khusus Biro 01 & Delegate:
    // Biro 01 & Delegate TIDAK BOLEH melihat dokumen yang masih berstatus 'draft'
    // dan dokumen yang ditolak/dikembalikan ('dikembalikan' / 'ditolak')
    if (user_role === 'biro_01' || user_role === 'delegate') {
      baseWhere += ` AND d.status NOT IN ('draft', 'dikembalikan', 'ditolak')`;
    }

    if (status && status !== 'ALL') {
      params.push(status);
      baseWhere += ` AND d.status = $${params.length}`;
    }

    if (unit_kerja && unit_kerja !== 'ALL') {
      params.push(unit_kerja.trim());
      baseWhere += ` AND EXISTS (SELECT 1 FROM users uppk_f WHERE uppk_f.id = COALESCE(d.ppk_id, d.created_by_id) AND uppk_f.unit_kerja = $${params.length})`;
    }

    if (jenis_dokumen && jenis_dokumen !== 'ALL') {
      params.push(jenis_dokumen.trim());
      baseWhere += ` AND (d.jenis_dokumen_id::text = $${params.length} OR EXISTS (SELECT 1 FROM master_jenis_dokumen mjd WHERE mjd.id = d.jenis_dokumen_id AND LOWER(mjd.nama) = LOWER($${params.length})))`;
    }

    // Filter rentang tanggal berdasarkan tanggal_pengajuan atau tanggal_dokumen
    if (start_date && start_date.trim()) {
      params.push(start_date.trim());
      baseWhere += ` AND (COALESCE(d.tanggal_pengajuan, d.tanggal_dokumen, d.created_at::date) >= $${params.length}::date)`;
    }

    if (end_date && end_date.trim()) {
      params.push(end_date.trim());
      baseWhere += ` AND (COALESCE(d.tanggal_pengajuan, d.tanggal_dokumen, d.created_at::date) <= $${params.length}::date)`;
    }

    if (search) {
      params.push(`%${search.toLowerCase()}%`);
      baseWhere += ` AND (
        LOWER(d.nomor_surat) LIKE $${params.length} OR
        LOWER(COALESCE(d.nama_kegiatan, '')) LIKE $${params.length} OR
        LOWER(COALESCE(d.perihal, '')) LIKE $${params.length} OR
        LOWER(COALESCE(d.pihak_eksternal, '')) LIKE $${params.length} OR
        EXISTS (SELECT 1 FROM users uppk_s WHERE uppk_s.id = COALESCE(d.ppk_id, d.created_by_id) AND (LOWER(uppk_s.full_name) LIKE $${params.length} OR LOWER(uppk_s.unit_kerja) LIKE $${params.length})) OR
        LOWER(COALESCE(d.nomor_agenda, '')) LIKE $${params.length}
      )`;
    }

    // Hitung total data sesuai filter
    const countQuery = `SELECT COUNT(DISTINCT d.id) as total FROM payment_documents d ${baseWhere}`;
    const countRes = await db.query(countQuery, params);
    const total = parseInt(countRes.rows[0].total, 10);

    let query = `
      SELECT 
        d.*,
        mk.nama as kategori,
        mjd.nama as jenis_dokumen,
        mjp.nama as jenis_tagihan,
        uv.full_name as verifikator_name,
        uppk.full_name as ppk_name,
        uppk.unit_kerja as unit_kerja,
        u.full_name as verified_by_name,
        u.unit_kerja as verified_by_unit,
        u.role as verified_by_role,
        COALESCE(
          json_agg(
            json_build_object(
              'id', a.id,
              'file_name', a.file_name,
              'file_path', a.file_path,
              'file_size', a.file_size,
              'mime_type', a.mime_type,
              'document_type', COALESCE(md.nama, a.document_type),
              'nomor_dokumen', a.nomor_dokumen,
              'tanggal_dokumen', a.tanggal_dokumen,
              'nilai_pembayaran', a.nilai_pembayaran,
              'uraian', a.uraian,
              'nama_perusahaan', a.nama_perusahaan,
              'params', COALESCE(a.params, a.metadata, '{}'::jsonb),
              'metadata', COALESCE(a.metadata, a.params, '{}'::jsonb),
              'verification_status', COALESCE(a.verification_status, 'pending'),
              'verification_note', COALESCE(a.verification_note, '')
            )
          ) FILTER (WHERE a.id IS NOT NULL),
          '[]'
        ) as attachments
      FROM payment_documents d
      LEFT JOIN users u ON d.verified_by_id = u.id
      LEFT JOIN users uppk ON COALESCE(d.ppk_id, d.created_by_id) = uppk.id
      LEFT JOIN users uv ON d.verifikator_id = uv.id
      LEFT JOIN master_kategori mk ON mk.id = d.kategori_id
      LEFT JOIN master_jenis_dokumen mjd ON mjd.id = d.jenis_dokumen_id
      LEFT JOIN master_jenis_pembayaran mjp ON mjp.id = d.jenis_tagihan_id
      LEFT JOIN document_attachments a ON d.id = a.document_id
      LEFT JOIN master_dokumen md ON md.id::text = TRIM(a.document_type)
      ${baseWhere}
      GROUP BY d.id, u.full_name, u.unit_kerja, u.role, uppk.full_name, uppk.unit_kerja, uv.full_name, mk.nama, mjd.nama, mjp.nama
      ORDER BY d.id DESC
    `;

    if (limit && page) {
      const pageNum = parseInt(page, 10) || 1;
      const limitNum = parseInt(limit, 10) || 10;
      const offset = (pageNum - 1) * limitNum;

      params.push(limitNum);
      query += ` LIMIT $${params.length}`;

      params.push(offset);
      query += ` OFFSET $${params.length}`;
    }

    const res = await db.query(query, params);
    const documents = res.rows.map(row => new PaymentDocument(row));

    // Jika dipanggil dengan pagination param (page/limit), return objek terstruktur
    if (page || limit) {
      return {
        documents,
        total,
        page: parseInt(page, 10) || 1,
        limit: parseInt(limit, 10) || total,
        totalPages: limit ? Math.ceil(total / parseInt(limit, 10)) : 1,
      };
    }

    // Jika dipanggil tanpa page/limit (misal untuk monitoring dashboard), return array untuk backwards compatibility
    return documents;
  }

  async findById(id) {
    const query = `
      SELECT 
        d.*,
        mk.nama as kategori,
        mjd.nama as jenis_dokumen,
        mjp.nama as jenis_tagihan,
        uv.full_name as verifikator_name,
        uppk.full_name as ppk_name,
        uppk.unit_kerja as unit_kerja,
        u.full_name as verified_by_name,
        u.unit_kerja as verified_by_unit,
        u.role as verified_by_role,
        COALESCE(
          json_agg(
            json_build_object(
              'id', a.id,
              'file_name', a.file_name,
              'file_path', a.file_path,
              'file_size', a.file_size,
              'mime_type', a.mime_type,
              'document_type', COALESCE(md.nama, a.document_type),
              'nomor_dokumen', a.nomor_dokumen,
              'tanggal_dokumen', a.tanggal_dokumen,
              'nilai_pembayaran', a.nilai_pembayaran,
              'uraian', a.uraian,
              'nama_perusahaan', a.nama_perusahaan,
              'params', COALESCE(a.params, a.metadata, '{}'::jsonb),
              'metadata', COALESCE(a.metadata, a.params, '{}'::jsonb),
              'verification_status', COALESCE(a.verification_status, 'pending'),
              'verification_note', COALESCE(a.verification_note, '')
            )
          ) FILTER (WHERE a.id IS NOT NULL),
          '[]'
        ) as attachments
      FROM payment_documents d
      LEFT JOIN users u ON d.verified_by_id = u.id
      LEFT JOIN users uppk ON COALESCE(d.ppk_id, d.created_by_id) = uppk.id
      LEFT JOIN users uv ON d.verifikator_id = uv.id
      LEFT JOIN master_kategori mk ON mk.id = d.kategori_id
      LEFT JOIN master_jenis_dokumen mjd ON mjd.id = d.jenis_dokumen_id
      LEFT JOIN master_jenis_pembayaran mjp ON mjp.id = d.jenis_tagihan_id
      LEFT JOIN document_attachments a ON d.id = a.document_id
      LEFT JOIN master_dokumen md ON md.id::text = TRIM(a.document_type)
      WHERE d.id = $1
      GROUP BY d.id, u.full_name, u.unit_kerja, u.role, uppk.full_name, uppk.unit_kerja, uv.full_name, mk.nama, mjd.nama, mjp.nama
    `;

    const res = await db.query(query, [id]);
    if (res.rows.length === 0) return null;
    return new PaymentDocument(res.rows[0]);
  }

  async findByNomorSurat(nomorSurat) {
    const res = await db.query(
      'SELECT * FROM payment_documents WHERE nomor_surat = $1',
      [nomorSurat]
    );
    if (res.rows.length === 0) return null;
    return new PaymentDocument(res.rows[0]);
  }

  async create(docData) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const docQuery = `
        INSERT INTO payment_documents (
          nomor_surat, nomor_agenda, nama_kegiatan,
          ppk_id, nilai_pembayaran, status,
          legend_status, legend_color, created_by_id,
          perihal, tanggal_dokumen, tanggal_diterima,
          pihak_eksternal, keterangan, verifikator_id, sumber_anggaran,
          jenis_dokumen_id, kategori_id, jenis_tagihan_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
        RETURNING *
      `;

      const docValues = [
        docData.nomor_surat,
        docData.nomor_agenda,
        docData.nama_kegiatan || docData.perihal || 'Pengajuan Pembayaran',
        docData.ppk_id || docData.created_by_id || null,
        docData.nilai_pembayaran,
        docData.status || 'menunggu_verifikasi',
        'Menunggu Verifikasi',
        'amber',
        docData.created_by_id || null,
        docData.perihal || '',
        docData.tanggal_dokumen || null,
        docData.tanggal_diterima || new Date(),
        docData.pihak_eksternal || '',
        docData.keterangan || '',
        docData.verifikator_id ? parseInt(docData.verifikator_id, 10) : null,
        docData.sumber_anggaran || '',
        docData.jenis_dokumen_id ? parseInt(docData.jenis_dokumen_id, 10) : null,
        docData.kategori_id ? parseInt(docData.kategori_id, 10) : null,
        docData.jenis_tagihan_id ? parseInt(docData.jenis_tagihan_id, 10) : null,
      ];

      const docRes = await client.query(docQuery, docValues);
      const insertedDoc = docRes.rows[0];

      // Insert Multiple Lampiran Berkas Dokumen Pendukung
      const attachments = [];
      if (docData.attachments && docData.attachments.length > 0) {
        for (const att of docData.attachments) {
          const attQuery = `
            INSERT INTO document_attachments (
              document_id, file_name, file_path, file_size, mime_type,
              document_type, uploaded_by_id, nomor_dokumen, tanggal_dokumen,
              nilai_pembayaran, uraian, nama_perusahaan, params, metadata
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            RETURNING *
          `;
          const jsonParams = JSON.stringify(att.params || att.metadata || {});
          const attRes = await client.query(attQuery, [
            insertedDoc.id,
            att.file_name,
            att.file_path,
            att.file_size,
            att.mime_type,
            att.document_type || 'Dokumen Pendukung',
            att.uploaded_by_id || null,
            att.nomor_dokumen || '',
            att.tanggal_dokumen || null,
            att.nilai_pembayaran || 0,
            att.uraian || '',
            att.nama_perusahaan || '',
            jsonParams,
            jsonParams,
          ]);
          attachments.push(attRes.rows[0]);
        }
      }

      await client.query('COMMIT');
      return new PaymentDocument({ ...insertedDoc, attachments });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async update(id, updateFields) {
    const fields = [];
    const values = [];
    let idx = 1;

    const allowedFields = [
      'nomor_surat',
      'ppk_id',
      'nama_kegiatan',
      'nilai_pembayaran',
      'status',
      'catatan_revisi',
      'catatan_verifikasi',
      'tanggal_verifikasi',
      'verified_by_id',
      'legend_status',
      'legend_color',
      'perihal',
      'tanggal_dokumen',
      'tanggal_diterima',
      'pihak_eksternal',
      'keterangan',
      'sumber_anggaran',
      'verifikator_id',
      'jenis_dokumen_id',
      'kategori_id',
      'jenis_tagihan_id',
      'bast_generated',
      'bap_generated',
      'bapp_generated',
      'official_docs_data',
      'official_docs_verification',
    ];

    for (const key of allowedFields) {
      if (updateFields[key] !== undefined) {
        fields.push(`${key} = $${idx}`);
        values.push(updateFields[key]);
        idx++;
      }
    }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE payment_documents
      SET ${fields.join(', ')}
      WHERE id = $${idx}
      RETURNING *
    `;

    await db.query(query, values);
    return this.findById(id);
  }

  async addAttachments(documentId, attachmentsList) {
    const inserted = [];
    for (const att of attachmentsList) {
      const q = `
        INSERT INTO document_attachments (
          document_id, file_name, file_path, file_size, mime_type,
          document_type, nomor_dokumen, tanggal_dokumen,
          nilai_pembayaran, uraian, nama_perusahaan, params, metadata
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *
      `;
      const jsonParams = JSON.stringify(att.params || att.metadata || {});
      const res = await db.query(q, [
        documentId,
        att.file_name,
        att.file_path,
        att.file_size,
        att.mime_type,
        att.document_type || 'Dokumen Pendukung',
        att.nomor_dokumen || '',
        att.tanggal_dokumen || null,
        att.nilai_pembayaran || 0,
        att.uraian || '',
        att.nama_perusahaan || '',
        jsonParams,
        jsonParams,
      ]);
      inserted.push(res.rows[0]);
    }
    return inserted;
  }

  async findAttachmentById(attachmentId) {
    const res = await db.query('SELECT * FROM document_attachments WHERE id = $1', [attachmentId]);
    return res.rows[0] || null;
  }

  async updateAttachment(attachmentId, { document_type, nomor_dokumen, tanggal_dokumen, nilai_pembayaran, uraian, nama_perusahaan, params, metadata, file_name, file_path, file_size, mime_type, verification_status, verification_note }) {
    const fields = [];
    const values = [];
    let idx = 1;

    if (file_name !== undefined) {
      fields.push(`file_name = $${idx++}`);
      values.push(file_name);
    }
    if (file_path !== undefined) {
      fields.push(`file_path = $${idx++}`);
      values.push(file_path);
    }
    if (file_size !== undefined) {
      fields.push(`file_size = $${idx++}`);
      values.push(file_size);
    }
    if (mime_type !== undefined) {
      fields.push(`mime_type = $${idx++}`);
      values.push(mime_type);
    }
    if (verification_status !== undefined) {
      fields.push(`verification_status = $${idx++}`);
      values.push(verification_status);
    }
    if (verification_note !== undefined) {
      fields.push(`verification_note = $${idx++}`);
      values.push(verification_note);
    }

    if (document_type !== undefined) {
      fields.push(`document_type = $${idx++}`);
      values.push(document_type);
    }
    if (nomor_dokumen !== undefined) {
      fields.push(`nomor_dokumen = $${idx++}`);
      values.push(nomor_dokumen);
    }
    if (tanggal_dokumen !== undefined) {
      fields.push(`tanggal_dokumen = $${idx++}`);
      values.push(tanggal_dokumen || null);
    }
    if (nilai_pembayaran !== undefined) {
      fields.push(`nilai_pembayaran = $${idx++}`);
      values.push(Number(nilai_pembayaran) || 0);
    }
    if (uraian !== undefined) {
      fields.push(`uraian = $${idx++}`);
      values.push(uraian);
    }
    if (nama_perusahaan !== undefined) {
      fields.push(`nama_perusahaan = $${idx++}`);
      values.push(nama_perusahaan);
    }
    const resolvedParams = params !== undefined ? params : metadata;
    if (resolvedParams !== undefined) {
      const jsonStr = JSON.stringify(resolvedParams || {});
      fields.push(`params = $${idx++}`);
      values.push(jsonStr);
      fields.push(`metadata = $${idx++}`);
      values.push(jsonStr);
    }

    if (fields.length === 0) return null;

    values.push(attachmentId);
    const query = `
      UPDATE document_attachments
      SET ${fields.join(', ')}
      WHERE id = $${idx}
      RETURNING *
    `;
    const res = await db.query(query, values);
    return res.rows[0] || null;
  }

  async deleteAttachment(attachmentId) {
    const res = await db.query('DELETE FROM document_attachments WHERE id = $1 RETURNING *', [attachmentId]);
    return res.rows[0] || null;
  }

  async delete(id) {
    const doc = await this.findById(id);
    if (!doc) return null;

    await db.query('DELETE FROM payment_documents WHERE id = $1', [id]);
    return doc;
  }
}

module.exports = new DocumentRepository();
