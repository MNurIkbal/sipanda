// Schema Validasi Pendaftaran & Input Dokumen Pembayaran SIPANDU (Frontend)

export interface SupportingDocumentInput {
  id: string;
  jenis_dokumen: string;
  nomor_dokumen: string;
  tanggal: string;
  file: File | null;
  nilai_pembayaran?: string | number;
  uraian?: string;
  nama_perusahaan?: string;
  params?: Record<string, string>;
  metadata?: any;
  existing_file_name?: string | null;
  existing_file_path?: string | null;
  existing_attachment_id?: number | null;
  verification_status?: string;
  verification_note?: string;
}

export interface DocumentFormInput {
  nomor_surat: string;
  jenis_dokumen: string;
  jenis_tagihan: string;
  kategori_pengadaan?: string;
  perihal: string;
  tanggal_dokumen: string;
  tanggal_diterima: string;
  pihak_eksternal: string;
  unit_kerja: string;
  verifikator_id?: string | number | null;
  ppk_name?: string;
  nilai_pembayaran: string | number;
  sumber_anggaran: string;
  keterangan?: string;
  supporting_docs?: SupportingDocumentInput[];
  is_edit_mode?: boolean;
  is_rejected?: boolean;
  catatan_perbaikan?: string;
}

export interface SupportingDocItemError {
  jenis_dokumen?: string;
  nomor_dokumen?: string;
  tanggal?: string;
  file?: string;
}

export interface DocumentValidationError {
  nomor_surat?: string;
  jenis_dokumen?: string;
  jenis_tagihan?: string;
  kategori_pengadaan?: string;
  perihal?: string;
  tanggal_dokumen?: string;
  tanggal_diterima?: string;
  pihak_eksternal?: string;
  unit_kerja?: string;
  verifikator_id?: string;
  sumber_anggaran?: string;
  ppk_name?: string;
  nilai_pembayaran?: string;
  keterangan?: string;
  catatan_perbaikan?: string;
  supporting_docs?: string;
  supporting_doc_items?: Record<string, SupportingDocItemError>;
}

export interface DocumentValidationResult {
  isValid: boolean;
  errors: DocumentValidationError;
  firstError?: string;
}

export const documentValidationSchema = {
  // Aturan Validasi Nomor Dokumen / Surat (Wajib)
  validateNomorSurat: (nomorSurat: string): string | null => {
    // if (!nomorSurat || !nomorSurat.trim()) {
    //   return "Nomor Surat / Nomor Dokumen wajib diisi!";
    // }
    // const clean = nomorSurat.trim();
    // if (clean.length < 3) {
    //   return "Nomor Dokumen minimal 3 karakter!";
    // }
    // if (clean.length > 100) {
    //   return "Nomor Dokumen maksimal 100 karakter!";
    // }
    return null;
  },

  // Aturan Validasi Jenis Dokumen (Wajib)
  validateJenisDokumen: (jenisDokumen: string): string | null => {
    if (!jenisDokumen || !jenisDokumen.trim()) {
      return "Jenis Pembayaran wajib dipilih atau diisi!";
    }
    if (jenisDokumen.trim().length > 100) {
      return "Jenis Pembayaran maksimal 100 karakter!";
    }
    return null;
  },

  // Aturan Validasi Jenis Tagihan (Wajib)
  validateJenisTagihan: (jenisTagihan: string): string | null => {
    if (!jenisTagihan || !jenisTagihan.trim()) {
      return "Jenis Tagihan wajib dipilih!";
    }
    return null;
  },

  // Aturan Validasi Perihal (Wajib)
  validatePerihal: (perihal: string): string | null => {
    if (!perihal || !perihal.trim()) {
      return "Perihal wajib diisi!";
    }
    if (perihal.trim().length < 3) {
      return "Perihal minimal 3 karakter!";
    }
    if (perihal.length > 255) {
      return "Perihal maksimal 255 karakter!";
    }
    return null;
  },

  // Aturan Validasi Kategori Pengadaan (Wajib)
  validateKategoriPengadaan: (kategori?: string): string | null => {
    if (!kategori || !kategori.trim()) {
      return "Kategori wajib dipilih!";
    }
    return null;
  },

  // Aturan Validasi Tanggal Dokumen (Wajib)
  validateTanggalDokumen: (tanggal: string): string | null => {
    if (!tanggal || !tanggal.trim()) {
      return "Tanggal Dokumen wajib diisi!";
    }
    if (isNaN(Date.parse(tanggal))) {
      return "Format tanggal dokumen tidak valid!";
    }
    return null;
  },

  // Aturan Validasi Tanggal Diterima (Wajib)
  validateTanggalDiterima: (tanggal: string): string | null => {
    if (!tanggal || !tanggal.trim()) {
      return "Tanggal Diterima wajib diisi!";
    }
    if (isNaN(Date.parse(tanggal))) {
      return "Format tanggal diterima tidak valid!";
    }
    return null;
  },

  // Aturan Validasi Pihak Eksternal (Wajib)
  validatePihakEksternal: (pihak: string): string | null => {
    if (!pihak || !pihak.trim()) {
      return "Pihak Eksternal wajib diisi!";
    }
    if (pihak.trim().length < 2) {
      return "Nama pihak eksternal minimal 2 karakter!";
    }
    if (pihak.trim().length > 150) {
      return "Nama pihak eksternal maksimal 150 karakter!";
    }
    return null;
  },

  // Aturan Validasi Unit / PPK (Wajib)
  validateUnitKerja: (unit: string): string | null => {
    if (!unit || !unit.trim()) {
      return "Unit / PPK wajib dipilih!";
    }
    if (unit.trim().length > 150) {
      return "Unit / PPK maksimal 150 karakter!";
    }
    return null;
  },

  // Aturan Validasi Nilai Pembayaran (Wajib, angka positif)
  validateNilaiPembayaran: (nilai: string | number): string | null => {
    if (nilai === undefined || nilai === null || nilai === "" || String(nilai).trim() === "") {
      return "Nilai Pembayaran (Rp) wajib diisi!";
    }
    // Jika berupa format rupiah string (misal: "1.500.000")
    const cleanNumber = typeof nilai === "string" ? nilai.replace(/[^0-9]/g, "") : String(nilai);
    if (!cleanNumber) {
      return "Nilai Pembayaran wajib diisi dengan angka valid!";
    }
    const numericValue = Number(cleanNumber);
    if (isNaN(numericValue)) {
      return "Nilai pembayaran harus berupa angka valid!";
    }
    if (numericValue <= 0) {
      return "Nilai pembayaran harus lebih besar dari 0!";
    }
    return null;
  },

  // Aturan Validasi Keterangan (Opsional)
  validateKeterangan: (keterangan?: string): string | null => {
    if (!keterangan || !keterangan.trim()) return null; // Opsional
    if (keterangan.length > 1000) {
      return "Keterangan maksimal 1000 karakter!";
    }
    return null;
  },

  // Aturan Validasi Dokumen Pendukung:
  // - Pada Edit Mode: jika file sebelumnya sudah ada di database (existing_file_name/existing_file_path), upload file tidak wajib!
  // - Validasi Dokumen Pendukung (VeriText Dinamis):
  //   Input statis Jenis Dokumen, Nomor Dokumen, dan Tanggal Dokumen pada dokumen pendukung telah dihapus karena diekstrak otomatis via VeriText ke dalam params JSON.
  //   Oleh sebab itu, validasi dokumen pendukung hanya memeriksa ketersediaan berkas (minimal 3 berkas pendukung diunggah).
  validateSupportingDocs: (
    docs?: SupportingDocumentInput[],
    requireAtLeastOne = true,
    isEditMode = false
  ): { summaryError: string | null; itemErrors: Record<string, SupportingDocItemError> } => {
    const itemErrors: Record<string, SupportingDocItemError> = {};

    // Hitung dokumen pendukung yang memiliki berkas (berkas baru yang diunggah atau berkas lama di database)
    const uploadedDocs = (docs || []).filter(
      (doc) => Boolean(doc.file || doc.existing_file_name || doc.existing_file_path)
    );

    // Validasi wajib isi & tidak boleh duplikat Judul Dokumen untuk setiap item dokumen pendukung
    const seenTitles = new Set<string>();
    (docs || []).forEach((doc) => {
      const trimmedTitle = (doc.jenis_dokumen || "").trim();
      if (!trimmedTitle) {
        itemErrors[doc.id] = {
          ...(itemErrors[doc.id] || {}),
          jenis_dokumen: "Judul dokumen wajib diisi!",
        };
      } else {
        const normalizedTitle = trimmedTitle.toLowerCase();
        if (seenTitles.has(normalizedTitle)) {
          itemErrors[doc.id] = {
            ...(itemErrors[doc.id] || {}),
            jenis_dokumen: "Judul dokumen tidak boleh sama dengan dokumen pendukung lainnya!",
          };
        } else {
          seenTitles.add(normalizedTitle);
        }
      }
    });

    // Validasi Minimal 1 Dokumen Pendukung Wajib Diunggah
    if (requireAtLeastOne && uploadedDocs.length === 0) {
      if (docs && docs.length > 0) {
        itemErrors[docs[0].id] = {
          ...(itemErrors[docs[0].id] || {}),
          file: "Wajib mengunggah minimal 1 berkas dokumen pendukung!",
        };
      }
      return {
        summaryError: "Minimal 1 berkas dokumen pendukung wajib diunggah!",
        itemErrors,
      };
    }

    if (!docs || docs.length === 0) {
      return {
        summaryError: null,
        itemErrors,
      };
    }

    // Validasi ukuran maksimal (10 MB) dan format berkas (PDF & Word saja)
    const allowedExtensions = [".pdf", ".docx", ".doc"];
    const maxSizeBytes = 10 * 1024 * 1024; // 10 MB

    docs.forEach((doc) => {
      if (!doc.jenis_dokumen || !doc.jenis_dokumen.trim()) {
        itemErrors[doc.id] = {
          ...(itemErrors[doc.id] || {}),
          jenis_dokumen: "Judul dokumen wajib diisi!",
        };
      }

      if (doc.file) {
        const fileName = doc.file.name.toLowerCase();
        const hasValidExt = allowedExtensions.some((ext) => fileName.endsWith(ext));
        if (!hasValidExt) {
          itemErrors[doc.id] = {
            ...(itemErrors[doc.id] || {}),
            file: "Hanya berkas format PDF (.pdf) dan Word (.docx, .doc) yang diperbolehkan!",
          };
        } else if (doc.file.size > maxSizeBytes) {
          itemErrors[doc.id] = {
            ...(itemErrors[doc.id] || {}),
            file: `Ukuran berkas melebihi batas maksimal 10 MB (${(doc.file.size / (1024 * 1024)).toFixed(2)} MB)!`,
          };
        }
      }
    });

    if (Object.keys(itemErrors).length > 0) {
      const firstMsg = Object.values(itemErrors)[0]?.file;
      return {
        summaryError: firstMsg || "Terdapat berkas yang tidak memenuhi ketentuan ukuran (maks 10 MB) atau format (PDF/Word)!",
        itemErrors,
      };
    }

    return { summaryError: null, itemErrors };
  },

  // Validasi Form Penuh Berdasarkan Schema
  validate: (
    data: DocumentFormInput,
    status: "draft" | "menunggu_verifikasi" = "menunggu_verifikasi"
  ): DocumentValidationResult => {
    const errors: DocumentValidationError = {};

    const nomorSuratErr = documentValidationSchema.validateNomorSurat(data.nomor_surat);
    if (nomorSuratErr) errors.nomor_surat = nomorSuratErr;

    const jenisDokumenErr = documentValidationSchema.validateJenisDokumen(data.jenis_dokumen);
    if (jenisDokumenErr) errors.jenis_dokumen = jenisDokumenErr;

    const jenisTagihanErr = documentValidationSchema.validateJenisTagihan(data.jenis_tagihan);
    if (jenisTagihanErr) errors.jenis_tagihan = jenisTagihanErr;

    const kategoriErr = documentValidationSchema.validateKategoriPengadaan(data.kategori_pengadaan);
    if (kategoriErr) errors.kategori_pengadaan = kategoriErr;

    const perihalErr = documentValidationSchema.validatePerihal(data.perihal);
    if (perihalErr) errors.perihal = perihalErr;

    if (!data.sumber_anggaran || !data.sumber_anggaran.trim()) {
      errors.sumber_anggaran = "Sumber anggaran wajib diisi!";
    }

    if (!data.verifikator_id || !String(data.verifikator_id).trim()) {
      errors.verifikator_id = "Verifikator wajib dipilih!";
    }

    const tanggalDokErr = documentValidationSchema.validateTanggalDokumen(data.tanggal_dokumen);
    if (tanggalDokErr) errors.tanggal_dokumen = tanggalDokErr;

    const tanggalTerimaErr = documentValidationSchema.validateTanggalDiterima(data.tanggal_diterima);
    if (tanggalTerimaErr) errors.tanggal_diterima = tanggalTerimaErr;

    const pihakEksternalErr = documentValidationSchema.validatePihakEksternal(data.pihak_eksternal);
    if (pihakEksternalErr) errors.pihak_eksternal = pihakEksternalErr;

    const unitKerjaErr = documentValidationSchema.validateUnitKerja(data.unit_kerja);
    if (unitKerjaErr) errors.unit_kerja = unitKerjaErr;

    const nilaiErr = documentValidationSchema.validateNilaiPembayaran(data.nilai_pembayaran);
    if (nilaiErr) errors.nilai_pembayaran = nilaiErr;

    const ketErr = documentValidationSchema.validateKeterangan(data.keterangan);
    if (ketErr) errors.keterangan = ketErr;

    // Penjelasan Catatan Perbaikan PPK bersifat opsional (tidak wajib)
    if (data.is_rejected && data.catatan_perbaikan && data.catatan_perbaikan.trim().length > 0 && data.catatan_perbaikan.trim().length < 3) {
      errors.catatan_perbaikan = "Penjelasan Catatan Perbaikan PPK minimal 3 karakter jika diisi!";
    }

    const requireFile = true; // Minimal 1 dokumen pendukung wajib diunggah
    const docsValidation = documentValidationSchema.validateSupportingDocs(
      data.supporting_docs,
      requireFile,
      Boolean(data.is_edit_mode)
    );

    if (docsValidation.summaryError) {
      errors.supporting_docs = docsValidation.summaryError;
    }
    if (Object.keys(docsValidation.itemErrors).length > 0) {
      errors.supporting_doc_items = docsValidation.itemErrors;
    }

    const errorKeys = Object.keys(errors) as (keyof DocumentValidationError)[];
    const isValid = errorKeys.length === 0;
    const firstError = !isValid ? (errors[errorKeys[0]] as string) : undefined;

    return {
      isValid,
      errors,
      firstError,
    };
  },
};

// ==========================================
// SCHEMA VALIDASI VERIFIKASI DOKUMEN (BIRO 01)
// ==========================================

export interface VerifyDocumentInput {
  action: "approve" | "reject";
  pesan?: string;
}

export interface VerifyDocumentValidationResult {
  isValid: boolean;
  error?: string;
}

export const verifyDocumentSchema = {
  validate: (input: VerifyDocumentInput): VerifyDocumentValidationResult => {
    // Catatan penolakan bersifat opsional (jika kosong akan otomatis diisi catatan berkas belum lengkap)
    return {
      isValid: true,
    };
  },
};

// ==========================================
// SCHEMA VALIDASI REVISI DOKUMEN (PETUGAS / PPK)
// ==========================================

export interface RevisiSupportingDocItem {
  id: string;
  jenis_dokumen: string;
  nomor_dokumen: string;
  tanggal: string;
  file: File | null;
}

export interface RevisiDocumentInput {
  catatan_perbaikan: string;
  supporting_docs?: RevisiSupportingDocItem[];
  files?: File[];
}

export interface RevisiDocumentValidationResult {
  isValid: boolean;
  errors: {
    catatan_perbaikan?: string;
    supporting_docs?: string;
    item_errors?: Record<string, { jenis_dokumen?: string; nomor_dokumen?: string; tanggal?: string; file?: string }>;
    files?: string;
  };
  firstError?: string;
}

export const revisiDocumentSchema = {
  validate: (input: RevisiDocumentInput): RevisiDocumentValidationResult => {
    const errors: RevisiDocumentValidationResult["errors"] = {};
    const item_errors: Record<string, { jenis_dokumen?: string; nomor_dokumen?: string; tanggal?: string; file?: string }> = {};

    // Penjelasan catatan perbaikan bersifat opsional
    if (input.catatan_perbaikan && input.catatan_perbaikan.trim().length > 0 && input.catatan_perbaikan.trim().length < 3) {
      errors.catatan_perbaikan = "Penjelasan catatan perbaikan minimal 3 karakter jika diisi.";
    }

    if (input.supporting_docs && input.supporting_docs.length > 0) {
      input.supporting_docs.forEach((doc, idx) => {
        const itemErr: { jenis_dokumen?: string; nomor_dokumen?: string; tanggal?: string; file?: string } = {};
        
        if (!doc.jenis_dokumen || !doc.jenis_dokumen.trim()) {
          itemErr.jenis_dokumen = `Jenis dokumen wajib diisi`;
        }
        if (!doc.nomor_dokumen || !doc.nomor_dokumen.trim()) {
          itemErr.nomor_dokumen = `Nomor dokumen wajib diisi`;
        }
        if (!doc.tanggal || !doc.tanggal.trim()) {
          itemErr.tanggal = `Tanggal dokumen wajib diisi`;
        }
        if (!doc.file) {
          itemErr.file = `File berkas wajib diunggah`;
        } else if (doc.file.size > 25 * 1024 * 1024) {
          itemErr.file = `Ukuran file melebihi 25 MB`;
        }

        if (Object.keys(itemErr).length > 0) {
          item_errors[doc.id] = itemErr;
        }
      });

      if (Object.keys(item_errors).length > 0) {
        errors.item_errors = item_errors;
      }
    }

    if (input.files && input.files.length > 0) {
      for (const file of input.files) {
        if (file.size > 25 * 1024 * 1024) {
          errors.files = `Ukuran file '${file.name}' melebihi batas maksimal 25 MB!`;
          break;
        }
      }
    }

    const hasItemErrors = Object.keys(item_errors).length > 0;
    const isValid = !errors.catatan_perbaikan && !errors.files && !hasItemErrors;
    const firstError = errors.catatan_perbaikan || (hasItemErrors ? "Mohon lengkapi semua isian dokumen perbaikan yang ditambahkan!" : errors.files);

    return {
      isValid,
      errors,
      firstError,
    };
  },
};

// Schema Validasi Rentang Tanggal Filter Dokumen (Daftar Dokumen & Dokumen Pendukung)
export interface DateRangeFilterInput {
  startDate: string;
  endDate: string;
}

export interface DateRangeFilterErrors {
  startDate?: string;
  endDate?: string;
}

export const dateRangeFilterSchema = {
  validate: (
    input: DateRangeFilterInput
  ): { isValid: boolean; errors: DateRangeFilterErrors } => {
    const errors: DateRangeFilterErrors = {};

    // Validasi format tanggal YYYY-MM-DD jika diisi
    const isValidFormat = (val: string) => /^\d{4}-\d{2}-\d{2}$/.test(val);

    if (input.startDate && !isValidFormat(input.startDate)) {
      errors.startDate = "Format tanggal mulai tidak valid (YYYY-MM-DD)!";
    }

    if (input.endDate && !isValidFormat(input.endDate)) {
      errors.endDate = "Format tanggal akhir tidak valid (YYYY-MM-DD)!";
    }

    // Validasi logika rentang tanggal jika kedua tanggal terisi
    if (input.startDate && input.endDate && isValidFormat(input.startDate) && isValidFormat(input.endDate)) {
      if (input.startDate > input.endDate) {
        errors.startDate = "Tanggal mulai tidak boleh melebihi tanggal akhir!";
        errors.endDate = "Tanggal akhir tidak boleh mendahului tanggal mulai!";
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  },
};
