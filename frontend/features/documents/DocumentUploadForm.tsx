import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Plus,
  Trash2,
  Upload,
  Calendar,
  Send,
  Save,
  ArrowLeft,
  FileText,
  CheckCircle2,
  FilePlus,
  ShieldCheck,
  Building,
  HelpCircle,
  ChevronDown,
  Search,
  Sparkles,
  Loader2,
  FileSearch,
  ScanLine,
  Zap,
  RotateCcw,
  Eye,
  EyeOff,
  Maximize2,
  ExternalLink,
  FileDown,
  X,
} from "lucide-react";
import { User, PaymentDocument } from "@/types/sipandu.types";
import { AlertDialog } from "@/components/ui/AlertDialog";
import { DatePicker } from "@/components/ui/DatePicker";
import { sipanduApi, BACKEND_URL } from "@/services/api.service";
import { SelectSearch } from "@/components/ui/SelectSearch";
import {
  documentValidationSchema,
  DocumentValidationError,
  SupportingDocumentInput,
} from "@/schemas/document.schema";

type SupportingDocumentItem = SupportingDocumentInput;

interface DocumentUploadFormProps {
  currentUser: User | null;
  initialData?: PaymentDocument | null;
  onSubmit: (formData: FormData) => Promise<boolean>;
  onCancel: () => void;
  loading: boolean;
}

export const DocumentUploadForm: React.FC<DocumentUploadFormProps> = ({
  currentUser,
  initialData,
  onSubmit,
  onCancel,
  loading,
}) => {
  // 1. Data Dokumen Form (Sesuai Gambar 1)
  const [nomorSurat, setNomorSurat] = useState(initialData?.nomor_surat || "");
  const [jenisDokumen, setJenisDokumen] = useState(
    initialData?.jenis_dokumen || initialData?.kategori || ""
  );
  const [isJenisDokumenOpen, setIsJenisDokumenOpen] = useState(false);
  const [jenisDokumenSearch, setJenisDokumenSearch] = useState("");
  const [perihal, setPerihal] = useState(
    initialData?.perihal || initialData?.nama_kegiatan || ""
  );

  const defaultJenisDokumenOptions = [
    "Pembayaran LS (Langsung)",
    "Pembayaran UP (Uang Persediaan)",
    "Pembayaran TUP (Tambah Uang Persediaan)",
    "Pembayaran GUP (Ganti Uang Persediaan)",
    "Pembayaran Termin",
    "Surat Perintah Pembayaran (SPP)",
    "Surat Perintah Membayar (SPM)",
    "Kuitansi / Bukti Pembelian",
    "Berita Acara Pembayaran (BAP)",
    "Berita Acara Serah Terima (BAST)",
    "Surat Perjanjian / Kontrak",
    "Surat Pesanan (SP)",
    "Faktur Pajak & SSP",
    "Honorarium / Uang Saku",
    "Perjalanan Dinas (SPD)",
  ];

  const defaultUnitKerjaOptions = [
    "PPK Kegiatan Operasional",
    "PPK Infrastruktur & Pengadaan",
    "PPK Pelayanan Publik & TI",
    "PPK Belanja Modal",
    "PPK Gaji & Tunjangan",
    "Biro Umum & Pengadaan",
    "Biro Perencanaan & Keuangan",
    "Biro Hukum & Organisasi",
    "Biro Sumber Daya Manusia",
    "Inspektorat Utama",
  ];

  const [jenisDokumenOptions, setJenisDokumenOptions] = useState<string[]>(defaultJenisDokumenOptions);
  const [unitKerjaOptions, setUnitKerjaOptions] = useState<string[]>(defaultUnitKerjaOptions);

  // State Master Data Jenis Dokumen, Kategori, & Jenis Pembayaran
  const [rawJenisDokumenList, setRawJenisDokumenList] = useState<any[]>([]);
  const [rawKategoriList, setRawKategoriList] = useState<any[]>([]);
  const [rawJenisPembayaranList, setRawJenisPembayaranList] = useState<any[]>([]);
  const [jenisTagihan, setJenisTagihan] = useState<string>(
    (initialData as any)?.jenis_tagihan || ""
  );

  // Opsi Kategori & Jenis Pembayaran yang aktif & disaring sesuai relasi
  const [availableKategoriOptions, setAvailableKategoriOptions] = useState<string[]>([]);
  const [availableJenisPembayaranOptions, setAvailableJenisPembayaranOptions] = useState<string[]>([]);
  const [verifikatorId, setVerifikatorId] = useState<string>(
    (initialData as any)?.verifikator_id ? String((initialData as any).verifikator_id) : ""
  );
  const [verifikatorOptions, setVerifikatorOptions] = useState<{ label: string; value: string }[]>([]);
  const [masterDokumenOptions, setMasterDokumenOptions] = useState<{ label: string; value: string }[]>([]);
  const [deleteConfirmDoc, setDeleteConfirmDoc] = useState<{
    item: SupportingDocumentItem;
    isDb: boolean;
    title: string;
  } | null>(null);

  const fetchMasterDokumenOptions = useCallback((query?: string) => {
    sipanduApi.getMasterDokumen({ search: query || undefined, limit: query ? 30 : 100 }).then((res) => {
      if (res.success && Array.isArray(res.data)) {
        const fetched = res.data
          .filter((d: any) => d.is_active !== false)
          .map((d: any) => ({
            label: d.nama || d.nama_dokumen || d.judul,
            value: String(d.id),
          }));
        setMasterDokumenOptions((prev) => {
          if (!query) {
            const map = new Map<string, { label: string; value: string }>();
            fetched.forEach((opt: { label: string; value: string }) => map.set(opt.value, opt));
            prev.forEach((opt) => {
              if (!map.has(opt.value)) map.set(opt.value, opt);
            });
            return Array.from(map.values());
          }
          const map = new Map<string, { label: string; value: string }>();
          prev.forEach((opt) => map.set(opt.value, opt));
          fetched.forEach((opt: { label: string; value: string }) => map.set(opt.value, opt));
          return Array.from(map.values());
        });
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    // Ambil data master unit
    sipanduApi.getMasterUnits().then((res) => {
      if (res.success && res.data && res.data.length > 0) {
        const activeUnits = res.data.filter((item: any) => item.is_active !== false);
        setUnitKerjaOptions(activeUnits.map((item: any) => item.nama));
      }
    }).catch(() => { });

    // Ambil data master jenis dokumen
    sipanduApi.getMasterJenisDokumen().then((res) => {
      if (res.success && res.data && res.data.length > 0) {
        const activeDocs = res.data.filter((item: any) => item.is_active !== false);
        setRawJenisDokumenList(activeDocs);
        setJenisDokumenOptions(activeDocs.map((item: any) => item.nama));
      }
    }).catch(() => { });

    // Ambil master kategori
    sipanduApi.getMasterKategori().then((res) => {
      if (res.success && res.data && res.data.length > 0) {
        const activeKategori = res.data.filter((item: any) => item.is_active !== false);
        setRawKategoriList(activeKategori);
      }
    }).catch(() => { });

    // Ambil master jenis pembayaran
    sipanduApi.getMasterJenisPembayaran().then((res) => {
      if (res.success && res.data && res.data.length > 0) {
        const activePembayaran = res.data.filter((item: any) => item.is_active !== false);
        setRawJenisPembayaranList(activePembayaran);
      }
    }).catch(() => { });

    // Ambil daftar master dokumen untuk judul dokumen pendukung
    fetchMasterDokumenOptions();

    // Ambil daftar user role biro_01 untuk Pilih Verifikator
    sipanduApi.getUsers({ role: "biro_01", limit: 100 }).then((res) => {
      const list = Array.isArray(res.data) ? res.data : res.data?.users || [];
      setVerifikatorOptions(
        list.map((u: any) => ({
          label: u.full_name || u.name || u.email || `User #${u.id}`,
          value: String(u.id),
        }))
      );
    }).catch(() => { });
  }, []);

  const [isUnitPpkOpen, setIsUnitPpkOpen] = useState(false);
  const [unitPpkSearch, setUnitPpkSearch] = useState("");

  const filteredUnitKerjaOptions = unitKerjaOptions.filter((opt) =>
    opt.toLowerCase().includes(unitPpkSearch.toLowerCase())
  );

  const filteredJenisDokumenOptions = jenisDokumenOptions.filter((opt) =>
    opt.toLowerCase().includes(jenisDokumenSearch.toLowerCase())
  );

  const [kategoriPengadaan, setKategoriPengadaan] = useState<string>(
    (initialData as any)?.kategori_pengadaan || initialData?.kategori || ""
  );

  // Efek ketika jenis dokumen berubah:
  // Kategori aktif disaring dari data master kategori yang berelasi ke jenis dokumen yang dipilih
  useEffect(() => {
    if (!jenisDokumen) {
      setAvailableKategoriOptions([]);
      return;
    }

    const docLower = jenisDokumen.toLowerCase().trim();
    const matchedKategori = rawKategoriList
      .filter((item) => {
        if (!item.jenis_dokumen) return false;
        const docs = item.jenis_dokumen.split(",").map((d: string) => d.trim().toLowerCase());
        return docs.includes(docLower);
      })
      .map((item) => item.nama);

    setAvailableKategoriOptions(matchedKategori);

    if (matchedKategori.length === 1) {
      setKategoriPengadaan(matchedKategori[0]);
      if (formErrors.kategori_pengadaan) {
        setFormErrors((prev) => ({ ...prev, kategori_pengadaan: undefined }));
      }
    } else if (!matchedKategori.includes(kategoriPengadaan)) {
      setKategoriPengadaan("");
    }
  }, [jenisDokumen, rawKategoriList]);

  // Efek ketika kategori berubah:
  // Jenis Pembayaran aktif disaring dari data master jenis pembayaran yang berelasi ke kategori yang dipilih
  useEffect(() => {
    if (!kategoriPengadaan) {
      setAvailableJenisPembayaranOptions([]);
      return;
    }

    const katLower = kategoriPengadaan.toLowerCase().trim();
    const matchedPembayaran = rawJenisPembayaranList
      .filter((item) => {
        if (!item.kategori) return false;
        const kats = item.kategori.split(",").map((k: string) => k.trim().toLowerCase());
        return kats.includes(katLower);
      })
      .map((item) => item.nama);

    setAvailableJenisPembayaranOptions(matchedPembayaran);

    if (matchedPembayaran.length === 1) {
      setJenisTagihan(matchedPembayaran[0]);
      if (formErrors.jenis_tagihan) {
        setFormErrors((prev) => ({ ...prev, jenis_tagihan: undefined }));
      }
    } else if (!matchedPembayaran.includes(jenisTagihan)) {
      setJenisTagihan("");
    }
  }, [kategoriPengadaan, rawJenisPembayaranList]);
  const [tanggalDokumen, setTanggalDokumen] = useState(
    initialData?.tanggal_dokumen
      ? new Date(initialData.tanggal_dokumen).toISOString().split("T")[0]
      : ""
  );
  const [tanggalDiterima, setTanggalDiterima] = useState(
    initialData?.tanggal_diterima
      ? new Date(initialData.tanggal_diterima).toISOString().split("T")[0]
      : ""
  );
  const [pihakEksternal, setPihakEksternal] = useState(
    initialData?.pihak_eksternal || ""
  );
  const [unitPpk, setUnitPpk] = useState(
    initialData?.unit_kerja || (currentUser?.role === "ppk" ? currentUser?.unit_kerja || "" : "")
  );

  useEffect(() => {
    if (!initialData?.unit_kerja && currentUser?.role === "ppk" && currentUser?.unit_kerja) {
      setUnitPpk(currentUser.unit_kerja);
    }
  }, [currentUser, initialData?.unit_kerja]);
  const [ppkName, setPpkName] = useState(
    initialData?.ppk_name || currentUser?.full_name || "Andi Pratama"
  );
  const [sumberAnggaran, setSumberAnggaran] = useState(
    (initialData as any)?.sumber_anggaran || ""
  );
  const [nilaiPembayaran, setNilaiPembayaran] = useState(
    initialData?.nilai_pembayaran
      ? new Intl.NumberFormat("id-ID").format(Number(initialData.nilai_pembayaran))
      : ""
  );
  const [keterangan, setKeterangan] = useState(initialData?.keterangan || "");
  const [catatanPerbaikan, setCatatanPerbaikan] = useState(
    (initialData as any)?.catatan_perbaikan || ""
  );

  // 2. Dokumen Pendukung
  const [supportingDocs, setSupportingDocs] = useState<SupportingDocumentItem[]>(() => {
    if (initialData?.attachments && initialData.attachments.length > 0) {
      return initialData.attachments.map((att) => {
        const rawParams = att.params || att.metadata || {};
        const cleanParams: Record<string, string> = {};
        if (rawParams && typeof rawParams === "object") {
          Object.entries(rawParams).forEach(([k, v]) => {
            if (
              v !== undefined &&
              v !== null &&
              typeof v !== "object" &&
              k !== "raw_text_snippet" &&
              k !== "file_name"
            ) {
              cleanParams[k] = String(v);
            }
          });
        }
        return {
          id: `doc-${att.id}`,
          jenis_dokumen: att.document_type || "Dokumen Pendukung",
          nomor_dokumen: att.nomor_dokumen || "-",
          tanggal: att.tanggal_dokumen
            ? new Date(att.tanggal_dokumen).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0],
          file: null,
          nilai_pembayaran: att.nilai_pembayaran || 0,
          uraian: att.uraian || "",
          nama_perusahaan: att.nama_perusahaan || "",
          params: cleanParams,
          metadata: rawParams,
          existing_file_name: att.file_name,
          existing_file_path: att.file_path,
          existing_attachment_id: att.id,
          verification_status: att.verification_status || "pending",
          verification_note: att.verification_note || "",
        };
      });
    }
    return [
      {
        id: "doc-1",
        jenis_dokumen: "",
        nomor_dokumen: "",
        tanggal: new Date().toISOString().split("T")[0],
        file: null,
        params: {},
      },
    ];
  });

  // Form validation errors state
  const [formErrors, setFormErrors] = useState<DocumentValidationError>({});

  // VeriText OCR loading state per dokumen pendukung
  const [extractingDocId, setExtractingDocId] = useState<string | null>(null);
  const [ocrSuccessToast, setOcrSuccessToast] = useState<string | null>(null);

  // State Preview PDF untuk Dokumen Pendukung & Additional Data
  const [mounted, setMounted] = useState(false);
  const [pdfPreviewUrls, setPdfPreviewUrls] = useState<Record<string, string>>({});
  const [previewOpenMap, setPreviewOpenMap] = useState<Record<string, boolean>>({});
  const [fullscreenPreview, setFullscreenPreview] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle ESC key listener & body scroll lock saat fullscreen preview aktif
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fullscreenPreview) {
        setFullscreenPreview(null);
      }
    };

    if (fullscreenPreview) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [fullscreenPreview]);

  // Fungsi reset seluruh isian formulir kembali ke kondisi awal yang bersih
  const resetForm = useCallback(() => {
    // Bersihkan semua URL preview blob untuk mencegah memory leak
    setPdfPreviewUrls((currentUrls) => {
      Object.values(currentUrls).forEach((url) => {
        if (url && url.startsWith("blob:")) {
          try {
            URL.revokeObjectURL(url);
          } catch {}
        }
      });
      return {};
    });

    setNomorSurat("");
    setJenisDokumen("");
    setIsJenisDokumenOpen(false);
    setJenisDokumenSearch("");
    setJenisTagihan("");
    setPerihal("");
    setKategoriPengadaan("");
    setTanggalDokumen("");
    setTanggalDiterima("");
    setPihakEksternal("");
    setUnitPpk("");
    setIsUnitPpkOpen(false);
    setUnitPpkSearch("");
    setPpkName(currentUser?.full_name || "Andi Pratama");
    setNilaiPembayaran("");
    setKeterangan("");
    setCatatanPerbaikan("");
    setSupportingDocs([
      {
        id: "doc-1",
        jenis_dokumen: "",
        nomor_dokumen: "",
        tanggal: new Date().toISOString().split("T")[0],
        file: null,
        params: {},
      },
    ]);
    setFormErrors({});
    setExtractingDocId(null);
    setOcrSuccessToast(null);
    setPreviewOpenMap({});
    setFullscreenPreview(null);
  }, [currentUser]);

  // Inisialisasi & Sinkronisasi Data Form saat initialData berubah
  useEffect(() => {
    if (!initialData) {
      return;
    }

    setNomorSurat(initialData.nomor_surat || "");
    setPdfPreviewUrls({});
    setJenisDokumen(initialData.jenis_dokumen || initialData.kategori || "");
    setJenisTagihan((initialData as any)?.jenis_tagihan || "");
    setPerihal(initialData.perihal || initialData.nama_kegiatan || "");
    setKategoriPengadaan((initialData as any)?.kategori_pengadaan || initialData?.kategori || "");
    setTanggalDokumen(
      initialData.tanggal_dokumen
        ? new Date(initialData.tanggal_dokumen).toISOString().split("T")[0]
        : ""
    );
    setTanggalDiterima(
      initialData.tanggal_diterima
        ? new Date(initialData.tanggal_diterima).toISOString().split("T")[0]
        : ""
    );
    setPihakEksternal(initialData.pihak_eksternal || "");
    setUnitPpk(initialData.unit_kerja || "");
    setNilaiPembayaran(
      initialData.nilai_pembayaran
        ? new Intl.NumberFormat("id-ID").format(Number(initialData.nilai_pembayaran))
        : ""
    );
    setKeterangan(initialData.keterangan || "");
    setCatatanPerbaikan((initialData as any)?.catatan_perbaikan || "");

    if (initialData.attachments && initialData.attachments.length > 0) {
      const urls: Record<string, string> = {};
      const openStates: Record<string, boolean> = {};
      const items: SupportingDocumentItem[] = initialData.attachments.map((att) => {
        const rawParams = att.params || att.metadata || {};
        const cleanParams: Record<string, string> = {};
        if (rawParams && typeof rawParams === "object") {
          Object.entries(rawParams).forEach(([k, v]) => {
            if (
              v !== undefined &&
              v !== null &&
              typeof v !== "object" &&
              k !== "raw_text_snippet" &&
              k !== "file_name"
            ) {
              cleanParams[k] = String(v);
            }
          });
        }
        const docId = `doc-${att.id}`;
        if (
          att.file_path &&
          (att.file_path.toLowerCase().endsWith(".pdf") || att.file_name?.toLowerCase().endsWith(".pdf"))
        ) {
          urls[docId] = `${BACKEND_URL}${att.file_path}`;
          openStates[docId] = true;
        }
        return {
          id: docId,
          jenis_dokumen: att.document_type || "Dokumen Pendukung",
          nomor_dokumen: att.nomor_dokumen || "-",
          tanggal: att.tanggal_dokumen
            ? new Date(att.tanggal_dokumen).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0],
          file: null,
          nilai_pembayaran: att.nilai_pembayaran || 0,
          uraian: att.uraian || "",
          nama_perusahaan: att.nama_perusahaan || "",
          params: cleanParams,
          metadata: rawParams,
          existing_file_name: att.file_name,
          existing_file_path: att.file_path,
          existing_attachment_id: att.id,
          verification_status: att.verification_status || "pending",
          verification_note: att.verification_note || "",
        };
      });

      setSupportingDocs(items);
      setPdfPreviewUrls((prev) => ({ ...urls, ...prev }));
      setPreviewOpenMap((prev) => ({ ...openStates, ...prev }));
    }
  }, [initialData]);

  // Bersihkan object URL saat unmount untuk mencegah memory leak
  useEffect(() => {
    return () => {
      Object.values(pdfPreviewUrls).forEach((url) => {
        if (url && url.startsWith("blob:")) {
          try {
            URL.revokeObjectURL(url);
          } catch {}
        }
      });
    };
  }, [pdfPreviewUrls]);

  // Toggle buka/tutup inline PDF preview di kartu dokumen pendukung
  const toggleInlinePreview = (docId: string) => {
    setPreviewOpenMap((prev) => ({
      ...prev,
      [docId]: !prev[docId],
    }));
  };

  // Dialog State untuk Konfirmasi Hapus Dokumen Pendukung
  const [docToDeleteItem, setDocToDeleteItem] = useState<SupportingDocumentItem | null>(null);
  const [isDeletingFromDb, setIsDeletingFromDb] = useState(false);
  const [validationAlert, setValidationAlert] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
  }>({
    isOpen: false,
    title: "",
    description: "",
  });

  // Tambah Dokumen Pendukung (Menambahkan item baru di baris paling atas)
  const handleAddSupportingDoc = () => {
    setSupportingDocs((prev) => [
      {
        id: `doc-${Date.now()}`,
        jenis_dokumen: "",
        nomor_dokumen: "",
        tanggal: new Date().toISOString().split("T")[0],
        file: null,
        params: {},
      },
      ...prev,
    ]);
  };

  // Update nilai field dinamis di dalam `params` milik suatu dokumen pendukung
  const handleUpdateDynamicParam = (docId: string, paramKey: string, paramValue: string) => {
    setSupportingDocs((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const nextParams = { ...(d.params || {}), [paramKey]: paramValue };
        return {
          ...d,
          params: nextParams,
          metadata: nextParams,
        };
      })
    );
  };

  // Hapus satu field dari `params` dinamis dokumen pendukung
  const handleRemoveDynamicParam = (docId: string, paramKey: string) => {
    setSupportingDocs((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const nextParams = { ...(d.params || {}) };
        delete nextParams[paramKey];
        return {
          ...d,
          params: nextParams,
          metadata: nextParams,
        };
      })
    );
  };

  const isEditOrRevision = Boolean(initialData);

  // Hapus Dokumen Pendukung
  const requestRemoveSupportingDoc = (item: SupportingDocumentItem) => {
    // Bersihkan preview URL jika ada
    if (pdfPreviewUrls[item.id]?.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(pdfPreviewUrls[item.id]);
      } catch {}
    }
    setPdfPreviewUrls((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    setPreviewOpenMap((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    // Jika bukan dari database (baru ditambah user), langsung hapus komponennya
    if (!item.existing_attachment_id) {
      setSupportingDocs((prev) => prev.filter((d) => d.id !== item.id));
      return;
    }

    // Jika dari database, set item untuk konfirmasi hapus dari database
    setDocToDeleteItem(item);
  };

  // Konfirmasi Hapus Dokumen Pendukung dari Database Backend
  const confirmDeleteSupportingDoc = async () => {
    if (!docToDeleteItem) return;

    if (pdfPreviewUrls[docToDeleteItem.id]?.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(pdfPreviewUrls[docToDeleteItem.id]);
      } catch {}
    }
    setPdfPreviewUrls((prev) => {
      const next = { ...prev };
      delete next[docToDeleteItem.id];
      return next;
    });
    setPreviewOpenMap((prev) => {
      const next = { ...prev };
      delete next[docToDeleteItem.id];
      return next;
    });

    if (docToDeleteItem.existing_attachment_id) {
      try {
        setIsDeletingFromDb(true);
        await sipanduApi.deleteAttachment(docToDeleteItem.existing_attachment_id, {
          user_name: currentUser?.full_name,
          user_role: currentUser?.role,
        });
      } catch (err) {
        console.error("Gagal menghapus lampiran dari database:", err);
      } finally {
        setIsDeletingFromDb(false);
      }
    }

    setSupportingDocs((prev) => prev.filter((d) => d.id !== docToDeleteItem.id));
    setDocToDeleteItem(null);
  };

  const formatRupiahInput = (value: string) => {
    const rawDigits = value.replace(/[^0-9]/g, "");
    if (!rawDigits) return "";
    return new Intl.NumberFormat("id-ID").format(Number(rawDigits));
  };

  const getCleanNumber = (val: string) => {
    const digits = val.replace(/[^0-9]/g, "");
    return digits ? parseInt(digits, 10).toString() : "0";
  };

  // Update Field Dokumen Pendukung
  const handleUpdateDocField = (
    id: string,
    field: keyof SupportingDocumentItem,
    value: any
  ) => {
    setSupportingDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
    );
    if (formErrors.supporting_docs || formErrors.supporting_doc_items?.[id]) {
      setFormErrors((prev) => {
        const nextDocItems = { ...prev.supporting_doc_items };
        if (nextDocItems[id]) {
          const nextRow = { ...nextDocItems[id] };
          delete (nextRow as any)[field];
          if (Object.keys(nextRow).length === 0) {
            delete nextDocItems[id];
          } else {
            nextDocItems[id] = nextRow;
          }
        }
        return {
          ...prev,
          supporting_docs: undefined,
          supporting_doc_items: Object.keys(nextDocItems).length > 0 ? nextDocItems : undefined,
        };
      });
    }
  };

  // Handler Upload Dokumen Pendukung yang Terintegrasi dengan VeriText OCR
  const handleFileChangeWithVeriText = async (docId: string, file: File | null) => {
    if (!file) {
      handleUpdateDocField(docId, "file", null);
      return;
    }

    // Validasi ekstensi: hanya PDF dan Word
    const fileName = file.name.toLowerCase();
    const isValidExt = fileName.endsWith(".pdf") || fileName.endsWith(".docx") || fileName.endsWith(".doc");
    if (!isValidExt) {
      setFormErrors((prev) => ({
        ...prev,
        supporting_doc_items: {
          ...prev.supporting_doc_items,
          [docId]: {
            ...prev.supporting_doc_items?.[docId],
            file: "Hanya berkas format PDF (.pdf) dan Word (.docx, .doc) yang diperbolehkan!",
          },
        },
      }));
      return;
    }

    // Validasi ukuran: maksimal 10 MB per dokumen
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setFormErrors((prev) => ({
        ...prev,
        supporting_doc_items: {
          ...prev.supporting_doc_items,
          [docId]: {
            ...prev.supporting_doc_items?.[docId],
            file: `Ukuran berkas melebihi batas maksimal 10 MB (${(file.size / (1024 * 1024)).toFixed(2)} MB)!`,
          },
        },
      }));
      return;
    }

    handleUpdateDocField(docId, "file", file);

    // Siapkan / update PDF Preview URL
    const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
    if (isPdf) {
      setPdfPreviewUrls((prev) => {
        if (prev[docId]?.startsWith("blob:")) {
          try {
            URL.revokeObjectURL(prev[docId]);
          } catch {}
        }
        const newUrl = URL.createObjectURL(file);
        return { ...prev, [docId]: newUrl };
      });
      setPreviewOpenMap((prev) => ({ ...prev, [docId]: true }));
    } else {
      setPdfPreviewUrls((prev) => {
        if (prev[docId]?.startsWith("blob:")) {
          try {
            URL.revokeObjectURL(prev[docId]);
          } catch {}
        }
        const next = { ...prev };
        delete next[docId];
        return next;
      });
    }

    try {
      setExtractingDocId(docId);
      const res = await sipanduApi.extractVeriText(file);

      if (res.success && res.data) {
        const meta = res.data.data || res.data;

        // Ambil objek params dinamis sesuai isi file yang diupload
        const extractedParams: Record<string, string> = {};
        const sourceParams = meta.params || meta.metadata || {};
        if (sourceParams && typeof sourceParams === "object") {
          Object.entries(sourceParams).forEach(([k, v]) => {
            if (
              v !== undefined &&
              v !== null &&
              typeof v !== "object" &&
              k !== "raw_text_snippet" &&
              k !== "file_name"
            ) {
              const valStr = String(v).trim();
              // Jangan masukkan value 'Seri' yang merupakan kesalahan potong OCR pada Faktur Pajak
              if (k === "Nomor Dokumen" && /^seri$/i.test(valStr)) {
                return;
              }
              extractedParams[k] = valStr;
            }
          });
        }

        // Tentukan nomor dokumen yang paling akurat untuk auto-fill Nomor Surat utama
        const bestNomorDokumen =
          (meta.nomor_dokumen && !/^seri$/i.test(String(meta.nomor_dokumen).trim()) ? String(meta.nomor_dokumen) : "") ||
          extractedParams["Kode dan Nomor Seri Faktur Pajak"] ||
          extractedParams["Nomor Faktur Pajak"] ||
          extractedParams["Kwitansi No."] ||
          extractedParams["Invoice Number"] ||
          extractedParams["Nomor Dokumen"] ||
          extractedParams["Nomor"] ||
          "";

        // Auto-fill field utama & params dinamis pada baris dokumen pendukung saat ini
        const existingDoc = supportingDocs.find((d) => d.id === docId);
        if (meta.jenis_dokumen && existingDoc?.verification_status !== "rejected" && !existingDoc?.jenis_dokumen) {
          handleUpdateDocField(docId, "jenis_dokumen", meta.jenis_dokumen);
        }
        setSupportingDocs((prev) =>
          prev.map((d) => (d.id === docId ? { ...d, tables: Array.isArray(meta.tables) ? meta.tables : [] } : d))
        );
        const currentDocItem = supportingDocs.find((d) => d.id === docId);
        const selectedMasterOpt = masterDokumenOptions.find(
          (o) => o.value === (currentDocItem?.jenis_dokumen || meta.jenis_dokumen)
        );
        const resolvedDocTitle = String(
          selectedMasterOpt?.label || currentDocItem?.jenis_dokumen || meta.jenis_dokumen || ""
        ).trim().toLowerCase();
        const isSppbjDoc = resolvedDocTitle.includes("sppbj");

        if (bestNomorDokumen) {
          handleUpdateDocField(docId, "nomor_dokumen", bestNomorDokumen);
          if (isSppbjDoc) {
            setNomorSurat(bestNomorDokumen);
            if (formErrors.nomor_surat) {
              setFormErrors((prev) => ({ ...prev, nomor_surat: undefined }));
            }
          }
        } else if (meta.nomor_dokumen && !/^seri$/i.test(String(meta.nomor_dokumen).trim())) {
          handleUpdateDocField(docId, "nomor_dokumen", meta.nomor_dokumen);
          if (isSppbjDoc) {
            setNomorSurat(String(meta.nomor_dokumen));
            if (formErrors.nomor_surat) {
              setFormErrors((prev) => ({ ...prev, nomor_surat: undefined }));
            }
          }
        }
        if (meta.tanggal_dokumen) {
          handleUpdateDocField(docId, "tanggal", meta.tanggal_dokumen);
        }
        if (meta.nilai_pembayaran) {
          handleUpdateDocField(docId, "nilai_pembayaran", meta.nilai_pembayaran);
        }
        if (meta.perihal) {
          handleUpdateDocField(docId, "uraian", meta.perihal);
        }
        if (meta.pihak_eksternal) {
          handleUpdateDocField(docId, "nama_perusahaan", meta.pihak_eksternal);
        }
        handleUpdateDocField(docId, "params", extractedParams);
        handleUpdateDocField(docId, "metadata", extractedParams);

        const paramCount = Object.keys(extractedParams).length;
        setOcrSuccessToast(
          `VeriText berhasil mengekstrak ${paramCount} field metadata dinamis dari berkas "${file.name}"`
        );
        setTimeout(() => setOcrSuccessToast(null), 6000);
      }
    } catch (err: any) {
      console.warn("Ekstraksi VeriText gagal:", err);
    } finally {
      setExtractingDocId(null);
    }
  };

  // Handler Hapus Berkas VeriText beserta pembersihan field metadata otomatisnya
  const handleClearVeriTextUpload = (docId: string) => {
    setPdfPreviewUrls((prev) => {
      if (prev[docId]?.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(prev[docId]);
        } catch {}
      }
      const next = { ...prev };
      delete next[docId];
      return next;
    });
    setPreviewOpenMap((prev) => {
      const next = { ...prev };
      delete next[docId];
      return next;
    });
    setSupportingDocs((prev) =>
      prev.map((d) => {
        if (d.id === docId) {
          return {
            ...d,
            file: null,
            jenis_dokumen: "",
            nomor_dokumen: "",
            tanggal: new Date().toISOString().split("T")[0],
            nilai_pembayaran: 0,
            uraian: "",
            nama_perusahaan: "",
            params: {},
            metadata: undefined,
          };
        }
        return d;
      })
    );
  };

  // Cek apakah berkas dokumen pendukung terunggah
  const uploadedFilesCount = supportingDocs.filter(
    (d) => Boolean(d.file || d.existing_file_name || d.existing_file_path)
  ).length;
  const isSaveDisabled = loading;

  // Submit Handler (Simpan Draft atau Kirim Verifikasi) menggunakan documentValidationSchema
  const handleSubmitForm = async (status: "draft" | "menunggu_verifikasi" | "review") => {
    const isRejected = Boolean(
      initialData &&
      (initialData.status === "dikembalikan" ||
        initialData.status === "ditolak" ||
        Boolean(initialData.catatan_revisi))
    );

    // Jalankan validasi schema dengan opsi is_edit_mode dan is_rejected
    const validation = documentValidationSchema.validate(
      {
        nomor_surat: nomorSurat,
        jenis_dokumen: jenisDokumen,
        jenis_tagihan: jenisTagihan,
        kategori_pengadaan: kategoriPengadaan,
        perihal,
        tanggal_dokumen: tanggalDokumen,
        tanggal_diterima: tanggalDiterima,
        pihak_eksternal: pihakEksternal,
        unit_kerja: unitPpk,
        verifikator_id: verifikatorId,
        ppk_name: ppkName,
        nilai_pembayaran: nilaiPembayaran,
        sumber_anggaran: sumberAnggaran,
        keterangan,
        supporting_docs: supportingDocs,
        is_edit_mode: Boolean(initialData),
        is_rejected: isRejected,
        catatan_perbaikan: catatanPerbaikan,
      },
      status === "draft" ? "draft" : "menunggu_verifikasi"
    );

    if (!validation.isValid) {
      setFormErrors(validation.errors);

      // Auto-focus atau scroll ke error pertama
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (!initialData && nomorSurat.trim()) {
      const normalizedNomor = nomorSurat.trim().toLowerCase();
      try {
        const checkRes = await sipanduApi.getDocuments({ search: nomorSurat.trim(), limit: 20 });
        const existingList = Array.isArray(checkRes?.data)
          ? checkRes.data
          : Array.isArray(checkRes?.data?.documents)
            ? checkRes.data.documents
            : [];
        const isDuplicateNomor = existingList.some(
          (d: any) => String(d.nomor_surat || "").trim().toLowerCase() === normalizedNomor
        );
        if (isDuplicateNomor) {
          setFormErrors({
            nomor_surat: `Nomor Surat / Nomor Dokumen "${nomorSurat.trim()}" sudah terdaftar di database!`,
          });
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
      } catch (e) {}
    }

    setFormErrors({});

    const formData = new FormData();
    if (currentUser?.id) {
      formData.append("created_by_id", String(currentUser.id));
    }
    formData.append("sumber_anggaran", sumberAnggaran.trim());
    if (verifikatorId) {
      formData.append("verifikator_id", verifikatorId);
      const selectedVerif = verifikatorOptions.find((v) => v.value === verifikatorId);
      if (selectedVerif) {
        formData.append("verifikator_name", selectedVerif.label);
      }
    }
    formData.append("nomor_surat", nomorSurat.trim());
    const matchedJenisDok = rawJenisDokumenList.find(
      (j: any) => String(j.nama || "").trim().toLowerCase() === jenisDokumen.trim().toLowerCase()
    );
    const matchedKategori = rawKategoriList.find(
      (k: any) => String(k.nama || "").trim().toLowerCase() === (kategoriPengadaan || "").trim().toLowerCase()
    );
    const matchedTagihan = rawJenisPembayaranList.find(
      (p: any) => String(p.nama || "").trim().toLowerCase() === jenisTagihan.trim().toLowerCase()
    );

    formData.append("jenis_dokumen", jenisDokumen.trim());
    if (matchedJenisDok?.id) formData.append("jenis_dokumen_id", String(matchedJenisDok.id));
    formData.append("jenis_tagihan", jenisTagihan.trim());
    if (matchedTagihan?.id) formData.append("jenis_tagihan_id", String(matchedTagihan.id));
    formData.append("kategori_pengadaan", (kategoriPengadaan || "Pengadaan Barang / Jasa").trim());
    formData.append("kategori", (kategoriPengadaan || jenisDokumen || "Pengadaan Barang / Jasa").trim());
    if (matchedKategori?.id) formData.append("kategori_id", String(matchedKategori.id));
    formData.append("perihal", perihal.trim());
    formData.append("tanggal_dokumen", tanggalDokumen || "");
    formData.append("tanggal_diterima", tanggalDiterima);
    formData.append("pihak_eksternal", pihakEksternal.trim());
    formData.append("unit_kerja", unitPpk.trim());
    formData.append("ppk_name", ppkName.trim());
    formData.append("nilai_pembayaran", getCleanNumber(nilaiPembayaran));
    formData.append("keterangan", keterangan.trim());
    formData.append("catatan_perbaikan", catatanPerbaikan.trim());
    formData.append("status", status);

    // Kirim data update untuk dokumen pendukung yang sudah ada di database (sesuai id attachment)
    const existingAttachments = supportingDocs
      .filter((d) => Boolean(d.existing_attachment_id))
      .map((d) => {
        const dynamicParams = d.params || d.metadata || {};
        return {
          id: d.existing_attachment_id,
          document_type: d.jenis_dokumen.trim() || "Dokumen Pendukung",
          nomor_dokumen: d.nomor_dokumen.trim() || "-",
          tanggal_dokumen: d.tanggal || null,
          nilai_pembayaran: Number(d.nilai_pembayaran) || 0,
          uraian: d.uraian || "",
          nama_perusahaan: d.nama_perusahaan || "",
          params: dynamicParams,
          metadata: dynamicParams,
        };
      });
    formData.append("existing_attachments", JSON.stringify(existingAttachments));

    // Kirim berkas baru jika user memilih/mengupload file baru
    const attachmentMeta: any[] = [];
    supportingDocs.forEach((doc) => {
      if (doc.file && doc.verification_status !== "approved") {
        formData.append("files", doc.file);
        const dynamicParams = doc.params || doc.metadata || {};
        attachmentMeta.push({
          replace_attachment_id: doc.existing_attachment_id || undefined,
          document_type: doc.jenis_dokumen.trim() || "Dokumen Pendukung",
          nomor_dokumen: doc.nomor_dokumen.trim() || "-",
          tanggal_dokumen: doc.tanggal || null,
          nilai_pembayaran: Number(doc.nilai_pembayaran) || 0,
          uraian: doc.uraian || "",
          nama_perusahaan: doc.nama_perusahaan || "",
          params: dynamicParams,
          metadata: dynamicParams,
        });
      }
    });

    formData.append("attachment_meta", JSON.stringify(attachmentMeta));

    const success = await onSubmit(formData);
    if (success) {
      if (!initialData) {
        resetForm();
      }
    }
  };

  return (
    <div className="w-full space-y-6 pb-12 font-sans">

      {/* HEADER FORM UTAMA (Title & Tombol Aksi) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg md:text-xl font-black text-slate-900 tracking-tight">
              {initialData
                ? initialData.status === "dikembalikan" || initialData.status === "ditolak"
                  ? "Revisi Data Dokumen Pembayaran"
                  : "Edit Data Dokumen Pembayaran"
                : "Pendaftaran & Input Dokumen Pembayaran"}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {initialData
              ? initialData.status === "dikembalikan" || initialData.status === "ditolak"
                ? `Perbaiki dan lengkapi catatan revisi berkas pembayaran untuk nomor surat ${initialData.nomor_surat}.`
                : `Perbarui informasi dan dokumen pendukung untuk nomor surat ${initialData.nomor_surat}.`
              : "Lengkapi data berkas pembayaran atau cukup upload berkas pendukung untuk diekstrak otomatis oleh VeriText."}
          </p>
        </div>

        {!initialData && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs transition cursor-pointer shadow-2xs"
              title="Kosongkan semua input formulir"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              <span>Reset Form</span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 md:p-8">
        <div className="pb-4 mb-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-extrabold text-slate-800 text-sm md:text-base tracking-tight">
              Data Dokumen
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Silakan unggah dokumen pengajuan pembayaran sebagai persyaratan administrasi dan proses verifikasi.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Nomor Surat / Nomor Dokumen <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              readOnly
              placeholder="Nomor Dokumen"
              value={nomorSurat}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-100 text-slate-600 cursor-not-allowed placeholder:text-slate-400 focus:outline-none font-medium transition ${formErrors.nomor_surat
                ? "border-red-400 bg-red-50/20"
                : "border-slate-200/90"
                }`}
            />
            {formErrors.nomor_surat && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.nomor_surat}
              </p>
            )}
          </div>

          {/* Jenis Dokumen: SelectSearch (Wajib dipilih lebih dahulu) */}
          <SelectSearch
            label="Jenis Dokumen"
            required
            placeholder="Pilih atau cari jenis dokumen..."
            searchPlaceholder="Ketik jenis dokumen..."
            value={jenisDokumen}
            onChange={(val) => {
              setJenisDokumen(val);
              if (formErrors.jenis_dokumen) {
                setFormErrors((prev) => ({ ...prev, jenis_dokumen: undefined }));
              }
            }}
            options={jenisDokumenOptions.map((opt) => ({
              label: opt,
              value: opt,
            }))}
            onSearch={(q) => {
              sipanduApi.getMasterJenisDokumen({ search: q }).then((res) => {
                if (res.success && res.data) {
                  const active = res.data.filter((i: any) => i.is_active !== false);
                  setRawJenisDokumenList(active);
                  setJenisDokumenOptions(active.map((i: any) => i.nama));
                }
              }).catch(() => { });
            }}
            error={formErrors.jenis_dokumen}
          />

          {/* Kategori: Terkunci/Disabled jika Jenis Dokumen belum dipilih */}
          <SelectSearch
            label="Kategori"
            required
            disabled={!jenisDokumen}
            placeholder={
              !jenisDokumen
                ? "Pilih jenis dokumen dahulu..."
                : "Pilih atau cari kategori..."
            }
            searchPlaceholder="Ketik nama kategori..."
            value={kategoriPengadaan}
            onChange={(val) => {
              setKategoriPengadaan(val);
              if (formErrors.kategori_pengadaan) {
                setFormErrors((prev) => ({ ...prev, kategori_pengadaan: undefined }));
              }
            }}
            options={availableKategoriOptions.map((opt) => ({
              label: opt,
              value: opt,
            }))}
            onSearch={(q) => {
              sipanduApi.getMasterKategori({ search: q }).then((res) => {
                if (res.success && res.data) {
                  setRawKategoriList(res.data.filter((i: any) => i.is_active !== false));
                }
              }).catch(() => { });
            }}
            error={formErrors.kategori_pengadaan}
            emptyMessage={
              !jenisDokumen
                ? "Silakan pilih jenis dokumen terlebih dahulu"
                : "Tidak ada kategori untuk jenis dokumen ini"
            }
          />

          {/* Jenis Pembayaran: Terkunci/Disabled jika Kategori belum dipilih */}
          <SelectSearch
            label="Jenis Pembayaran"
            required
            disabled={!kategoriPengadaan}
            placeholder={
              !kategoriPengadaan
                ? "Pilih kategori dahulu..."
                : "Pilih atau cari jenis pembayaran..."
            }
            searchPlaceholder="Ketik nama jenis pembayaran..."
            value={jenisTagihan}
            onChange={(val) => {
              setJenisTagihan(val);
              if (formErrors.jenis_tagihan) {
                setFormErrors((prev) => ({ ...prev, jenis_tagihan: undefined }));
              }
            }}
            options={availableJenisPembayaranOptions.map((opt) => ({
              label: opt,
              value: opt,
            }))}
            onSearch={(q) => {
              sipanduApi.getMasterJenisPembayaran({ search: q }).then((res) => {
                if (res.success && res.data) {
                  setRawJenisPembayaranList(res.data.filter((i: any) => i.is_active !== false));
                }
              }).catch(() => { });
            }}
            error={formErrors.jenis_tagihan}
            emptyMessage={
              !kategoriPengadaan
                ? "Silakan pilih kategori terlebih dahulu"
                : "Tidak ada jenis pembayaran untuk kategori ini"
            }
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs mt-5">

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Perihal <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Contoh: Pengadaan Perangkat IT Biro Keuangan TA 2027"
              value={perihal}
              onChange={(e) => {
                setPerihal(e.target.value);
                if (formErrors.perihal) setFormErrors((prev) => ({ ...prev, perihal: undefined }));
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-white placeholder:text-slate-400 focus:outline-none focus:ring-1 font-medium transition ${formErrors.perihal
                ? "border-red-400 focus:border-red-500 focus:ring-red-400 bg-red-50/20"
                : "border-slate-200/90 focus:border-blue-500 focus:ring-blue-500"
                }`}
            />
            {formErrors.perihal && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.perihal}
              </p>
            )}
          </div>

          {/* Baris 2 */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Tanggal Dokumen <span className="text-red-500">*</span>
            </label>
            <DatePicker
              value={tanggalDokumen}
              onChange={(dateStr) => {
                setTanggalDokumen(dateStr);
                if (formErrors.tanggal_dokumen) setFormErrors((prev) => ({ ...prev, tanggal_dokumen: undefined }));
              }}
              placeholder="Pilih tanggal dokumen..."
              hasError={Boolean(formErrors.tanggal_dokumen)}
            />
            {formErrors.tanggal_dokumen && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.tanggal_dokumen}
              </p>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Tanggal Diterima <span className="text-red-500">*</span>
            </label>
            <DatePicker
              value={tanggalDiterima}
              onChange={(dateStr) => {
                setTanggalDiterima(dateStr);
                if (formErrors.tanggal_diterima) setFormErrors((prev) => ({ ...prev, tanggal_diterima: undefined }));
              }}
              placeholder="Pilih tanggal diterima..."
              hasError={Boolean(formErrors.tanggal_diterima)}
            />
            {formErrors.tanggal_diterima && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.tanggal_diterima}
              </p>
            )}
          </div>

          <div>
            <SelectSearch
              label="Pilih Verifikator"
              required
              placeholder="Pilih atau cari verifikator Biro 01..."
              searchPlaceholder="Ketik nama verifikator..."
              value={verifikatorId}
              onChange={(val) => {
                setVerifikatorId(val);
                if (formErrors.verifikator_id) setFormErrors((prev) => ({ ...prev, verifikator_id: undefined }));
              }}
              options={verifikatorOptions}
              error={(formErrors as any).verifikator_id}
              onSearch={(q) => {
                sipanduApi.getUsers({ role: "biro_01", search: q, limit: 100 }).then((res) => {
                  const list = Array.isArray(res.data) ? res.data : res.data?.users || [];
                  setVerifikatorOptions(
                    list.map((u: any) => ({
                      label: u.full_name || u.name || u.email || `User #${u.id}`,
                      value: String(u.id),
                    }))
                  );
                }).catch(() => { });
              }}
              emptyMessage="Tidak ada user Biro 01 ditemukan"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Pihak Eksternal <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Contoh: PT Sumber Makmur Abadi"
              value={pihakEksternal}
              onChange={(e) => {
                setPihakEksternal(e.target.value);
                if (formErrors.pihak_eksternal) setFormErrors((prev) => ({ ...prev, pihak_eksternal: undefined }));
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-white placeholder:text-slate-400 focus:outline-none focus:ring-1 font-medium transition ${formErrors.pihak_eksternal
                ? "border-red-400 focus:border-red-500 focus:ring-red-400 bg-red-50/20"
                : "border-slate-200/90 focus:border-blue-500 focus:ring-blue-500"
                }`}
            />
            {formErrors.pihak_eksternal && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.pihak_eksternal}
              </p>
            )}
          </div>

          {/* Baris 3 */}
          <div className="relative">
            <label className="block font-bold text-slate-700 mb-1.5">
              Unit / PPK <span className="text-red-500">*</span>
            </label>
            {currentUser?.role === "ppk" ? (
              <input
                type="text"
                readOnly
                value={unitPpk}
                placeholder="Unit kerja PPK..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 bg-slate-100 text-slate-600 cursor-not-allowed font-semibold focus:outline-none"
              />
            ) : (
            <div
              onClick={() => setIsUnitPpkOpen(!isUnitPpkOpen)}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-white cursor-pointer flex items-center justify-between font-medium transition hover:border-slate-300 ${formErrors.unit_kerja
                ? "border-red-400 bg-red-50/20"
                : "border-slate-200/90"
                }`}
            >
              <span className={unitPpk ? "text-slate-900 font-semibold" : "text-slate-400"}>
                {unitPpk || "Pilih atau cari Unit / PPK..."}
              </span>
              <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isUnitPpkOpen ? "rotate-180" : ""}`} />
            </div>
            )}
            {formErrors.unit_kerja && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.unit_kerja}
              </p>
            )}

            {/* Popover Dropdown Searchable Select Unit / PPK */}
            {isUnitPpkOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsUnitPpkOpen(false)}
                />
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white shadow-xl border border-slate-200/90 z-50 p-2 text-xs animate-in fade-in duration-100">
                  <div className="relative mb-2">
                    <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      autoFocus
                      placeholder="Ketik untuk mencari Unit / PPK..."
                      value={unitPpkSearch}
                      onChange={(e) => setUnitPpkSearch(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-blue-500 focus:bg-white font-medium"
                    />
                  </div>

                  <div className="max-h-52 overflow-y-auto space-y-0.5">
                    {filteredUnitKerjaOptions.length === 0 ? (
                      <div className="py-3 text-center text-slate-400 text-[11px]">
                        Tidak ada unit yang cocok.
                        {unitPpkSearch.trim() && (
                          <button
                            type="button"
                            onClick={() => {
                              setUnitPpk(unitPpkSearch.trim());
                              if (formErrors.unit_kerja) setFormErrors((prev) => ({ ...prev, unit_kerja: undefined }));
                              setIsUnitPpkOpen(false);
                              setUnitPpkSearch("");
                            }}
                            className="block mx-auto mt-1 font-bold text-blue-600 hover:underline"
                          >
                            Gunakan "{unitPpkSearch.trim()}"
                          </button>
                        )}
                      </div>
                    ) : (
                      filteredUnitKerjaOptions.map((unit) => (
                        <div
                          key={unit}
                          onClick={() => {
                            setUnitPpk(unit);
                            if (formErrors.unit_kerja) setFormErrors((prev) => ({ ...prev, unit_kerja: undefined }));
                            setIsUnitPpkOpen(false);
                            setUnitPpkSearch("");
                          }}
                          className={`px-3 py-2 rounded-lg cursor-pointer transition flex items-center justify-between font-semibold ${unitPpk === unit
                            ? "bg-blue-50 text-blue-700"
                            : "text-slate-700 hover:bg-slate-100"
                            }`}
                        >
                          <span>{unit}</span>
                          {unitPpk === unit && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Nilai Pembayaran (Rp) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">
                Rp
              </span>
              <input
                type="text"
                placeholder="0"
                value={nilaiPembayaran}
                onChange={(e) => {
                  const formatted = formatRupiahInput(e.target.value);
                  setNilaiPembayaran(formatted);
                  if (formErrors.nilai_pembayaran) setFormErrors((prev) => ({ ...prev, nilai_pembayaran: undefined }));
                }}
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border bg-white font-bold transition focus:outline-none ${formErrors.nilai_pembayaran
                  ? "border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-400 bg-red-50/20 text-slate-900"
                  : "border-slate-200/90 focus:border-blue-500 text-slate-900"
                  }`}
              />
            </div>
            {formErrors.nilai_pembayaran && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.nilai_pembayaran}
              </p>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Sumber Anggaran <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Contoh: DIPA BIN TA 2026 / APBN"
              value={sumberAnggaran}
              onChange={(e) => {
                setSumberAnggaran(e.target.value);
                if (formErrors.sumber_anggaran) setFormErrors((prev) => ({ ...prev, sumber_anggaran: undefined }));
              }}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-white placeholder:text-slate-400 focus:outline-none focus:ring-1 font-medium transition ${formErrors.sumber_anggaran
                ? "border-red-400 focus:border-red-500 focus:ring-red-400 bg-red-50/20"
                : "border-slate-200/90 focus:border-blue-500 focus:ring-blue-500"
                }`}
            />
            {formErrors.sumber_anggaran && (
              <p className="text-[11px] text-red-500 font-semibold mt-1">
                {formErrors.sumber_anggaran}
              </p>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Keterangan
            </label>
            <textarea
              rows={3}
              placeholder="Contoh: Pembayaran termin 1 pengadaan server biro keuangan..."
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200/90 bg-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition font-medium resize-y"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 md:p-8">
        <div className="flex items-center justify-between mb-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-extrabold text-slate-800 text-sm md:text-base tracking-tight">
              Dokumen Pendukung ({supportingDocs.length})
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Tambahkan dokumen apa pun sesuai kebutuhan transaksi — tidak ada jenis dokumen yang diwajibkan. Dokumen terakhir diperbarui -.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddSupportingDoc}
            disabled={extractingDocId !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            Tambah Dokumen
          </button>
        </div>

        {formErrors.supporting_docs && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500 shrink-0"></span>
            <span>{formErrors.supporting_docs}</span>
          </div>
        )}

        <div className="space-y-4 pt-2">
          {supportingDocs.map((item, index) => {
            const isDocApproved = item.verification_status === "approved";
            const isDocRejected = item.verification_status === "rejected";
            return (
            <div
              key={item.id}
              className={`rounded-2xl border p-5 relative transition ${
                isDocApproved
                  ? "border-emerald-200 bg-emerald-50/20"
                  : isDocRejected
                  ? "border-rose-300 bg-rose-50/20"
                  : "border-slate-200/90 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-extrabold text-xs text-slate-800">
                    Dokumen {index + 1}
                  </span>
                  {isDocApproved && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                      Disetujui Biro 01 • Terkunci
                    </span>
                  )}
                  {isDocRejected && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                      Ditolak • Perlu Diperbaiki
                    </span>
                  )}
                </div>

                {!isDocApproved && (
                  <button
                    type="button"
                    disabled={extractingDocId === item.id}
                    onClick={() =>
                      setDeleteConfirmDoc({
                        item,
                        isDb: Boolean(item.existing_file_name || item.existing_file_path),
                        title:
                          masterDokumenOptions.find(
                            (o) =>
                              o.value === String(item.jenis_dokumen || "") ||
                              o.label.trim().toLowerCase() === String(item.jenis_dokumen || "").trim().toLowerCase()
                          )?.label ||
                          item.jenis_dokumen ||
                          `Dokumen ${index + 1}`,
                      })
                    }
                    className="text-slate-400 hover:text-rose-600 transition p-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    title={
                      item.existing_file_name || item.existing_file_path
                        ? "Hapus data dokumen dari database"
                        : "Hapus komponen dokumen ini"
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {isDocRejected && item.verification_note && (
                <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <span className="font-bold">Catatan Penolakan:</span> {item.verification_note}
                </div>
              )}

              <div className="mb-3">
                <SelectSearch
                  label="Judul Dokumen"
                  required
                  disabled={isDocApproved || isDocRejected || extractingDocId === item.id}
                  placeholder="Pilih judul dokumen sesuai Master Data..."
                  searchPlaceholder="Cari judul dokumen..."
                  value={
                    masterDokumenOptions.find(
                      (o) =>
                        o.value === String(item.jenis_dokumen || "") ||
                        o.label.trim().toLowerCase() === String(item.jenis_dokumen || "").trim().toLowerCase()
                    )?.value || item.jenis_dokumen
                  }
                  onChange={(val) => {
                    handleUpdateDocField(item.id, "jenis_dokumen", val);
                    const selectedOpt = masterDokumenOptions.find((o) => o.value === val);
                    const titleText = String(selectedOpt?.label || val || "").trim().toLowerCase();
                    if (titleText.includes("sppbj") && item.nomor_dokumen) {
                      setNomorSurat(item.nomor_dokumen);
                      if (formErrors.nomor_surat) {
                        setFormErrors((prev) => ({ ...prev, nomor_surat: undefined }));
                      }
                    }
                  }}
                  onSearch={fetchMasterDokumenOptions}
                  options={masterDokumenOptions.filter((opt) => {
                    const usedByOther = supportingDocs.some((d) => {
                      if (d.id === item.id || !d.jenis_dokumen) return false;
                      const val = String(d.jenis_dokumen).trim().toLowerCase();
                      return opt.value.toLowerCase() === val || opt.label.trim().toLowerCase() === val;
                    });
                    return !usedByOther;
                  })}
                  error={formErrors.supporting_doc_items?.[item.id]?.jenis_dokumen}
                  emptyMessage="Master dokumen tidak ditemukan"
                />
              </div>

              {/* ANIMASI SCANNER & PLACEHOLDER LOADING VERITEXT CANGGIH & UI/UX MODERN */}
              {extractingDocId === item.id ? (
                <div className="space-y-4 pb-4 animate-in fade-in duration-200">
                  {/* Scanner HUD Alert */}
                  <div className="relative overflow-hidden rounded-2xl border-2 border-blue-500/70 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-4 shadow-xl">
                    <div className="absolute inset-0 bg-gradient-to-b from-blue-500/10 via-transparent to-blue-500/10 pointer-events-none"></div>

                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="relative p-2.5 rounded-xl bg-blue-600/40 border border-blue-400/40 text-cyan-300 shadow-inner">
                          <ScanLine className="h-6 w-6 animate-pulse" />
                          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-xs text-cyan-300 tracking-wider uppercase">
                              VERITEXT OCR ENGINE SCANNING
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-blue-500/30 text-[10px] font-bold text-cyan-200 border border-cyan-400/30">
                              Memproses Metadata Dinamis...
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            Mendeteksi atribut &amp; field di dalam dokumen secara otomatis untuk ditampilkan sebagai form dinamis...
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                        <div className="h-4 w-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-[11px] font-bold text-cyan-300 animate-pulse">Mengekstrak File</span>
                      </div>
                    </div>
                  </div>

                  {/* Placeholder Shimmer Skeleton Loading State */}
                  <div className="rounded-xl border border-blue-100 bg-blue-50/30 p-4 space-y-3 animate-pulse">
                    <div className="flex items-center justify-between">
                      <div className="h-3.5 w-48 bg-slate-200 rounded-md"></div>
                      <div className="h-3.5 w-28 bg-blue-200/60 rounded-md"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <div className="h-3 w-20 bg-slate-200 rounded"></div>
                        <div className="h-8 bg-slate-200/70 rounded-xl"></div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-3 w-28 bg-slate-200 rounded"></div>
                        <div className="h-8 bg-slate-200/70 rounded-xl"></div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-3 w-32 bg-slate-200 rounded"></div>
                        <div className="h-8 bg-slate-200/70 rounded-xl"></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <div className="h-3 w-36 bg-slate-200 rounded"></div>
                        <div className="h-8 bg-slate-200/70 rounded-xl"></div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-3 w-20 bg-slate-200 rounded"></div>
                        <div className="h-8 bg-slate-200/70 rounded-xl"></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="h-8 bg-slate-200/60 rounded-xl"></div>
                      <div className="h-8 bg-slate-200/60 rounded-xl"></div>
                      <div className="h-8 bg-slate-200/60 rounded-xl"></div>
                    </div>
                  </div>
                </div>
              ) : (() => {
                const pdfUrl =
                  pdfPreviewUrls[item.id] ||
                  (item.existing_file_path &&
                  (item.existing_file_path.toLowerCase().endsWith(".pdf") ||
                    item.existing_file_name?.toLowerCase().endsWith(".pdf"))
                    ? `${BACKEND_URL}${item.existing_file_path}`
                    : null);

                const isInlinePreviewOpen = previewOpenMap[item.id] ?? Boolean(pdfUrl);
                const hasParams = Boolean(item.params && Object.keys(item.params).length > 0);

                return (
                  <div className="space-y-3.5 pb-4">
                    {/* Header Bar Additional Data & Kontrol Preview PDF */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-blue-600" />
                          <span>Additional Data</span>
                        </span>

                        {hasParams && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            {Object.keys(item.params!).length} Field Terdeteksi Otomatis
                          </span>
                        )}
                      </div>

                      {pdfUrl && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleInlinePreview(item.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold transition shadow-2xs cursor-pointer ${
                              isInlinePreviewOpen
                                ? "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                                : "bg-blue-600 border-blue-600 text-white hover:bg-blue-700"
                            }`}
                            title={isInlinePreviewOpen ? "Sembunyikan Preview PDF" : "Tampilkan Preview PDF"}
                          >
                            {isInlinePreviewOpen ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Sembunyikan PDF</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>Preview PDF</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setFullscreenPreview({
                                url: pdfUrl,
                                title: item.file?.name || item.existing_file_name || "Preview Dokumen PDF",
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-2xs cursor-pointer"
                            title="Buka Preview PDF Layar Penuh"
                          >
                            <Maximize2 className="h-3.5 w-3.5 text-slate-500" />
                            <span className="hidden sm:inline">Layar Penuh</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Konten Split View / Full-width View */}
                    {pdfUrl && isInlinePreviewOpen ? (
                      /* SPLIT VIEW: PREVIEW PDF DI KIRI & ADDITIONAL DATA DI KANAN */
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-1">
                        {/* Kolom Kiri (6 cols): Viewer PDF */}
                        <div className="lg:col-span-6 rounded-2xl border border-slate-700 bg-slate-900 overflow-hidden shadow-md flex flex-col min-h-[520px]">
                          {/* Header Viewer */}
                          <div className="px-3.5 py-2.5 bg-slate-950 text-slate-200 text-xs flex items-center justify-between border-b border-slate-800 shrink-0">
                            <div className="flex items-center gap-2 truncate pr-2">
                              <FileText className="h-4 w-4 text-rose-400 shrink-0" />
                              <span
                                className="font-bold truncate text-[11px] max-w-[200px]"
                                title={item.file?.name || item.existing_file_name || "Dokumen PDF"}
                              >
                                {item.file?.name || item.existing_file_name || "Dokumen PDF"}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <a
                                href={pdfUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[10px] font-semibold transition"
                                title="Buka di tab baru"
                              >
                                <ExternalLink className="h-3 w-3" />
                                <span>Tab Baru</span>
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  setFullscreenPreview({
                                    url: pdfUrl,
                                    title: item.file?.name || item.existing_file_name || "Preview Dokumen PDF",
                                  })
                                }
                                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                                title="Perbesar / Layar Penuh"
                              >
                                <Maximize2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          {/* Iframe PDF */}
                          <div className="relative bg-slate-800 flex-1 flex flex-col min-h-[480px]">
                            <iframe
                              src={pdfUrl}
                              title={item.file?.name || item.existing_file_name || "Preview PDF"}
                              className="w-full h-full min-h-[480px] flex-1 border-0 bg-white"
                            />
                          </div>
                        </div>

                        {/* Kolom Kanan (6 cols): Additional Data Input Fields */}
                        <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4">
                          <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200/80">
                            <div>
                              <h4 className="font-black text-slate-800 text-xs">
                                Field Additional Data
                              </h4>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                Verifikasi dan sesuaikan field data dengan dokumen PDF di sebelah kiri.
                              </p>
                            </div>
                            {hasParams && (
                              <span className="text-[10px] font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                                {Object.keys(item.params!).filter((k) => k.toLowerCase() !== "judul dokumen").length} Fields
                              </span>
                            )}
                          </div>

                          {hasParams ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs overflow-y-auto max-h-[470px] pr-1">
                              {Object.entries(item.params!)
                                .filter(([paramKey]) => paramKey.toLowerCase() !== "judul dokumen")
                                .map(([paramKey, paramValue]) => {
                                const isLongValue = String(paramValue || "").length > 40;
                                return (
                                  <div
                                    key={paramKey}
                                    className={isLongValue ? "sm:col-span-2" : ""}
                                  >
                                    <div className="flex items-center justify-between mb-1">
                                      <label
                                        className="block font-bold text-[11px] text-slate-700 truncate"
                                        title={paramKey}
                                      >
                                        {paramKey}
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveDynamicParam(item.id, paramKey)}
                                        className="text-[10px] text-slate-400 hover:text-rose-500 font-semibold transition cursor-pointer"
                                        title={`Hapus field ${paramKey}`}
                                      >
                                        Hapus
                                      </button>
                                    </div>
                                    {isLongValue ? (
                                      <textarea
                                        rows={paramKey === "Markdown" ? 16 : 3}
                                        readOnly
                                        value={paramValue || ""}
                                        placeholder={`Masukkan ${paramKey}...`}
                                        className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-100/80 text-slate-600 cursor-not-allowed placeholder:text-slate-400 focus:outline-none font-medium shadow-2xs resize-y"
                                      />
                                    ) : (
                                      <input
                                        type="text"
                                        readOnly
                                        value={paramValue || ""}
                                        placeholder={`Masukkan ${paramKey}...`}
                                        className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-100/80 text-slate-600 cursor-not-allowed placeholder:text-slate-400 focus:outline-none font-medium shadow-2xs"
                                      />
                                    )}
                                  </div>
                                );
                              })}
                              {Array.isArray((item as any).tables) && (item as any).tables.length > 0 && (
                                <div className="sm:col-span-2 space-y-3 mt-2">
                                  {(item as any).tables.map((tbl: any, tIdx: number) => {
                                    const headers: string[] = tbl?.headers || tbl?.columns || [];
                                    const rows: any[] = tbl?.rows || tbl?.data || (Array.isArray(tbl) ? tbl : []);
                                    if (!Array.isArray(rows) || rows.length === 0) return null;
                                    return (
                                      <div key={tIdx} className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                                        <table className="w-full text-left text-[11px] border-collapse">
                                          {headers.length > 0 && (
                                            <thead>
                                              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold">
                                                {headers.map((h, hIdx) => (
                                                  <th key={hIdx} className="px-2.5 py-2 whitespace-nowrap border-r last:border-r-0 border-slate-200">
                                                    {h}
                                                  </th>
                                                ))}
                                              </tr>
                                            </thead>
                                          )}
                                          <tbody className="divide-y divide-slate-100">
                                            {rows.map((row: any, rIdx: number) => {
                                              const cells = Array.isArray(row) ? row : Object.values(row || {});
                                              return (
                                                <tr key={rIdx} className="hover:bg-slate-50/50">
                                                  {cells.map((cell: any, cIdx: number) => (
                                                    <td key={cIdx} className="p-1 border-r last:border-r-0 border-slate-200">
                                                      <input
                                                        type="text"
                                                        defaultValue={String(cell ?? "")}
                                                        className="w-full min-w-[70px] px-2 py-1 text-[11px] rounded-lg border border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none bg-transparent focus:bg-white font-medium text-slate-800"
                                                      />
                                                    </td>
                                                  ))}
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 text-xs">
                              <Sparkles className="h-8 w-8 text-slate-300 mb-2" />
                              <p className="font-semibold text-slate-600">Belum ada field metadata dinamis.</p>
                              <p className="text-[11px] text-slate-400 mt-1">
                                Data akan otomatis diekstrak saat berkas diunggah.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* FULL-WIDTH VIEW: JIKA PREVIEW DISEMBUNYIKAN / BELUM ADA PDF */
                      <div className="space-y-3">

                        {hasParams ? (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                            {Object.entries(item.params!)
                              .filter(([paramKey]) => paramKey.toLowerCase() !== "judul dokumen")
                              .map(([paramKey, paramValue]) => {
                              const isLongValue = String(paramValue || "").length > 55;
                              return (
                                <div
                                  key={paramKey}
                                  className={isLongValue ? "md:col-span-3" : ""}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="block font-bold text-slate-700 truncate" title={paramKey}>
                                      {paramKey}
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDynamicParam(item.id, paramKey)}
                                      className="text-[10px] text-slate-400 hover:text-rose-500 font-semibold transition cursor-pointer"
                                      title={`Hapus field ${paramKey}`}
                                    >
                                      Hapus
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    readOnly
                                    value={paramValue || ""}
                                    placeholder={`Masukkan ${paramKey}...`}
                                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100/80 text-slate-600 cursor-not-allowed placeholder:text-slate-400 focus:outline-none font-medium"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-500 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-blue-500 shrink-0" />
                              <span>
                                Unggah berkas (<strong>PDF / Word</strong>, maks. <strong>10 MB</strong>) agar sistem mengekstrak field input secara <strong>dinamis</strong> sesuai isi metadata berkas tersebut.
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Upload File Button & Info Berkas yang sudah ada */}
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border bg-white text-slate-700 text-xs font-bold transition shadow-2xs ${(extractingDocId === item.id || isDocApproved) ? "opacity-50 cursor-not-allowed pointer-events-none" : "hover:bg-slate-50 cursor-pointer"} ${formErrors.supporting_doc_items?.[item.id]?.file
                    ? "border-red-400 bg-red-50/30 text-red-700"
                    : "border-slate-200"
                    }`}>
                    <Upload className="h-4 w-4 text-slate-500" />
                    <span>{item.existing_file_name ? "Ganti File Berkas" : "Upload File *"}</span>
                    <input
                      type="file"
                      disabled={extractingDocId === item.id || isDocApproved}
                      accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileChangeWithVeriText(item.id, e.target.files[0]);
                        }
                      }}
                    />
                  </label>

                  {item.file ? (
                    <div className="flex items-center gap-2 text-xs text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200/70">
                      <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                      <span className="font-semibold truncate max-w-xs">{item.file.name}</span>
                      <span className="text-[10px] text-blue-500">
                        ({(item.file.size / 1024).toFixed(1)} KB)
                      </span>
                      {pdfPreviewUrls[item.id] && (
                        <button
                          type="button"
                          disabled={extractingDocId === item.id}
                          onClick={() =>
                            setFullscreenPreview({
                              url: pdfPreviewUrls[item.id],
                              title: item.file?.name || "Preview Dokumen PDF",
                            })
                          }
                          className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
                          title="Buka Preview PDF Layar Penuh"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Preview PDF</span>
                        </button>
                      )}
                    </div>
                  ) : item.existing_file_name ? (
                    <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200/80">
                      <FileText className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold truncate max-w-xs">{item.existing_file_name}</span>
                      {(pdfPreviewUrls[item.id] || (item.existing_file_path && (item.existing_file_path.toLowerCase().endsWith(".pdf") || item.existing_file_name?.toLowerCase().endsWith(".pdf")))) && (
                        <button
                          type="button"
                          disabled={extractingDocId === item.id}
                          onClick={() =>
                            setFullscreenPreview({
                              url: pdfPreviewUrls[item.id] || `${BACKEND_URL}${item.existing_file_path}`,
                              title: item.existing_file_name || "Preview Dokumen PDF",
                            })
                          }
                          className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold shadow-2xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-emerald-600"
                          title="Buka Preview PDF Layar Penuh"
                        >
                          <Eye className="h-3 w-3" />
                          <span>Preview PDF</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Belum ada file dipilih</span>
                  )}
                </div>

                {formErrors.supporting_doc_items?.[item.id]?.file && (
                  <p className="text-[10px] text-red-500 font-semibold mt-1.5">
                    {formErrors.supporting_doc_items[item.id].file}
                  </p>
                )}
              </div>
            </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="text-xs">
          {uploadedFilesCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl font-bold">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {uploadedFilesCount} berkas dokumen pendukung terunggah
            </span>
          ) : (
            <span className="text-slate-400 font-medium">
              Belum ada berkas pendukung diunggah
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!initialData && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs transition cursor-pointer shadow-2xs"
              title="Kosongkan semua input formulir"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              <span>Reset Form</span>
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition cursor-pointer"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={isSaveDisabled}
            onClick={() => handleSubmitForm("draft")}
            className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs transition shadow-md ${isSaveDisabled
              ? "bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none"
              : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 cursor-pointer"
              }`}
            title="Simpan dokumen pembayaran">
            <CheckCircle2 className="h-4 w-4" />
            <span>Simpan</span>
          </button>
        </div>
      </div>

      {/* MODAL FULLSCREEN PREVIEW PDF DENGAN REACT PORTAL & Z-INDEX MAKSIMAL */}
      {mounted &&
        fullscreenPreview &&
        createPortal(
          <div
            className="fixed inset-0 z-[999999] w-screen h-screen bg-slate-950 flex flex-col overflow-hidden animate-in fade-in duration-150 select-none"
            role="dialog"
            aria-modal="true"
          >
            {/* Header Toolbar Fullscreen */}
            <div className="w-full px-5 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0 shadow-lg">
              <div className="flex items-center gap-3 truncate pr-4">
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="truncate">
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm truncate max-w-xl text-slate-100">
                      {fullscreenPreview.title}
                    </h3>
                    <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 font-bold text-[10px]">
                      Fullscreen Preview
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                    <span>Dokumen Pendukung Pembayaran</span>
                    <span className="text-slate-600">•</span>
                    <span className="text-slate-400 hidden sm:inline">
                      Tekan <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-slate-300">Esc</kbd> untuk menutup
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={fullscreenPreview.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer shadow-xs"
                  title="Buka dokumen di tab peramban baru"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Tab Baru</span>
                </a>

                <a
                  href={fullscreenPreview.url}
                  download={fullscreenPreview.title}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer shadow-xs"
                  title="Unduh berkas PDF"
                >
                  <FileDown className="h-3.5 w-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Unduh</span>
                </a>

                <button
                  type="button"
                  onClick={() => setFullscreenPreview(null)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/30 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                  title="Tutup Preview Layar Penuh (Esc)"
                >
                  <X className="h-4 w-4" />
                  <span>Tutup</span>
                </button>
              </div>
            </div>

            {/* True Fullscreen Iframe Viewer */}
            <div className="flex-1 w-full h-full bg-slate-900 p-0 overflow-hidden">
              <iframe
                src={fullscreenPreview.url}
                title={fullscreenPreview.title}
                className="w-full h-full border-0 bg-white"
              />
            </div>
          </div>,
          document.body
        )}

      <AlertDialog
        isOpen={Boolean(docToDeleteItem)}
        title="Hapus Dokumen Pendukung dari Database"
        description={`Berkas "${docToDeleteItem?.jenis_dokumen || "Dokumen Pendukung"}${docToDeleteItem?.nomor_dokumen ? ` (${docToDeleteItem.nomor_dokumen})` : ""}" telah tersimpan di database. Apakah Anda yakin ingin menghapus berkas ini secara permanen dari database?`}
        confirmText={isDeletingFromDb ? "Menghapus..." : "Ya, Hapus Permanen"}
        cancelText="Batal"
        variant="danger"
        onConfirm={confirmDeleteSupportingDoc}
        onCancel={() => setDocToDeleteItem(null)}
      />

      <AlertDialog
        isOpen={validationAlert.isOpen}
        title={validationAlert.title}
        description={validationAlert.description}
        confirmText="Saya Mengerti"
        cancelText="Tutup"
        variant="warning"
        onConfirm={() => setValidationAlert((prev) => ({ ...prev, isOpen: false }))}
        onCancel={() => setValidationAlert((prev) => ({ ...prev, isOpen: false }))}
      />
      {deleteConfirmDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setDeleteConfirmDoc(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-black text-slate-900">
              {deleteConfirmDoc.isDb ? "Hapus Data dari Database?" : "Hapus Komponen Dokumen?"}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {deleteConfirmDoc.isDb
                ? `Dokumen "${deleteConfirmDoc.title}" sudah tersimpan di database. Jika dihapus, data dokumen ini akan dihapus dari database saat disimpan.`
                : `Komponen dokumen "${deleteConfirmDoc.title}" belum tersimpan di database dan hanya akan dihapus dari form ini.`}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmDoc(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  requestRemoveSupportingDoc(deleteConfirmDoc.item);
                  setDeleteConfirmDoc(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
              >
                {deleteConfirmDoc.isDb ? "Hapus Data" : "Hapus Komponen"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
