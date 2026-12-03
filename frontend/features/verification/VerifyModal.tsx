import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  XCircle,
  CheckCircle2,
  Save,
  Clock,
  ArrowRight,
  Check,
  Calendar,
  FileText,
  KeyRound,
  FileCheck2,
  AlertTriangle,
  Lock
} from "lucide-react";
import { PaymentDocument } from "@/types/sipandu.types";
import { verifyDocumentSchema } from "@/schemas/document.schema";
import { sipanduApi } from "@/services/api.service";
import { getOfficialDocHtml } from "@/lib/officialDocPdf";

interface VerifyModalProps {
  document: PaymentDocument;
  onClose: () => void;
  onVerify: (action: "approve" | "reject", message: string, passphrase?: string) => Promise<boolean | void>;
  onAdvanceStage: (stage: string, label: string, note?: string) => Promise<boolean | void>;
  loading: boolean;
}

export const VerifyModal: React.FC<VerifyModalProps> = ({
  document: initialDoc,
  onClose,
  onVerify,
  onAdvanceStage,
  loading,
}) => {
  // Simpan state dokumen lokal agar perubahan tahapan langsung terupdate seketika tanpa perlu tutup/buka modal
  const [currentDoc, setCurrentDoc] = useState<PaymentDocument>(initialDoc);

  // Sync state lokal jika props berubah
  useEffect(() => {
    setCurrentDoc(initialDoc);
  }, [initialDoc]);

  // Cek apakah dokumen sudah pernah disetujui atau berada di tahapan setelah disetujui
  const isAlreadyApproved = [
    "lengkap_valid",
    "sedang_diproses",
    "pengajuan_kppn",
    "menunggu_pencairan",
    "dana_cair",
    "siap_digunakan",
  ].includes(currentDoc.status);

  // State untuk Verifikasi Awal (Sebelum Disetujui)
  const [verifyAction, setVerifyAction] = useState<"approve" | "reject">("approve");
  const [selectedDetailAttIdx, setSelectedDetailAttIdx] = useState(0);
  const [selectedOfficialType, setSelectedOfficialType] = useState<"BAST" | "BAP" | "BAPP" | null>(null);
  const [officialPreviewHtml, setOfficialPreviewHtml] = useState<string>("");
  const [officialPreviewPdfUrl, setOfficialPreviewPdfUrl] = useState<string>("");
  const [docDecisions, setDocDecisions] = useState<Record<string, "approve" | "reject">>({});
  const [docRejectNotes, setDocRejectNotes] = useState<Record<string, string>>({});
  const [verifyMessage, setVerifyMessage] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [showPassphraseModal, setShowPassphraseModal] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  // Relasi Master Data Jenis Tagihan -> Kategori -> Jenis Dokumen Checklist
  const [requiredDocs, setRequiredDocs] = useState<string[]>([]);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [loadingMaster, setLoadingMaster] = useState(false);
  const [matchedTagihan, setMatchedTagihan] = useState<string>("");
  const [matchedKategori, setMatchedKategori] = useState<string>("");

  useEffect(() => {
    let isMounted = true;
    async function loadRequiredDocs() {
      if (isAlreadyApproved) return;
      try {
        setLoadingMaster(true);
        const [tagihanRes, kategoriRes, masterDokumenRes] = await Promise.all([
          sipanduApi.getMasterJenisTagihan(),
          sipanduApi.getMasterKategori({ limit: 100 }),
          sipanduApi.getMasterDokumen({ limit: 100 }),
        ]);

        const tagihanList: any[] = tagihanRes?.data || [];
        const kategoriList: any[] = kategoriRes?.data || [];
        const masterDokumenList: any[] = masterDokumenRes?.data || [];

        const docJenisTagihan = (currentDoc.jenis_tagihan || "").trim();
        const docKategori = (currentDoc.kategori || "").trim();

        let targetKategoriNames: string[] = [];
        let foundTagihanName = docJenisTagihan;

        // 1. Cari berdasarkan jenis_tagihan dokumen jika ada
        if (docJenisTagihan) {
          const matchTagihan = tagihanList.find(
            (t) => t.nama.toLowerCase().trim() === docJenisTagihan.toLowerCase()
          );
          if (matchTagihan && matchTagihan.kategori) {
            foundTagihanName = matchTagihan.nama;
            targetKategoriNames = matchTagihan.kategori
              .split(",")
              .map((k: string) => k.trim())
              .filter(Boolean);
          }
        }

        // 2. Jika kategori belum didapat, fallback gunakan doc.kategori langsung
        if (targetKategoriNames.length === 0 && docKategori) {
          targetKategoriNames = [docKategori];
        }

        // 3. Ambil dari Master Data Dokumen (master_dokumen)
        const docNameSet = new Set<string>();
        masterDokumenList.forEach((d) => {
          const docName = (d.nama || d.nama_dokumen || d.judul || "").trim();
          if (docName) {
            docNameSet.add(docName);
          }
        });

        // 4. Fallback default dokumen jika set kosong
        if (docNameSet.size === 0) {
          kategoriList.forEach((k) => {
            if (
              docKategori &&
              k.nama.toLowerCase().includes(docKategori.toLowerCase().slice(0, 5))
            ) {
              (k.jenis_dokumen || "")
                .split(",")
                .map((d: string) => d.trim())
                .filter(Boolean)
                .forEach((d: string) => docNameSet.add(d));
            }
          });
        }

        if (docNameSet.size === 0) {
          ["Kuitansi / Bukti Pembelian", "Berita Acara Pembayaran (BAP)", "Berita Acara Serah Terima (BAST)", "Faktur Pajak & SSP"].forEach(
            (d) => docNameSet.add(d)
          );
        }

        const docList = Array.from(docNameSet);
        if (isMounted) {
          setRequiredDocs(docList);
          setMatchedTagihan(foundTagihanName || docJenisTagihan || "-");
          setMatchedKategori(targetKategoriNames.join(", ") || docKategori || "-");

          // Inisialisasi checklist: otomatis centang dokumen yang sudah dikirim/diupload
          const initialChecks: Record<string, boolean> = {};
          docList.forEach((d) => {
            const docLower = d.toLowerCase();
            const isAttSent = (currentDoc.attachments || []).some((att: any) => {
              const dt = (att.document_type || "").toLowerCase();
              const fn = (att.file_name || "").toLowerCase();
              return (
                (dt && (docLower.includes(dt) || dt.includes(docLower))) ||
                (docLower.includes("sppbj") && (dt.includes("sppbj") || fn.includes("sppbj"))) ||
                (docLower.includes("invoice") && (dt.includes("invoice") || fn.includes("invoice"))) ||
                (docLower.includes("faktur") && (dt.includes("faktur") || fn.includes("faktur"))) ||
                (docLower.includes("kuitansi") && (dt.includes("kuitansi") || dt.includes("kwitansi") || fn.includes("kuitansi") || fn.includes("kwitansi")))
              );
            });
            const isOfficialSent =
              (docLower.includes("bast") && Boolean(currentDoc.bast_generated)) ||
              ((docLower.includes("bap") && !docLower.includes("bapp")) && Boolean(currentDoc.bap_generated)) ||
              (docLower.includes("bapp") && Boolean(currentDoc.bapp_generated));
            initialChecks[d] = isAttSent || isOfficialSent;
          });
          setCheckedDocs(initialChecks);
          setVerifyAction("approve");
        }
      } catch (err) {
        console.error("Gagal memuat master kelengkapan dokumen:", err);
      } finally {
        if (isMounted) setLoadingMaster(false);
      }
    }

    loadRequiredDocs();
    return () => {
      isMounted = false;
    };
  }, [currentDoc.id, currentDoc.jenis_tagihan, currentDoc.kategori, isAlreadyApproved]);

  // Handle perubahan checkbox item jenis dokumen
  const handleToggleDocCheck = (docName: string) => {
    setCheckedDocs((prev) => ({ ...prev, [docName]: !prev[docName] }));
  };

  // Handle Check All / Uncheck All seluruh dokumen
  const isAllChecked = requiredDocs.length > 0 && requiredDocs.every((d) => checkedDocs[d] === true);

  const handleToggleAllDocs = () => {
    const nextState = !isAllChecked;
    const newChecked: Record<string, boolean> = {};
    requiredDocs.forEach((d) => {
      newChecked[d] = nextState;
    });
    setCheckedDocs(newChecked);
  };

  // State form untuk tahapan alur pembayaran (Tanggal & Catatan dapat diinput/diedit oleh user)
  const todayStr = new Date().toISOString().split("T")[0];
  const [stageDate, setStageDate] = useState<string>(todayStr);
  const [stageNote, setStageNote] = useState<string>("");

  // Submit Verifikasi Awal (Setujui / Kembalikan)
  const handleInitialClick = async () => {
    setFieldError(null);
    await executeVerification("VERIFIED");
  };

  const executeVerification = async (passphraseToUse: string) => {
    const enteredPassphrase = (passphraseToUse || passphrase || "VERIFIED").trim();

    const uncheckeds = requiredDocs.filter((d) => !checkedDocs[d]);
    let autoRejectMsg = "";
    if (verifyAction === "reject") {
      let uncompletedPart = "";
      if (uncheckeds.length > 0) {
        const numberedList = uncheckeds.map((doc, i) => `${i + 1}. ${doc}`).join("\n");
        uncompletedPart = `Dokumen ditolak karena kelengkapan berkas belum terpenuhi:\n${numberedList}`;
      }

      const userCustomNote = verifyMessage.trim();
      if (uncompletedPart && userCustomNote) {
        autoRejectMsg = `${uncompletedPart}\n\nCatatan Tambahan Verifikator:\n${userCustomNote}`;
      } else if (uncompletedPart) {
        autoRejectMsg = uncompletedPart;
      } else {
        autoRejectMsg = userCustomNote ? `Catatan Tambahan Verifikator:\n${userCustomNote}` : "";
      }
    } else {
      autoRejectMsg = verifyMessage.trim();
    }

    const hasMissingRejectNote = Object.entries(docDecisions).some(
      ([key, decision]) => decision === "reject" && !(docRejectNotes[key] || "").trim()
    );
    if (hasMissingRejectNote) {
      setFieldError("Komentar penolakan wajib diisi untuk setiap dokumen yang ditolak.");
      return;
    }

    const validation = verifyDocumentSchema.validate({
      action: verifyAction,
      pesan: autoRejectMsg,
    });

    if (!validation.isValid) {
      setFieldError(validation.error || "Terjadi kesalahan validasi!");
      return;
    }

    setFieldError(null);
    const result = await onVerify(verifyAction, autoRejectMsg, enteredPassphrase);
    if (result !== false) {
      setShowPassphraseModal(false);
      if (verifyAction === "approve") {
        setCurrentDoc((prev) => ({
          ...prev,
          status: "lengkap_valid",
          legend_status: "Lengkap / Valid (Disetujui)",
          legend_color: "emerald",
        }));
      }
    } else {
      // Jika onVerify mengembalikan false (misal passphrase salah), tampilkan error di modal
      setFieldError("Passphrase tidak valid atau verifikasi ditolak!");
    }
  };

  // Submit Tahap: Simpan ke Sedang Diproses
  const handleSaveSedangDiproses = async () => {
    const custom = stageNote.trim() ? ` — Catatan: "${stageNote.trim()}"` : "";
    const noteText = `Memajukan tahapan dokumen ke Sedang Diproses (Penerbitan SPM)${custom}`;
    const res = await onAdvanceStage("sedang_diproses", "Sedang Diproses", noteText);
    if (res !== false) {
      setCurrentDoc((prev) => ({
        ...prev,
        status: "sedang_diproses",
        legend_status: "Sedang Diproses",
        legend_color: "indigo",
      }));
      setStageNote("");
    }
  };

  // Submit Tahap: Pengajuan ke KPPN
  const handleSavePengajuanKppn = async () => {
    const custom = stageNote.trim() ? ` — Catatan: "${stageNote.trim()}"` : "";
    const noteText = `Memajukan tahapan dokumen ke Pengajuan SP2D ke KPPN${custom}`;
    const res = await onAdvanceStage("pengajuan_kppn", "Pengajuan ke KPPN", noteText);
    if (res !== false) {
      setCurrentDoc((prev) => ({
        ...prev,
        status: "pengajuan_kppn",
        legend_status: "Pengajuan ke KPPN",
        legend_color: "purple",
      }));
      setStageNote("");
    }
  };

  // Submit Tahap: Menunggu Pencairan
  const handleSaveMenungguPencairan = async () => {
    const custom = stageNote.trim() ? ` — Catatan: "${stageNote.trim()}"` : "";
    const noteText = `Memajukan tahapan dokumen ke Menunggu Pencairan Bank (Kliring SP2D)${custom}`;
    const res = await onAdvanceStage("menunggu_pencairan", "Menunggu Pencairan", noteText);
    if (res !== false) {
      setCurrentDoc((prev) => ({
        ...prev,
        status: "menunggu_pencairan",
        legend_status: "Menunggu Pencairan",
        legend_color: "orange",
      }));
      setStageNote("");
    }
  };

  // Submit Tahap: Dana Cair
  const handleSaveDanaCair = async () => {
    const custom = stageNote.trim() ? ` — Catatan: "${stageNote.trim()}"` : "";
    const noteText = `Menyelesaikan alur pembayaran: Dana telah berhasil dicairkan ke rekening tujuan${custom}`;
    const res = await onAdvanceStage("dana_cair", "Dana Cair", noteText);
    if (res !== false) {
      setCurrentDoc((prev) => ({
        ...prev,
        status: "dana_cair",
        legend_status: "Dana Cair",
        legend_color: "emerald",
      }));
      setStageNote("");
    }
  };

  // Daftar tahapan alur pembayaran
  const stages = [
    { key: "lengkap_valid", label: "Disetujui" },
    { key: "sedang_diproses", label: "Sedang Diproses" },
    { key: "pengajuan_kppn", label: "Pengajuan ke KPPN" },
    { key: "menunggu_pencairan", label: "Menunggu Pencairan" },
    { key: "dana_cair", label: "Dana Cair" },
  ];

  const getStageIndex = (status: string) => {
    switch (status) {
      case "lengkap_valid": return 0;
      case "sedang_diproses": return 1;
      case "pengajuan_kppn": return 2;
      case "menunggu_pencairan": return 3;
      case "dana_cair":
      case "siap_digunakan": return 4;
      default: return -1;
    }
  };
  const currentStageIndex = getStageIndex(currentDoc.status);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 md:p-6 animate-fade-in overflow-hidden">
      <div className="bg-white w-[96vw] max-w-none h-[94vh] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/60">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm md:text-base">
                {isAlreadyApproved ? "Proses Alur Pembayaran" : "Verifikasi Dokumen"}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Nomor Surat: <span className="font-bold text-blue-700">{currentDoc.nomor_surat}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            title="Tutup (Esc)"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6 text-xs space-y-4 overflow-y-auto flex-1">
          <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/70 space-y-2">
            <div className="font-bold text-slate-800 text-sm">{currentDoc.nama_kegiatan || currentDoc.perihal}</div>
            <div className="text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>PPK: <strong className="text-slate-700">{currentDoc.ppk_name}</strong></span>
              <span>Unit: <strong className="text-slate-700">{currentDoc.unit_kerja}</strong></span>
              <span>Nilai: <strong className="text-slate-900">Rp {Number(currentDoc.nilai_pembayaran).toLocaleString("id-ID")}</strong></span>
            </div>
            <div className="flex items-center justify-between text-xs pt-1.5 border-t border-slate-200/60 mt-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-blue-50 text-blue-800 border border-blue-200">
                Status Saat Ini: {currentDoc.legend_status || currentDoc.status}
              </span>
            </div>
          </div>
          {isAlreadyApproved && (
            <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                Alur Tahapan Pembayaran:
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {stages.map((stg, idx) => {
                  const isDone = currentStageIndex > idx;
                  const isCurrent = currentStageIndex === idx;
                  return (
                    <div key={stg.key} className="flex items-center gap-1.5 shrink-0">
                      <div
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                          isDone
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                            : isCurrent
                            ? "bg-blue-600 text-white shadow-xs"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {isDone ? <Check className="h-3 w-3" /> : <span>{idx + 1}.</span>}
                        <span>{stg.label}</span>
                      </div>
                      {idx < stages.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {!isAlreadyApproved ? (
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 space-y-2">
                <h4 className="font-bold text-slate-800 text-xs mb-2">Daftar Berkas Terlampir</h4>
                {(currentDoc.attachments || []).length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Belum ada berkas terlampir.</p>
                ) : (
                  (currentDoc.attachments || []).map((att: any, idx: number) => {
                    const docKey = `att_${att.id || idx}`;
                    const decision = docDecisions[docKey] || "approve";
                    return (
                      <div
                        key={att.id || idx}
                        onClick={() => {
                          setSelectedOfficialType(null);
                          setSelectedDetailAttIdx(idx);
                        }}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition space-y-2 ${
                          selectedOfficialType === null && selectedDetailAttIdx === idx
                            ? "bg-blue-50/70 border-blue-500 ring-1 ring-blue-500/30"
                            : "bg-white border-slate-200 hover:border-blue-300"
                        }`}
                      >
                        <div>
                          <p className="font-bold text-slate-800 truncate">
                            {/sppbj/i.test(att.file_name || "")
                              ? "SPPBJ"
                              : att.document_type || att.file_name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{att.file_name}</p>
                        </div>
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setDocDecisions((prev) => ({ ...prev, [docKey]: "approve" }))}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                              decision === "approve"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-emerald-50"
                            }`}
                          >
                            Disetujui
                          </button>
                          <button
                            type="button"
                            onClick={() => setDocDecisions((prev) => ({ ...prev, [docKey]: "reject" }))}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                              decision === "reject"
                                ? "bg-rose-600 text-white border-rose-600"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-rose-50"
                            }`}
                          >
                            Ditolak
                          </button>
                        </div>
                        {decision === "reject" && (
                          <textarea
                            rows={2}
                            value={docRejectNotes[docKey] || ""}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              setDocRejectNotes((prev) => ({ ...prev, [docKey]: e.target.value }));
                              if (fieldError) setFieldError(null);
                            }}
                            placeholder="Komentar penolakan dokumen ini (wajib diisi)..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white text-[11px] text-slate-700 focus:outline-none focus:border-rose-400 resize-y"
                          />
                        )}
                      </div>
                    );
                  })
                )}

                {(currentDoc.bast_generated || currentDoc.bap_generated || currentDoc.bapp_generated) && (
                  <div className="pt-3 mt-2 border-t border-slate-200 space-y-2">
                    <h4 className="font-bold text-slate-800 text-xs">Berkas Resmi (BAST, BAP, BAPP)</h4>
                    {(
                      [
                        { type: "BAST" as const, label: "Berita Acara Serah Terima (BAST)", generated: Boolean(currentDoc.bast_generated), data: (currentDoc as any).bast_data || {} },
                        { type: "BAP" as const, label: "Berita Acara Pembayaran (BAP)", generated: Boolean(currentDoc.bap_generated), data: (currentDoc as any).bap_data || {} },
                        { type: "BAPP" as const, label: "Berita Acara Penyelesaian Pekerjaan (BAPP)", generated: Boolean(currentDoc.bapp_generated), data: (currentDoc as any).bapp_data || {} },
                      ] as const
                    )
                      .filter((o) => o.generated)
                      .map((official) => {
                        const docKey = `official_${official.type}`;
                        const decision = docDecisions[docKey] || "approve";
                        return (
                          <div
                            key={official.type}
                            onClick={async () => {
                              setSelectedOfficialType(official.type);
                              const signedPath =
                                official.type === "BAST"
                                  ? (currentDoc as any).bast_signed_file
                                  : official.type === "BAP"
                                  ? (currentDoc as any).bap_signed_file
                                  : (currentDoc as any).bapp_signed_file;
                              if (signedPath) {
                                setOfficialPreviewPdfUrl(`${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"}${signedPath}`);
                                setOfficialPreviewHtml("");
                              } else {
                                setOfficialPreviewPdfUrl("");
                                const html = await getOfficialDocHtml(currentDoc, official.type, official.data);
                                setOfficialPreviewHtml(
                                  html
                                    .replace(/<script[\s\S]*?<\/script>/gi, "")
                                    .replace(/<body([^>]*)>/i, '<body$1 style="padding:28px 36px;box-sizing:border-box;">')
                                );
                              }
                            }}
                            className={`p-3 rounded-xl border text-xs cursor-pointer transition space-y-2 ${
                              selectedOfficialType === official.type
                                ? "bg-blue-50/70 border-blue-500 ring-1 ring-blue-500/30"
                                : "bg-white border-slate-200 hover:border-blue-300"
                            }`}
                          >
                            <div>
                              <p className="font-bold text-slate-800 truncate">{official.label}</p>
                              <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Dokumen resmi tersedia</p>
                            </div>
                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => setDocDecisions((prev) => ({ ...prev, [docKey]: "approve" }))}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                  decision === "approve"
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-emerald-50"
                                }`}
                              >
                                Disetujui
                              </button>
                              <button
                                type="button"
                                onClick={() => setDocDecisions((prev) => ({ ...prev, [docKey]: "reject" }))}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                                  decision === "reject"
                                    ? "bg-rose-600 text-white border-rose-600"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-rose-50"
                                }`}
                              >
                                Ditolak
                              </button>
                            </div>
                            {decision === "reject" && (
                              <textarea
                                rows={2}
                                value={docRejectNotes[docKey] || ""}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  setDocRejectNotes((prev) => ({ ...prev, [docKey]: e.target.value }));
                                  if (fieldError) setFieldError(null);
                                }}
                                placeholder="Komentar penolakan dokumen ini (wajib diisi)..."
                                className="w-full px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white text-[11px] text-slate-700 focus:outline-none focus:border-rose-400 resize-y"
                              />
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
              <div className="lg:col-span-8">
                {selectedOfficialType !== null ? (
                  <div className="rounded-xl bg-slate-800 border border-slate-700 overflow-hidden flex flex-col h-[800px]">
                    <div className="px-3.5 py-2 bg-slate-900 text-slate-200 text-[11px] flex items-center justify-between">
                      <span className="font-semibold truncate">{selectedOfficialType}.pdf</span>
                      <span className="text-[10px] text-slate-400">1 / 1</span>
                    </div>
                    <div className="flex-1 p-4 overflow-hidden flex">
                      {officialPreviewPdfUrl ? (
                        <iframe src={officialPreviewPdfUrl} className="w-full h-full bg-white rounded-lg shadow-md border-0" title={selectedOfficialType} />
                      ) : (
                        <iframe srcDoc={officialPreviewHtml} className="w-full h-full bg-white rounded-lg shadow-md border-0" title={selectedOfficialType} />
                      )}
                    </div>
                  </div>
                ) : (() => {
                  const att = (currentDoc.attachments || [])[selectedDetailAttIdx];
                  if (!att?.file_path) {
                    return (
                      <div className="h-[520px] rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-400">
                        Pilih berkas di sebelah kiri untuk melihat preview.
                      </div>
                    );
                  }
                  const fileUrl = `${process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000"}${att.file_path}`;
                  const isPdf = (att.file_name || "").toLowerCase().endsWith(".pdf") || (att.file_path || "").toLowerCase().endsWith(".pdf");
                  const metaEntries = Object.entries((att.params || att.metadata || {}) as Record<string, any>).filter(
                    ([, v]) => v !== null && v !== undefined && String(v).trim() !== ""
                  );
                  return (
                    <div className="rounded-xl bg-slate-800 border border-slate-700 overflow-hidden flex flex-col h-[800px]">
                        <div className="px-3.5 py-2 bg-slate-900 text-slate-200 text-[11px] flex items-center justify-between">
                          <span className="font-semibold truncate">{att.file_name}</span>
                          <a href={fileUrl} target="_blank" rel="noreferrer" download className="text-blue-400 hover:underline font-bold shrink-0">
                            Unduh
                          </a>
                        </div>
                        {isPdf ? (
                          <iframe src={fileUrl} className="w-full flex-1 bg-white border-0" title={att.file_name} />
                        ) : (
                          <div className="flex-1 p-4 overflow-y-auto">
                            <div className="bg-white rounded-lg shadow-md p-5 space-y-2.5 text-xs text-slate-800">
                              <div className="border-b border-slate-200 pb-2">
                                <p className="font-black text-sm text-slate-900">{att.document_type || "Dokumen"}</p>
                                <p className="text-[11px] text-slate-500">{att.file_name}</p>
                              </div>
                              {metaEntries.length === 0 ? (
                                <p className="text-slate-400 italic">Preview visual tidak tersedia untuk file ini. Silakan unduh untuk melihat.</p>
                              ) : (
                                <div className="space-y-1.5">
                                  {metaEntries.map(([k, v]) => (
                                    <div key={k} className="grid grid-cols-12 gap-2 py-1 border-b border-slate-100 last:border-0">
                                      <span className="col-span-5 text-slate-500 font-medium">{k}</span>
                                      <span className="col-span-7 font-semibold text-slate-800 break-words">: {String(v)}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                  );
                })()}
              </div>
            </div>
              {/* Daftar Referensi Kelengkapan Dokumen (Tanpa Checklist) */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-xs md:text-sm">
                    <FileCheck2 className="h-4 w-4 text-blue-600" />
                    <span>Daftar Referensi Kelengkapan Dokumen ({requiredDocs.length})</span>
                  </div>
                  {loadingMaster && (
                    <span className="text-slate-400 text-[11px] animate-pulse">Memuat master dokumen...</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {requiredDocs.map((docName, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700"
                    >
                      {docName}
                    </span>
                  ))}
                </div>
              </div>
              {false && (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-xs md:text-sm">
                    <FileCheck2 className="h-4 w-4 text-blue-600" />
                    <span>Checklist Kelengkapan Dokumen Pembayaran</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {loadingMaster ? (
                      <span className="text-slate-400 text-[11px] animate-pulse">Memuat master dokumen...</span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleToggleAllDocs}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition cursor-pointer flex items-center gap-1.5"
                          title="Pilih / Batalkan semua pilihan dokumen"
                        >
                          <input
                            type="checkbox"
                            checked={isAllChecked}
                            onChange={() => {}} // dikendalikan oleh button onClick
                            className="h-3.5 w-3.5 rounded border-blue-400 text-blue-600 focus:ring-blue-500 pointer-events-none"
                          />
                          <span>Check All</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                  {requiredDocs.map((docName, idx) => {
                    const isChecked = checkedDocs[docName] === true;
                    return (
                      <label
                        key={idx}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition select-none ${
                          isChecked
                            ? "bg-white border-blue-300 text-slate-800 shadow-2xs hover:border-blue-400"
                            : "bg-rose-50/40 border-rose-200 text-rose-900 hover:bg-rose-50/70"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleDocCheck(docName)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <div className="flex-1 leading-tight min-w-0">
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <span className={`font-semibold ${isChecked ? "text-slate-800" : "text-rose-700 line-through"}`}>
                              {docName}
                            </span>
                          </div>
                          {!isChecked && (
                            <p className="text-[10px] text-rose-600 font-medium mt-0.5">
                              * Belum terpenuhi / tidak valid
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
              )}

              {/* Status Keputusan Otomatis dari Hasil Checklist */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border bg-slate-50 border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3 w-full">
                  <span className="font-bold text-slate-700">Keputusan Verifikasi:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVerifyAction("approve")}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-extrabold text-xs border transition cursor-pointer ${
                        verifyAction === "approve"
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" /> Disetujui
                    </button>
                    <button
                      type="button"
                      onClick={() => setVerifyAction("reject")}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-extrabold text-xs border transition cursor-pointer ${
                        verifyAction === "reject"
                          ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700"
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Ditolak
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Catatan Verifikasi (Opsional):
                </label>
                <textarea
                  rows={3}
                  value={verifyMessage}
                  onChange={(e) => {
                    setVerifyMessage(e.target.value);
                    if (fieldError) setFieldError(null);
                  }}
                  placeholder={
                    verifyAction === "approve"
                      ? "Contoh: Seluruh dokumen pendukung telah lengkap dan sesuai aturan."
                      : "Contoh: Berkas belum lengkap atau terdapat ketidaksesuaian data (opsional)."
                  }
                  className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none text-slate-800 font-medium transition ${
                    fieldError
                      ? "border-rose-400 focus:border-rose-500 bg-rose-50/20"
                      : "border-slate-200 focus:border-blue-500"
                  }`}
                />
                {fieldError && (
                  <p className="text-rose-600 text-[11px] font-semibold mt-1">
                    {fieldError}
                  </p>
                )}
              </div>
            </div>
          ) : (
            /* ======================================================== */
            /* KASUS 2: SUDAH DISETUJUI                                 */
            /* Pilihan Setujui/Kembalikan sudah TIDAK MUNCUL LAGI.      */
            /* Tanggal & Catatan BISA DIISI, hanya status yang READONLY */
            /* (berwarna grey otomatis sesuai statusnya).               */
            /* ======================================================== */
            <div className="space-y-4 pt-1">
              {/* TAHAPAN 1: Lengkap/Valid -> Menuju 'Sedang Diproses' */}
              {currentDoc.status === "lengkap_valid" && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
                  <div className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-600" />
                    Tahapan Alur: Sedang Diproses
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={stageDate}
                        onChange={(e) => setStageDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Status</label>
                      <input
                        type="text"
                        readOnly
                        value="Sedang Diproses"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-100 font-bold text-slate-700 text-xs cursor-not-allowed shadow-2xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Catatan</label>
                    <textarea
                      rows={2.5}
                      value={stageNote}
                      onChange={(e) => setStageNote(e.target.value)}
                      placeholder="Masukkan catatan proses penerbitan SPM atau rincian pemrosesan..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                    />
                  </div>
                </div>
              )}

              {/* TAHAPAN 2: Sedang Diproses -> Menuju 'Pengajuan ke KPPN' */}
              {currentDoc.status === "sedang_diproses" && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
                  <div className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Clock className="h-4 w-4 text-indigo-600" />
                    Tahapan Alur: Pengajuan ke KPPN
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={stageDate}
                        onChange={(e) => setStageDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Status</label>
                      <input
                        type="text"
                        readOnly
                        value="Pengajuan ke KPPN"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-100 font-bold text-slate-700 text-xs cursor-not-allowed shadow-2xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Catatan</label>
                    <textarea
                      rows={2.5}
                      value={stageNote}
                      onChange={(e) => setStageNote(e.target.value)}
                      placeholder="Contoh: Dokumen SPM telah lengkap dan diteruskan untuk pengajuan penerbitan SP2D ke KPPN."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                    />
                  </div>
                </div>
              )}

              {/* TAHAPAN 3: Pengajuan ke KPPN -> Menuju 'Menunggu Pencairan' */}
              {currentDoc.status === "pengajuan_kppn" && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
                  <div className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Clock className="h-4 w-4 text-purple-600" />
                    Tahapan Alur: Menunggu Pencairan
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={stageDate}
                        onChange={(e) => setStageDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Status</label>
                      <input
                        type="text"
                        readOnly
                        value="Menunggu Pencairan"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-100 font-bold text-slate-700 text-xs cursor-not-allowed shadow-2xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Catatan</label>
                    <textarea
                      rows={2.5}
                      value={stageNote}
                      onChange={(e) => setStageNote(e.target.value)}
                      placeholder="Contoh: Berkas SP2D telah diverifikasi KPPN, menunggu proses kliring dan pencairan dana ke rekening tujuan."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                    />
                  </div>
                </div>
              )}

              {/* TAHAPAN 4: Menunggu Pencairan -> Menuju 'Dana Cair' */}
              {currentDoc.status === "menunggu_pencairan" && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs">
                  <div className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Tahapan Alur: Dana Cair (Selesai)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        Tanggal
                      </label>
                      <input
                        type="date"
                        value={stageDate}
                        onChange={(e) => setStageDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Status</label>
                      <input
                        type="text"
                        readOnly
                        value="Dana Cair"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-100 font-bold text-slate-700 text-xs cursor-not-allowed shadow-2xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Catatan</label>
                    <textarea
                      rows={2.5}
                      value={stageNote}
                      onChange={(e) => setStageNote(e.target.value)}
                      placeholder="Contoh: Dana pembayaran telah berhasil masuk ke rekening rekanan/pelaksana secara lengkap dan tervalidasi."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 shadow-2xs"
                    />
                  </div>
                </div>
              )}

              {/* TAHAPAN 5: Dana Telah Cair (Alur Pembayaran Rampung) */}
              {(currentDoc.status === "dana_cair" || currentDoc.status === "siap_digunakan") && (
                <div className="bg-emerald-50 p-5 rounded-xl border border-emerald-200 text-center space-y-2">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
                  <div className="font-bold text-emerald-900 text-sm">
                    Alur Pembayaran Telah Selesai
                  </div>
                  <p className="text-emerald-700 text-xs leading-relaxed max-w-md mx-auto">
                    Dokumen ini telah menyelesaikan seluruh tahapan alur verifikasi berkas hingga pencairan dana (Dana Cair).
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition cursor-pointer text-xs"
          >
            Batal
          </button>

          {/* Tombol Aksi: Simpan */}
          {!isAlreadyApproved ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleInitialClick}
              className={`px-5 py-2 rounded-xl text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs shadow-md ${
                verifyAction === "approve"
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20"
                  : "bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
              }`}
            >
              <Save className="h-4 w-4" />
              <span>{loading ? "Menyimpan..." : "Simpan"}</span>
            </button>
          ) : (
            <>
              {/* Jika Lengkap/Valid -> Tombol Simpan untuk proses Sedang Diproses */}
              {currentDoc.status === "lengkap_valid" && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSaveSedangDiproses}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs shadow-md shadow-blue-600/20"
                >
                  <Save className="h-4 w-4" />
                  <span>{loading ? "Menyimpan..." : "Simpan"}</span>
                </button>
              )}

              {/* Jika Sedang Diproses -> Tombol Simpan untuk lanjut Pengajuan ke KPPN */}
              {currentDoc.status === "sedang_diproses" && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSavePengajuanKppn}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs shadow-md shadow-indigo-600/20"
                >
                  <Save className="h-4 w-4" />
                  <span>{loading ? "Menyimpan..." : "Simpan"}</span>
                </button>
              )}

              {/* Jika Pengajuan KPPN -> Tombol Simpan untuk lanjut Menunggu Pencairan */}
              {currentDoc.status === "pengajuan_kppn" && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSaveMenungguPencairan}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs shadow-md shadow-purple-600/20"
                >
                  <Save className="h-4 w-4" />
                  <span>{loading ? "Menyimpan..." : "Simpan"}</span>
                </button>
              )}

              {/* Jika Menunggu Pencairan -> Tombol Simpan untuk menyelesaikan Dana Cair */}
              {currentDoc.status === "menunggu_pencairan" && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSaveDanaCair}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs shadow-md shadow-emerald-600/20"
                >
                  <Save className="h-4 w-4" />
                  <span>{loading ? "Menyimpan..." : "Simpan"}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal Passphrase saat Menyimpan (Berlaku untuk Setuju maupun Tolak) */}
      {showPassphraseModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div
                  className={`p-2 rounded-xl border ${
                    verifyAction === "approve"
                      ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                      : "bg-rose-50 text-rose-600 border-rose-200"
                  }`}
                >
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm">
                    Konfirmasi Passphrase Biro 01
                  </h4>
                  <p className="text-xs text-slate-500">
                    {verifyAction === "approve"
                      ? "Otorisasi tanda tangan & persetujuan berkas"
                      : "Otorisasi penolakan & pengembalian berkas"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPassphraseModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div
                className={`p-3 rounded-xl border flex items-center gap-2 ${
                  verifyAction === "approve"
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                    : "bg-rose-50/70 border-rose-200 text-rose-800"
                }`}
              >
                {verifyAction === "approve" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span className="font-semibold leading-relaxed">
                  {verifyAction === "approve"
                    ? "Seluruh checklist dokumen lengkap. Dokumen akan Disetujui."
                    : "Terdapat berkas yang belum lengkap. Dokumen akan Ditolak."}
                </span>
              </div>

              <p className="text-slate-600 leading-relaxed">
                Silakan masukkan <strong>Passphrase Biro 01</strong> Anda untuk mengonfirmasi dan memproses tindakan ini.
              </p>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">
                  Passphrase <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    autoFocus
                    value={passphrase}
                    onChange={(e) => {
                      setPassphrase(e.target.value);
                      if (fieldError) setFieldError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        executeVerification(passphrase);
                      }
                    }}
                    placeholder="Masukkan Passphrase Anda..."
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-medium text-slate-800 text-xs focus:outline-blue-500 focus:border-blue-500 shadow-2xs"
                  />
                </div>
                {fieldError && (
                  <p className="text-rose-600 text-[11px] font-semibold mt-1">
                    {fieldError}
                  </p>
                )}
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPassphraseModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition cursor-pointer text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => executeVerification(passphrase)}
                className={`px-5 py-2 rounded-xl text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs shadow-md ${
                  verifyAction === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20"
                    : "bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
                }`}
              >
                {verifyAction === "approve" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <span>
                  {loading
                    ? "Memproses..."
                    : verifyAction === "approve"
                    ? "Setujui & Konfirmasi"
                    : "Tolak & Konfirmasi"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
