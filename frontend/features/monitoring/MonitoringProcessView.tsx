"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
  Activity,
  Eye,
  X,
  FileText,
  Upload,
  Clock,
  Check,
  XCircle,
  ListChecks,
  Printer,
} from "lucide-react";
import { PaymentDocument, User, AuditTrail } from "@/types/sipandu.types";
import { formatDateTimeID } from "@/lib/dateFormat";
import { sipanduApi, BACKEND_URL } from "@/services/api.service";
import { useSipandu } from "@/context/SipanduContext";
import { getOfficialDocHtml, GeneratorType } from "@/lib/officialDocPdf";

interface MonitoringProcessViewProps {
  documents: PaymentDocument[];
  currentUser?: User | null;
}

export const TIMELINE_STEPS = [
  { key: "draft", label: "Draft Dokumen" },
  { key: "submit_dokumen", label: "Submit Dokumen" },
  { key: "review_awal", label: "Review (Biro 01)" },
  { key: "disetujui", label: "Disetujui" },
];

export const getActiveStepIndex = (status: string): number => {
  switch (status) {
    case "draft":
      return 0;
    case "submit_dokumen":
    case "menunggu_verifikasi":
      return 1;
    case "review":
    case "sedang_diproses":
    case "diproses":
    case "verifikasi_tahap_1":
    case "verifikasi_tahap_2":
    case "pengajuan_ulang":
    case "menunggu_ppd":
    case "dikembalikan":
    case "ditolak":
      return 2;
    case "disetujui":
    case "selesai":
    case "done":
      return 3;
    default:
      return 0;
  }
};

type ItemStatusKey = "draft" | "submit" | "ditolak" | "ajuan_ulang" | "disetujui";

const STATUS_BADGE_MAP: Record<ItemStatusKey, { label: string; cls: string; dot: string }> = {
  draft: {
    label: "Belum Diupload",
    cls: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  },
  submit: {
    label: "Draft",
    cls: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-500",
  },
  ditolak: {
    label: "Ditolak",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
  ajuan_ulang: {
    label: "Pengajuan Ulang",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-500",
  },
  disetujui: {
    label: "Disetujui",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
};

function getDocBadge(status: string) {
  const s = String(status || "").toLowerCase();
  if (s === "disetujui" || s === "selesai" || s === "done") {
    return { label: "Disetujui", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (s === "ditolak" || s === "dikembalikan") {
    return { label: "Ditolak", cls: "bg-rose-50 text-rose-700 border-rose-200" };
  }
  if (s === "pengajuan_ulang") {
    return { label: "Pengajuan Ulang", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" };
  }
  if (s === "submit_dokumen" || s === "menunggu_verifikasi" || s === "review" || s === "diproses") {
    return { label: "Submit Dokumen", cls: "bg-blue-50 text-blue-700 border-blue-200" };
  }
  return { label: "Draft", cls: "bg-slate-100 text-slate-600 border-slate-200" };
}

function resolveAttachmentStatus(att: any, docStatus: string): ItemStatusKey {
  const v = String(att?.verification_status || "").toLowerCase();
  if (v === "approved" || v === "disetujui") return "disetujui";
  if (v === "rejected" || v === "ditolak") return "ditolak";
  if (v === "resubmitted" || v === "pengajuan_ulang") return "ajuan_ulang";
  const ds = String(docStatus || "").toLowerCase();
  if (ds === "ditolak" || ds === "dikembalikan") return "ditolak";
  return "submit";
}

function matchAttachmentToMaster(attachments: any[], masterItem: any) {
  const mId = String(masterItem?.id ?? "").trim();
  const mName = String(masterItem?.nama || masterItem?.nama_dokumen || masterItem?.judul || "")
    .trim()
    .toLowerCase();
  return (attachments || []).find((att: any) => {
    const t = String(att?.document_type || "").trim();
    return (mId && t === mId) || (mName && t.toLowerCase() === mName);
  });
}

function resolveOfficialDocMatch(doc: PaymentDocument, masterItem: any): { status: ItemStatusKey; note?: string; label: string; officialType: "BAST" | "BAP" | "BAPP" } | null {
  const mName = String(masterItem?.nama || masterItem?.nama_dokumen || masterItem?.judul || "")
    .trim()
    .toLowerCase();
  const verif = (doc.official_docs_verification || {}) as Record<string, { status?: string; note?: string }>;

  let officialType: "BAST" | "BAP" | "BAPP" | null = null;
  let isGenerated = false;

  if (mName.includes("bast") || mName.includes("serah terima")) {
    officialType = "BAST";
    isGenerated = Boolean(doc.bast_generated);
  } else if ((mName.includes("bap") && !mName.includes("bapp")) || mName.includes("berita acara pembayaran")) {
    officialType = "BAP";
    isGenerated = Boolean(doc.bap_generated);
  } else if (mName.includes("bapp") || mName.includes("penyelesaian pekerjaan")) {
    officialType = "BAPP";
    isGenerated = Boolean(doc.bapp_generated);
  }

  if (!officialType || !isGenerated) return null;

  const vStatus = String(verif[officialType]?.status || "").toLowerCase();
  const ds = String(doc.status || "").toLowerCase();
  const status: ItemStatusKey =
    vStatus === "approved" || vStatus === "disetujui"
      ? "disetujui"
      : vStatus === "rejected" || vStatus === "ditolak"
      ? "ditolak"
      : ds === "ditolak" || ds === "dikembalikan"
      ? "ditolak"
      : ds === "draft"
      ? "draft"
      : "submit";

  return {
    status,
    note: verif[officialType]?.note,
    label: `Berkas Resmi ${officialType}`,
    officialType,
  };
}

export const MonitoringProcessView: React.FC<MonitoringProcessViewProps> = ({
  documents,
  currentUser,
}) => {
  const router = useRouter();
  const { addToast, fetchAllData, auditLogs } = useSipandu();

  const [searchTerm, setSearchTerm] = useState("");
  const [apiSearchDocs, setApiSearchDocs] = useState<PaymentDocument[] | null>(null);
  const [masterDocsList, setMasterDocsList] = useState<any[]>([]);
  const [showMasterModal, setShowMasterModal] = useState(false);
  const [previewDocModal, setPreviewDocModal] = useState<{
    title: string;
    url?: string;
    html?: string;
  } | null>(null);

  // Left panel pagination
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Right panel state
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"checklist" | "timeline">("checklist");
  const [statusFilter, setStatusFilter] = useState<"all" | ItemStatusKey>("all");
  const [checklistSearch, setChecklistSearch] = useState("");
  const [searchedMasterDocs, setSearchedMasterDocs] = useState<any[] | null>(null);
  const [checklistPage, setChecklistPage] = useState(1);
  const [checklistLimit, setChecklistLimit] = useState(10);
  const [verifyingAttId, setVerifyingAttId] = useState<number | null>(null);

  useEffect(() => {
    sipanduApi
      .getMasterDokumen({ limit: 100 })
      .then((res: any) => {
        if (res?.data && Array.isArray(res.data)) {
          setMasterDocsList(res.data.filter((d: any) => d.is_active !== false));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = searchTerm.trim();
    if (!q) {
      setApiSearchDocs(null);
      return;
    }
    const timer = setTimeout(() => {
      sipanduApi
        .getDocuments({
          search: q,
          user_role: currentUser?.role,
          ppk_id: currentUser?.role === "ppk" ? currentUser?.id : undefined,
          verifikator_id: currentUser?.role === "biro_01" ? currentUser?.id : undefined,
          limit: 50,
        })
        .then((res: any) => {
          const list = Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.data?.documents)
              ? res.data.documents
              : [];
          setApiSearchDocs(list);
        })
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm, currentUser?.role, currentUser?.id]);

  const filteredDocs = useMemo(() => {
    if (searchTerm.trim() && apiSearchDocs !== null) {
      return apiSearchDocs;
    }
    return documents;
  }, [documents, searchTerm, apiSearchDocs]);

  const totalPages = Math.max(1, Math.ceil(filteredDocs.length / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, pageSize]);

  const paginatedDocs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredDocs.slice(start, start + pageSize);
  }, [filteredDocs, safePage, pageSize]);

  const selectedDoc = useMemo(() => {
    if (!filteredDocs.length) return null;
    if (selectedId) {
      const found = filteredDocs.find((d) => d.id === selectedId);
      if (found) return found;
    }
    return paginatedDocs[0] || filteredDocs[0];
  }, [filteredDocs, paginatedDocs, selectedId]);

  useEffect(() => {
    setChecklistPage(1);
    setStatusFilter("all");
    setChecklistSearch("");
  }, [selectedDoc?.id]);

  // Compute 5-status breakdown for any document against masterDocsList
  const computeDocStats = (doc: PaymentDocument) => {
    const atts = doc.attachments || [];
    const totalMaster = masterDocsList.length > 0 ? masterDocsList.length : Math.max(atts.length, 1);

    let draft = 0;
    let submit = 0;
    let ditolak = 0;
    let ajuan_ulang = 0;
    let disetujui = 0;

    if (masterDocsList.length > 0) {
      masterDocsList.forEach((m) => {
        const matched = matchAttachmentToMaster(atts, m);
        const officialMatch = !matched ? resolveOfficialDocMatch(doc, m) : null;
        if (!matched && !officialMatch) {
          draft++;
        } else {
          const st = matched
            ? resolveAttachmentStatus(matched, doc.status)
            : officialMatch!.status;
          if (st === "disetujui") disetujui++;
          else if (st === "ditolak") ditolak++;
          else if (st === "ajuan_ulang") ajuan_ulang++;
          else if (st === "draft") draft++;
          else submit++;
        }
      });
    } else {
      atts.forEach((att: any) => {
        const st = resolveAttachmentStatus(att, doc.status);
        if (st === "disetujui") disetujui++;
        else if (st === "ditolak") ditolak++;
        else if (st === "ajuan_ulang") ajuan_ulang++;
        else if (st === "draft") draft++;
        else submit++;
      });
    }

    const pct = Math.round((disetujui / totalMaster) * 100);
    return { totalMaster, draft, submit, ditolak, ajuan_ulang, disetujui, pct };
  };

  const selectedStats = useMemo(() => {
    if (!selectedDoc) return null;
    return computeDocStats(selectedDoc);
  }, [selectedDoc, masterDocsList]);

  useEffect(() => {
    const q = checklistSearch.trim();
    if (!q) {
      setSearchedMasterDocs(null);
      return;
    }
    const timer = setTimeout(() => {
      sipanduApi
        .getMasterDokumen({ search: q, limit: 100 })
        .then((res: any) => {
          if (res?.data && Array.isArray(res.data)) {
            setSearchedMasterDocs(res.data.filter((d: any) => d.is_active !== false));
          }
        })
        .catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [checklistSearch]);

  // Checklist rows for selectedDoc
  const checklistRows = useMemo(() => {
    if (!selectedDoc) return [];
    const atts = selectedDoc.attachments || [];
    const activeMasterList =
      checklistSearch.trim() && searchedMasterDocs !== null ? searchedMasterDocs : masterDocsList;
    const sourceList =
      activeMasterList.length > 0 || checklistSearch.trim()
        ? activeMasterList
        : atts.map((a: any, idx: number) => ({
            id: a.id || idx + 1,
            nama: a.document_type || a.file_name || `Dokumen ${idx + 1}`,
            kategori: "Dokumen Pendukung",
          }));

    return sourceList.map((m: any, idx: number) => {
      const matched = matchAttachmentToMaster(atts, m);
      const officialMatch = !matched ? resolveOfficialDocMatch(selectedDoc, m) : null;
      const status: ItemStatusKey = matched
        ? resolveAttachmentStatus(matched, selectedDoc.status)
        : officialMatch
        ? officialMatch.status
        : "draft";
      return {
        no: idx + 1,
        master: m,
        name: m.nama || m.nama_dokumen || m.judul || "-",
        // kategori: m.kategori || m.category || "",
        status,
        attachment: matched || null,
        officialMatch,
      };
    });
  }, [selectedDoc, masterDocsList, searchedMasterDocs, checklistSearch]);

  const filteredChecklist = useMemo(() => {
    return checklistRows.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      return true;
    });
  }, [checklistRows, statusFilter]);

  const checklistTotalPages = Math.max(1, Math.ceil(filteredChecklist.length / checklistLimit));
  const safeChecklistPage = Math.min(checklistPage, checklistTotalPages);
  const paginatedChecklist = useMemo(() => {
    const start = (safeChecklistPage - 1) * checklistLimit;
    return filteredChecklist.slice(start, start + checklistLimit);
  }, [filteredChecklist, safeChecklistPage, checklistLimit]);

  const isVerifier = currentUser?.role === "biro_01" || currentUser?.role === "delegate";

  const handleQuickVerify = async (attId: number, action: "approve" | "reject") => {
    if (!selectedDoc) return;
    let note = "";
    if (action === "reject") {
      const input = window.prompt("Masukkan catatan penolakan dokumen:");
      if (input === null) return;
      note = input.trim() || "Perlu perbaikan dokumen";
    }
    try {
      setVerifyingAttId(attId);
      const res = await sipanduApi.verifyDocument(selectedDoc.id, {
        action,
        pesan: note || undefined,
        verifier_id: currentUser?.id ? String(currentUser.id) : undefined,
        verifier_name: currentUser?.full_name,
        verifier_role: currentUser?.role,
        attachment_decisions: [{ id: attId, status: action === "approve" ? "approved" : "rejected", note }],
      });
      if (res?.success) {
        addToast(
          "success",
          action === "approve" ? "Dokumen Disetujui" : "Dokumen Ditolak",
          "Status verifikasi dokumen berhasil diperbarui."
        );
        await fetchAllData();
      } else {
        addToast("error", "Gagal Verifikasi", res?.message || "Terjadi kesalahan saat verifikasi.");
      }
    } catch {
      addToast("error", "Gagal Verifikasi", "Tidak dapat terhubung ke server.");
    } finally {
      setVerifyingAttId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-5 py-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-500/20 shrink-0">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-base font-black text-slate-900 tracking-tight">
              Monitoring Proses Pembayaran
            </h1>
            <p className="text-[11px] text-slate-500">
              Pantau kelengkapan master dokumen & progres verifikasi setiap pengajuan secara real-time.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setShowMasterModal(true)}
            title="Lihat Daftar Master Data Dokumen"
            className="inline-flex items-center justify-center p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition shadow-2xs cursor-pointer shrink-0"
          >
            <Eye className="h-4 w-4" />
          </button>
          <div className="relative w-full md:w-72">
            <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nomor surat / PPK..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 font-medium transition"
            />
          </div>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (4 cols): Daftar Pengajuan */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
              DAFTAR PENGAJUAN 
            </span>
          </div>

          {paginatedDocs.length > 0 ? (
            paginatedDocs.map((doc) => {
              const isSelected = selectedDoc?.id === doc.id;
              const stats = computeDocStats(doc);
              const badge = getDocBadge(doc.status);

              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedId(doc.id)}
                  className={`bg-white rounded-2xl p-4 border transition-all cursor-pointer ${
                    isSelected
                      ? "border-blue-500 ring-2 ring-blue-500/15 shadow-sm"
                      : "border-slate-200/90 hover:border-slate-300 shadow-2xs"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-xs font-black text-slate-900 truncate">
                        {doc.nomor_surat || `Pengajuan #${doc.id}`}
                      </h3>
                      {(doc.perihal || doc.nama_kegiatan) && (
                        <p className="text-[11px] font-semibold text-slate-700 mt-0.5 line-clamp-1" title={doc.perihal || doc.nama_kegiatan}>
                          {doc.perihal || doc.nama_kegiatan}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {doc.ppk_name || "PPK"} • Rp{" "}
                        {Number(doc.nilai_pembayaran || 0).toLocaleString("id-ID")}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* Kelengkapan */}
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 font-medium">
                      Kelengkapan:{" "}
                      <strong className="text-slate-900">
                        {stats.disetujui} / {stats.totalMaster}
                      </strong>{" "}
                      Disetujui
                    </span>
                    <span className="font-black text-slate-800">{stats.pct}%</span>
                  </div>

                  {/* Multi-segment progress bar */}
                  <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 border border-slate-200/70 overflow-hidden flex">
                    {stats.disetujui > 0 && (
                      <div
                        className="h-full"
                        style={{ width: `${(stats.disetujui / stats.totalMaster) * 100}%`, backgroundColor: "#10b981" }}
                      />
                    )}
                    {stats.ajuan_ulang > 0 && (
                      <div
                        className="h-full"
                        style={{ width: `${(stats.ajuan_ulang / stats.totalMaster) * 100}%`, backgroundColor: "#f59e0b" }}
                      />
                    )}
                    {stats.submit > 0 && (
                      <div
                        className="h-full"
                        style={{ width: `${(stats.submit / stats.totalMaster) * 100}%`, backgroundColor: "#3b82f6" }}
                      />
                    )}
                    {stats.ditolak > 0 && (
                      <div
                        className="h-full"
                        style={{ width: `${(stats.ditolak / stats.totalMaster) * 100}%`, backgroundColor: "#f43f5e" }}
                      />
                    )}
                  </div>

                  {/* Status count pills */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {stats.disetujui > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {stats.disetujui} Disetujui
                      </span>
                    )}
                    {stats.submit > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                        {stats.submit} Draft
                      </span>
                    )}
                    {stats.ditolak > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                        {stats.ditolak} Ditolak
                      </span>
                    )}
                    {stats.ajuan_ulang > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                        {stats.ajuan_ulang} Ajuan Ulang
                      </span>
                    )}
                    {stats.draft > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        {stats.draft} Belum Diupload
                      </span>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="truncate">{doc.unit_kerja || "PPK"}</span>
                    <span className="shrink-0">
                      Update {formatDateTimeID(doc.updated_at || doc.created_at)}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
              <Inbox className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs font-semibold">Tidak ada data pengajuan</p>
            </div>
          )}

          {/* Left Pagination */}
          {filteredDocs.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-2xs text-[11px] text-slate-500">
              <span>
                Menampilkan{" "}
                <strong className="text-slate-800">
                  {(safePage - 1) * pageSize + 1} -{" "}
                  {Math.min(safePage * pageSize, filteredDocs.length)}
                </strong>{" "}
                dari <strong className="text-slate-800">{filteredDocs.length}</strong> data
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold">
                  {safePage}
                </span>
                <span className="text-slate-500 font-medium">dari {totalPages}</span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-700 mb-2">Keterangan Warna Progres:</p>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] text-slate-600 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Disetujui
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Pengajuan Ulang
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" /> Draft
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Ditolak
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-300" /> Belum Diupload
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (8 cols): Detail + 5-Status Filter + Checklist Table */}
        <div className="lg:col-span-8 space-y-4">
          {selectedDoc && selectedStats ? (
            <>
              {/* Top Summary Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-base font-black text-slate-900">
                        {selectedDoc.nomor_surat || `Pengajuan #${selectedDoc.id}`}
                      </h2>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          getDocBadge(selectedDoc.status).cls
                        }`}
                      >
                        {getDocBadge(selectedDoc.status).label}
                      </span>
                    </div>
                    {(selectedDoc.perihal || selectedDoc.nama_kegiatan) && (
                      <p className="text-xs font-semibold text-slate-700 mt-1">
                        {selectedDoc.perihal || selectedDoc.nama_kegiatan}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500 mt-1">
                      {selectedDoc.ppk_name || "PPK"} • {selectedDoc.unit_kerja || "Unit Kerja"} •
                      Rp {Number(selectedDoc.nilai_pembayaran || 0).toLocaleString("id-ID")} • Update
                      terakhir: {formatDateTimeID(selectedDoc.updated_at || selectedDoc.created_at)}
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-slate-700">
                      Progres Kelengkapan Master Dokumen ({selectedStats.disetujui} /{" "}
                      {selectedStats.totalMaster} Disetujui)
                    </span>
                    <span className="font-black text-emerald-600">{selectedStats.pct}% Selesai</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 border border-slate-200/70 overflow-hidden flex">
                    {selectedStats.disetujui > 0 && (
                      <div
                        className="h-full"
                        style={{
                          width: `${(selectedStats.disetujui / selectedStats.totalMaster) * 100}%`,
                          backgroundColor: "#10b981",
                        }}
                      />
                    )}
                    {selectedStats.ajuan_ulang > 0 && (
                      <div
                        className="h-full"
                        style={{
                          width: `${(selectedStats.ajuan_ulang / selectedStats.totalMaster) * 100}%`,
                          backgroundColor: "#f59e0b",
                        }}
                      />
                    )}
                    {selectedStats.submit > 0 && (
                      <div
                        className="h-full"
                        style={{
                          width: `${(selectedStats.submit / selectedStats.totalMaster) * 100}%`,
                          backgroundColor: "#3b82f6",
                        }}
                      />
                    )}
                    {selectedStats.ditolak > 0 && (
                      <div
                        className="h-full"
                        style={{
                          width: `${(selectedStats.ditolak / selectedStats.totalMaster) * 100}%`,
                          backgroundColor: "#f43f5e",
                        }}
                      />
                    )}
                  </div>
                </div>

                <div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      {
                        key: "draft" as ItemStatusKey,
                        num: "01",
                        title: "Belum Diupload",
                        sub: "Belum dikirim",
                        count: selectedStats.draft,
                        color: "#94a3b8",
                        activeCls: "border-slate-400 bg-slate-50/80 ring-2 ring-slate-400/20 shadow-sm",
                        badgeCls: "bg-slate-100 text-slate-600",
                      },
                      {
                        key: "submit" as ItemStatusKey,
                        num: "02",
                        title: "Draft",
                        sub: "Review Biro 01",
                        count: selectedStats.submit,
                        color: "#3b82f6",
                        activeCls: "border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20 shadow-sm",
                        badgeCls: "bg-blue-50 text-blue-700",
                      },
                      {
                        key: "ditolak" as ItemStatusKey,
                        num: "03",
                        title: "Ditolak",
                        sub: "Perlu revisi",
                        count: selectedStats.ditolak,
                        color: "#f43f5e",
                        activeCls: "border-rose-500 bg-rose-50/60 ring-2 ring-rose-500/20 shadow-sm",
                        badgeCls: "bg-rose-50 text-rose-700",
                      },
                      {
                        key: "ajuan_ulang" as ItemStatusKey,
                        num: "04",
                        title: "Ajuan Ulang",
                        sub: "Revisi diajukan",
                        count: selectedStats.ajuan_ulang,
                        color: "#f59e0b",
                        activeCls: "border-amber-500 bg-amber-50/60 ring-2 ring-amber-500/20 shadow-sm",
                        badgeCls: "bg-amber-50 text-amber-700",
                      },
                      {
                        key: "disetujui" as ItemStatusKey,
                        num: "05",
                        title: "Disetujui",
                        sub: "Terverifikasi",
                        count: selectedStats.disetujui,
                        color: "#10b981",
                        activeCls: "border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20 shadow-sm",
                        badgeCls: "bg-emerald-50 text-emerald-700",
                      },
                    ].map((card) => {
                      const active = statusFilter === card.key;
                      const pct = Math.round((card.count / selectedStats.totalMaster) * 100);
                      return (
                        <button
                          key={card.key}
                          type="button"
                          onClick={() => {
                            setActiveTab("checklist");
                            setStatusFilter((prev) => (prev === card.key ? "all" : card.key));
                            setChecklistPage(1);
                          }}
                          className={`group relative overflow-hidden text-left p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-sm ${
                            active
                              ? card.activeCls
                              : "border-slate-200/80 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div
                            className={`absolute top-0 left-0 right-0 h-1 ${active ? "opacity-100" : "opacity-60 group-hover:opacity-100"} transition-opacity`}
                            style={{ backgroundColor: card.color }}
                          />
                          <div className="flex items-center justify-between mb-2 pt-0.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full ring-4 ring-slate-100/80"
                              style={{ backgroundColor: card.color }}
                            />
                            <span className="text-[10px] font-extrabold text-slate-400 tracking-wider">{card.num}</span>
                          </div>
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-xl font-black text-slate-900 tracking-tight">{card.count}</span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${card.badgeCls}`}>
                              {pct}%
                            </span>
                          </div>
                          <p className="text-xs font-extrabold text-slate-800 mt-1">{card.title}</p>
                          <p className="text-[10px] text-slate-400 font-medium">{card.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Tabbed Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
                {/* Tabs */}
                <div className="px-5 pt-3 border-b border-slate-100 flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("checklist")}
                    className={`pb-3 text-xs font-bold inline-flex items-center gap-2 border-b-2 transition cursor-pointer ${
                      activeTab === "checklist"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    <span>Pengumpulan Dokumen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("timeline")}
                    className={`pb-3 text-xs font-bold inline-flex items-center gap-2 border-b-2 transition cursor-pointer ${
                      activeTab === "timeline"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Riwayat</span>
                  </button>
                </div>

                {activeTab === "checklist" ? (
                  <div className="p-4 space-y-3">
                    {/* Filter Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="relative flex-1">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          value={checklistSearch}
                          onChange={(e) => {
                            setChecklistSearch(e.target.value);
                            setChecklistPage(1);
                          }}
                          placeholder="Cari nama dokumen master..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <span>Tampilkan:</span>
                          <select
                            value={checklistLimit}
                            onChange={(e) => {
                              setChecklistLimit(Number(e.target.value));
                              setChecklistPage(1);
                            }}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 font-bold text-xs"
                          >
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                            <th className="py-2.5 px-3 w-10">NO</th>
                            <th className="py-2.5 px-3">NAMA DOKUMEN & KATEGORI</th>
                            <th className="py-2.5 px-3 w-36">STATUS</th>
                            <th className="py-2.5 px-3 w-52">DOKUMEN</th>
                            <th className="py-2.5 px-3 w-48">CATATAN</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {paginatedChecklist.length > 0 ? (
                            paginatedChecklist.map((row) => {
                              const badge = STATUS_BADGE_MAP[row.status];
                              const att = row.attachment;
                              return (
                                <tr key={row.no} className="hover:bg-slate-50/60 transition">
                                  <td className="py-3 px-3 text-slate-400 font-bold">{row.no}</td>
                                  <td className="py-3 px-3">
                                    <p className="font-bold text-slate-800">{row.name}</p>
                                  </td>
                                  <td className="py-3 px-3">
                                    <span
                                      className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${badge.cls}`}
                                    >
                                      <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                                      {badge.label}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-[11px] text-slate-600">
                                    {att && att.file_path ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewDocModal({
                                            title: row.name,
                                            url: `${BACKEND_URL}${att.file_path}`,
                                          })
                                        }
                                        title="Preview Dokumen"
                                        className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition cursor-pointer"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                      </button>
                                    ) : row.officialMatch ? (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const oType = row.officialMatch!.officialType as GeneratorType;
                                          const signedFile =
                                            oType === "BAST"
                                              ? (selectedDoc as any).bast_signed_file
                                              : oType === "BAP"
                                              ? (selectedDoc as any).bap_signed_file
                                              : (selectedDoc as any).bapp_signed_file;
                                          if (signedFile) {
                                            setPreviewDocModal({
                                              title: `${row.name} (${oType})`,
                                              url: `${BACKEND_URL}${signedFile}`,
                                            });
                                            return;
                                          }
                                          const data =
                                            (selectedDoc as any).official_docs_data?.[oType]?.formData ||
                                            (selectedDoc as any).official_docs_data?.[oType] ||
                                            (oType === "BAST"
                                              ? (selectedDoc as any).bast_data || {}
                                              : oType === "BAP"
                                              ? (selectedDoc as any).bap_data || {}
                                              : (selectedDoc as any).bapp_data || {});
                                          const rawHtml = await getOfficialDocHtml(
                                            selectedDoc,
                                            oType,
                                            data,
                                            currentUser
                                          );
                                          const cleanHtml = rawHtml.replace(
                                            /<script>[\s\S]*?window\.print\(\);[\s\S]*?<\/script>/gi,
                                            ""
                                          );
                                          setPreviewDocModal({
                                            title: `${row.name} (${oType})`,
                                            html: cleanHtml,
                                          });
                                        }}
                                        title={`Preview ${row.officialMatch.label}`}
                                        className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition cursor-pointer"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                      </button>
                                    ) : (
                                      <span className="text-slate-400 text-[10px]">Belum diunggah</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-3 text-[11px] text-slate-500">
                                    {att ? (
                                      <p className="text-[11px] text-slate-600 break-words">
                                        {att.verification_note ||
                                          (row.status === "submit"
                                            ? "Menunggu review Biro 01."
                                            : row.status === "disetujui"
                                            ? "Terverifikasi Biro 01."
                                            : "-")}
                                      </p>
                                    ) : row.officialMatch ? (
                                      <p className="text-[11px] text-slate-600 break-words">
                                        {row.officialMatch.note ||
                                          (row.status === "disetujui"
                                            ? "Terverifikasi Biro 01."
                                            : "Menunggu review Biro 01.")}
                                      </p>
                                    ) : (
                                      <span className="text-slate-400">-</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                                Tidak ada dokumen master yang sesuai filter.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Table Footer Pagination */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                      <span>
                        Menampilkan{" "}
                        <strong className="text-slate-800">
                          {filteredChecklist.length === 0
                            ? 0
                            : (safeChecklistPage - 1) * checklistLimit + 1}{" "}
                          -{" "}
                          {Math.min(safeChecklistPage * checklistLimit, filteredChecklist.length)}
                        </strong>{" "}
                        dari <strong className="text-slate-800">{filteredChecklist.length}</strong>{" "}
                        dokumen
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safeChecklistPage <= 1}
                          onClick={() => setChecklistPage((p) => Math.max(1, p - 1))}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold">
                          {safeChecklistPage}
                        </span>
                        <span className="text-slate-500 font-medium">
                          dari {checklistTotalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safeChecklistPage >= checklistTotalPages}
                          onClick={() =>
                            setChecklistPage((p) => Math.min(checklistTotalPages, p + 1))
                          }
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Tab 2: Timeline Proses & Riwayat Status (Selaras dengan Detail Dokumen) */
                  <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Kiri: Timeline Proses */}
                    <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 p-4 bg-slate-50/30">
                      <h3 className="text-xs font-black text-slate-800 mb-4">Timeline Proses</h3>
                      <div className="max-h-[500px] overflow-y-auto pr-1">
                        <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                        {(() => {
                          const docLogs = (auditLogs || []).filter(
                            (l: AuditTrail) =>
                              l.document_id === selectedDoc.id ||
                              (selectedDoc.nomor_surat && l.nomor_surat === selectedDoc.nomor_surat)
                          );
                          const findLogIn = (list: AuditTrail[], pred: (l: AuditTrail) => boolean) =>
                            [...list].reverse().find(pred);

                          const latestSubmitLog = findLogIn(docLogs, (l) =>
                            String(l.action || "").toUpperCase().includes("SUBMIT")
                          );
                          const cycleLogs = latestSubmitLog
                            ? docLogs.filter(
                                (l) => new Date(l.created_at).getTime() >= new Date(latestSubmitLog.created_at).getTime()
                              )
                            : docLogs;

                          const chronoLogs = [...cycleLogs].sort(
                            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
                          );

                          const s = String(selectedDoc.status || "").toLowerCase();
                          const isRejected = s === "ditolak" || s === "dikembalikan";
                          const isApproved = s === "disetujui" || s === "selesai" || s === "done";
                          const activeIdx = getActiveStepIndex(selectedDoc.status);

                          const steps: any[] = [
                            { label: "Draft Dokumen", done: true, date: formatDateTimeID(selectedDoc.created_at) },
                            {
                              label: "Submit Dokumen",
                              done: activeIdx >= 1 || Boolean(latestSubmitLog),
                              date: latestSubmitLog
                                ? formatDateTimeID(latestSubmitLog.created_at)
                                : activeIdx >= 1
                                ? formatDateTimeID(selectedDoc.updated_at || selectedDoc.created_at)
                                : "Menunggu proses",
                            },
                          ];

                          let resubmitCount = 0;
                          chronoLogs.forEach((log) => {
                            const act = String(log.action || "").toUpperCase();
                            if (act === "REVIEW_DOCUMENT") {
                              steps.push({
                                label: resubmitCount > 0 ? `Review Pengajuan Ulang #${resubmitCount}` : "Review",
                                done: true,
                                date: formatDateTimeID(log.created_at),
                                oleh: log.user_name || (selectedDoc as any).verifikator_name,
                              });
                            } else if (act.includes("REJECT")) {
                              steps.push({
                                label: "Ditolak (Perlu Revisi)",
                                done: !isRejected,
                                rejected: isRejected,
                                date: formatDateTimeID(log.created_at),
                                oleh: log.user_name || (selectedDoc as any).verified_by_name,
                              });
                            } else if (act.includes("RESUBMIT") || String(log.new_status || "").toLowerCase() === "menunggu_verifikasi_ulang") {
                              resubmitCount++;
                              steps.push({
                                label: `Pengajuan Ulang PPK #${resubmitCount}`,
                                done: true,
                                date: formatDateTimeID(log.created_at),
                                oleh: log.user_name || selectedDoc.ppk_name,
                              });
                            } else if (act.includes("APPROVE")) {
                              steps.push({
                                label: "Disetujui",
                                done: true,
                                date: formatDateTimeID(log.created_at),
                                oleh: log.user_name || (selectedDoc as any).verified_by_name,
                              });
                            }
                          });

                          if (!isApproved && !chronoLogs.some((l) => String(l.action || "").toUpperCase().includes("APPROVE"))) {
                            steps.push({
                              label: "Disetujui",
                              done: false,
                              date: "",
                            });
                          }

                          return steps.map((st: any, idx: number) => (
                            <div key={idx} className="relative flex items-start gap-3">
                              <span
                                className={`absolute -left-6 top-0.5 h-5 w-5 rounded-full flex items-center justify-center border-2 ${
                                  st.rejected
                                    ? "bg-white border-rose-500 text-rose-500"
                                    : st.done
                                    ? "border-emerald-500 text-white"
                                    : "bg-white border-slate-300 text-slate-300"
                                }`}
                                style={
                                  st.done && !st.rejected
                                    ? { backgroundColor: "#10b981", borderColor: "#10b981" }
                                    : undefined
                                }
                              >
                                {st.rejected ? (
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{ backgroundColor: "#f43f5e" }}
                                  />
                                ) : st.done ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : null}
                              </span>
                              <div>
                                <p
                                  className={`text-xs font-bold ${
                                    st.rejected
                                      ? "text-rose-600"
                                      : st.done
                                      ? "text-slate-900"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {st.label}
                                </p>
                                {st.date && <p className="text-[11px] text-slate-400">{st.date}</p>}
                                {st.oleh && (
                                  <p className="text-[11px] text-slate-500 mt-1">
                                    Oleh:{" "}
                                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">
                                      {st.oleh}
                                    </span>
                                  </p>
                                )}
                              </div>
                            </div>
                          ));
                        })()}
                        </div>
                      </div>
                    </div>

                    {/* Kanan: Riwayat Status */}
                    <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 p-4 bg-white">
                      <h3 className="text-xs font-black text-slate-800 mb-4">Riwayat Status</h3>
                      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                        {(() => {
                          const docLogs = (auditLogs || []).filter(
                            (l: AuditTrail) =>
                              l.document_id === selectedDoc.id ||
                              (selectedDoc.nomor_surat && l.nomor_surat === selectedDoc.nomor_surat)
                          );
                          if (docLogs.length === 0) {
                            return (
                              <p className="text-xs text-slate-400 py-6 text-center">
                                Belum ada riwayat aktivitas untuk dokumen ini.
                              </p>
                            );
                          }
                          return docLogs.map((log: AuditTrail) => {
                            const act = String(log.action || "").toUpperCase();
                            const actionLabel =
                              act.includes("REJECT") || act.includes("TOLAK")
                                ? "Ditolak"
                                : act.includes("APPROVE") || act.includes("SETUJU")
                                ? "Disetujui"
                                : act.includes("REVIEW")
                                ? "Review"
                                : act.includes("SUBMIT")
                                ? "Submit Dokumen"
                                : act.includes("RESUBMIT") || act.includes("ULANG")
                                ? "Pengajuan Ulang"
                                : "Draft";
                            const roleLabel =
                              log.user_role === "biro_01"
                                ? "Biro 01"
                                : log.user_role === "ppk"
                                ? "PPK"
                                : log.user_role === "delegate"
                                ? "Delegate"
                                : log.user_role || "";
                            const badgeCls =
                              actionLabel === "Ditolak"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : actionLabel === "Disetujui"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-blue-50 text-blue-700 border-blue-200";
                            return (
                              <div
                                key={log.id}
                                className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md border ${badgeCls}`}>
                                    {actionLabel}
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    {formatDateTimeID(log.created_at)}
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-lg bg-white border border-slate-100 text-xs text-slate-700">
                                  <p>{log.description}</p>
                                  <p className="text-[11px] text-slate-400 mt-1.5">
                                    Oleh: {log.user_name || "Sistem"}
                                    {roleLabel ? ` (${roleLabel})` : ""}
                                  </p>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
              Pilih salah satu pengajuan di sebelah kiri untuk melihat detail monitoring.
            </div>
          )}
        </div>
      </div>

      {/* Modal Preview Dokumen */}
      {previewDocModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          onClick={() => setPreviewDocModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900 truncate">
                  {previewDocModal.title}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {previewDocModal.html && (
                  <button
                    type="button"
                    onClick={() => {
                      const iframe = document.getElementById("monitoring-preview-iframe") as HTMLIFrameElement | null;
                      iframe?.contentWindow?.print();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewDocModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 p-2">
              {previewDocModal.html ? (
                <iframe
                  id="monitoring-preview-iframe"
                  srcDoc={previewDocModal.html}
                  title={previewDocModal.title}
                  className="w-full h-full rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <iframe
                  src={previewDocModal.url}
                  title={previewDocModal.title}
                  className="w-full h-full rounded-xl border border-slate-200 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Daftar Master Data Dokumen */}
      {showMasterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setShowMasterModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Master Data Dokumen</h3>
                  <p className="text-[11px] text-slate-500">
                    Total {masterDocsList.length} jenis dokumen terdaftar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMasterModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {masterDocsList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {masterDocsList.map((item: any, idx: number) => (
                    <div
                      key={item.id ?? idx}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition min-w-0"
                    >
                      <span className="text-[11px] font-bold text-slate-400 shrink-0">
                        {idx + 1}.
                      </span>
                      <span
                        className="text-xs font-semibold text-slate-800 truncate"
                        title={item.nama || item.nama_dokumen || item.judul || "-"}
                      >
                        {item.nama || item.nama_dokumen || item.judul || "-"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-slate-400">
                  Belum ada data master dokumen.
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowMasterModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
