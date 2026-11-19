// Schema Validasi Master Data (Unit, Jenis Dokumen, & Jenis Tagihan) - Frontend

export interface MasterFormInput {
  nama: string;
  kategori?: string;
  jenis_dokumen?: string;
  keterangan?: string;
}

export interface MasterFormErrors {
  nama?: string;
  kategori?: string;
  jenis_dokumen?: string;
  keterangan?: string;
}

export interface MasterValidationResult {
  isValid: boolean;
  errors: MasterFormErrors;
  firstError?: string;
}

export const masterValidationSchema = {
  // Validasi Nama Master Data (Unit / Jenis Dokumen / Jenis Tagihan)
  validateNama: (
    nama: string,
    entityName = "Nama data",
    existingList: { id: number; nama: string }[] = [],
    currentId?: number
  ): string | null => {
    if (!nama || !nama.trim()) {
      return `${entityName} wajib diisi!`;
    }

    const clean = nama.trim();

    if (clean.length < 3) {
      return `${entityName} minimal 3 karakter!`;
    }

    if (clean.length > 150) {
      return `${entityName} maksimal 150 karakter!`;
    }

    // Aturan validasi: Nama TIDAK BOLEH SAMA / Duplikat (case-insensitive)
    const isDuplicate = existingList.some(
      (item) =>
        item.nama.trim().toLowerCase() === clean.toLowerCase() &&
        (currentId ? item.id !== currentId : true)
    );

    if (isDuplicate) {
      return `${entityName} "${clean}" sudah terdaftar! Nama tidak boleh sama.`;
    }

    return null;
  },

  // Validasi Kategori Jenis Tagihan
  validateKategori: (kategori?: string): string | null => {
    if (!kategori || !kategori.trim()) {
      return "Kategori jenis tagihan wajib dipilih!";
    }
    return null;
  },

  // Validasi Jenis Dokumen untuk Kategori
  validateJenisDokumen: (jenisDokumen?: string): string | null => {
    if (!jenisDokumen || !jenisDokumen.trim()) {
      return "Jenis dokumen wajib dipilih!";
    }
    return null;
  },

  // Validasi Keterangan (opsional, maks 255 karakter)
  validateKeterangan: (keterangan?: string): string | null => {
    if (!keterangan || !keterangan.trim()) return null;
    if (keterangan.trim().length > 255) {
      return "Keterangan maksimal 255 karakter!";
    }
    return null;
  },

  // Evaluasi Form Penuh
  validate: (
    input: MasterFormInput,
    entityName: "Nama Unit" | "Nama Jenis Dokumen" | "Nama Jenis Pembayaran" | "Nama Jenis Tagihan" | "Nama Kategori",
    existingList: { id: number; nama: string }[] = [],
    currentId?: number,
    requiresKategori = false,
    requiresJenisDokumen = false
  ): MasterValidationResult => {
    const errors: MasterFormErrors = {};

    const namaError = masterValidationSchema.validateNama(
      input.nama,
      entityName,
      existingList,
      currentId
    );
    if (namaError) errors.nama = namaError;

    if (requiresKategori) {
      const kategoriError = masterValidationSchema.validateKategori(input.kategori);
      if (kategoriError) errors.kategori = kategoriError;
    }

    if (requiresJenisDokumen) {
      const jenisDokumenError = masterValidationSchema.validateJenisDokumen(input.jenis_dokumen);
      if (jenisDokumenError) errors.jenis_dokumen = jenisDokumenError;
    }

    const keteranganError = masterValidationSchema.validateKeterangan(input.keterangan);
    if (keteranganError) errors.keterangan = keteranganError;

    const errorKeys = Object.keys(errors) as (keyof MasterFormErrors)[];
    const isValid = errorKeys.length === 0;
    const firstError = !isValid ? errors[errorKeys[0]] : undefined;

    return {
      isValid,
      errors,
      firstError,
    };
  },
};
