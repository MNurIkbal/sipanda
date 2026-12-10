import React from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Activity,
  Layers,
  Eye,
  RefreshCw,
  Sparkles,
  Send,
  Building,
  RotateCcw,
  CheckCheck,
  Plus,
  FolderOpen,
  ShieldCheck,
  Wallet,
  FileCheck2,
  BarChart3,
} from "lucide-react";
import { PaymentDocument, MonitoringStats, User } from "@/types/sipandu.types";

interface MonitoringDashboardProps {
  stats: MonitoringStats | null;
  documents: PaymentDocument[];
  currentUser: User | null;
  onNavigateToUpload: () => void;
  onNavigateToDocuments: () => void;
  onOpenVerify: (doc: PaymentDocument) => void;
  onOpenRevisi: (doc: PaymentDocument) => void;
  onOpenDetail: (doc: PaymentDocument) => void;
}

export const MonitoringDashboard: React.FC<MonitoringDashboardProps> = ({
  stats,
  documents,
  currentUser,
  onNavigateToUpload,
  onNavigateToDocuments,
  onOpenVerify,
  onOpenRevisi,
  onOpenDetail,
}) => {
  const router = useRouter();
  const getBadgeClass = (color: string) => {
    switch (color) {
      case "emerald":
      case "green":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-500/10";
      case "red":
        return "bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-500/10";
      case "amber":
        return "bg-amber-50 text-amber-700 border-amber-200 ring-1 ring-amber-500/10";
      case "orange":
        return "bg-orange-50 text-orange-700 border-orange-200 ring-1 ring-orange-500/10";
      case "indigo":
        return "bg-indigo-50 text-indigo-700 border-indigo-200 ring-1 ring-indigo-500/10";
      default:
        return "bg-blue-50 text-blue-700 border-blue-200 ring-1 ring-blue-500/10";
    }
  };

  // Hitung metrik real-time langsung dari daftar dokumen (selaras 100% dengan Timeline Proses di Detail Dokumen)
  const totalDocs = documents.length || stats?.total || 0;
  const draftCount = documents.filter((d) => d.status === "draft").length;
  const submitCount = documents.filter(
    (d) => d.status === "submit_dokumen" || d.status === "menunggu_verifikasi"
  ).length;
  const reviewCount = documents.filter(
    (d) => d.status === "review" || d.status === "sedang_diverifikasi"
  ).length;
  const resubmittedCount = documents.filter(
    (d) => d.status === "menunggu_verifikasi_ulang" || d.status === "pengajuan_ulang"
  ).length;
  const rejectedCount = documents.filter(
    (d) => d.status === "dikembalikan" || d.status === "ditolak"
  ).length;
  const approvedCount = documents.filter((d) =>
    [
      "lengkap_valid",
      "disetujui",
      "sedang_diproses",
      "pengajuan_kppn",
      "menunggu_pencairan",
      "dana_cair",
      "selesai",
    ].includes(d.status)
  ).length;

  const waitingVerificationTotal = submitCount + reviewCount + resubmittedCount;

  // Hitung rekap nilai nominal berdasarkan kelompok status timeline
  const totalNilaiKeseluruhan =
    documents.reduce((acc, cur) => acc + (Number(cur.nilai_pembayaran) || 0), 0) ||
    stats?.totalNilai ||
    0;

  const totalNilaiDraft = documents
    .filter((d) => d.status === "draft")
    .reduce((acc, cur) => acc + (Number(cur.nilai_pembayaran) || 0), 0);

  const totalNilaiSubmit = documents
    .filter((d) => ["submit_dokumen", "menunggu_verifikasi"].includes(d.status))
    .reduce((acc, cur) => acc + (Number(cur.nilai_pembayaran) || 0), 0);

  const totalNilaiReview = documents
    .filter((d) => ["review", "sedang_diverifikasi"].includes(d.status))
    .reduce((acc, cur) => acc + (Number(cur.nilai_pembayaran) || 0), 0);

  const totalNilaiPengajuanUlang = documents
    .filter((d) => ["menunggu_verifikasi_ulang", "pengajuan_ulang"].includes(d.status))
    .reduce((acc, cur) => acc + (Number(cur.nilai_pembayaran) || 0), 0);

  const totalNilaiDisetujui = documents
    .filter((d) =>
      [
        "lengkap_valid",
        "disetujui",
        "sedang_diproses",
        "pengajuan_kppn",
        "menunggu_pencairan",
        "dana_cair",
        "selesai",
      ].includes(d.status)
    )
    .reduce((acc, cur) => acc + (Number(cur.nilai_pembayaran) || 0), 0);

  const totalNilaiDitolak = documents
    .filter((d) => ["dikembalikan", "ditolak"].includes(d.status))
    .reduce((acc, cur) => acc + (Number(cur.nilai_pembayaran) || 0), 0);

  // Persentase penyelesaian verifikasi
  const approvalRate =
    totalDocs > 0 ? Math.round((approvedCount / totalDocs) * 100) : 0;

  // Ringkasan per Unit Kerja / Kategori teratas dari dokumen yang ada
  const unitMap = new Map<string, { count: number; nilai: number }>();
  documents.forEach((d) => {
    const unit = d.unit_kerja || "Unit Kerja Lainnya";
    const prev = unitMap.get(unit) || { count: 0, nilai: 0 };
    unitMap.set(unit, {
      count: prev.count + 1,
      nilai: prev.nilai + (Number(d.nilai_pembayaran) || 0),
    });
  });
  const topUnits = Array.from(unitMap.entries())
    .map(([name, val]) => ({ name, ...val }))
    .sort((a, b) => b.nilai - a.nilai)
    .slice(0, 4);

  const urgentDocs = documents.slice(0, 6);

  return (
    <div className="space-y-6 pb-8">
      {/* 1. HERO WELCOME BANNER MODERN */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-6 sm:p-8 text-white shadow-xl shadow-blue-950/15 border border-slate-800/80">
        {/* Decorative Mesh & Glow */}
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl pointer-events-none"></div>
        <div className="absolute right-1/4 -bottom-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none"></div>
        <div className="absolute left-1/3 top-0 h-40 w-40 rounded-full bg-cyan-400/10 blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight">
              Selamat Datang,{" "}
              <span className="bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent">
                {currentUser?.full_name || "Petugas"}!
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed">
              Pantau alur verifikasi kelengkapan berkas pengajuan pembayaran, status persetujuan Biro 01, serta realisasi pencairan anggaran secara real-time dan terintegrasi.
            </p>

          </div>

          {/* Right Highlight Financial & Completion Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 shrink-0 lg:min-w-[290px]">
            <div className="bg-white/10 backdrop-blur-xl border border-white/15 p-4 rounded-2xl shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200/90">
                  Total Nilai Pengajuan
                </span>
                <div className="p-2 rounded-xl bg-blue-500/20 border border-blue-400/20 text-cyan-300">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <div className="text-xl sm:text-2xl font-black text-white mt-1.5 tracking-tight">
                Rp {totalNilaiKeseluruhan.toLocaleString("id-ID")}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300 pt-2 border-t border-white/10">
                <span>Tingkat Persetujuan</span>
                <span className="font-extrabold text-emerald-300">{approvalRate}% Disetujui</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${(currentUser?.role === "biro_01" || currentUser?.role === "delegate") ? "xl:grid-cols-5" : "xl:grid-cols-6"} gap-4`}>
        <div
          className="group relative overflow-hidden rounded-2xl bg-white p-4 border border-slate-200/90 shadow-xs transition-all duration-300"
        >
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-slate-500/5 rounded-full blur-2xl group-hover:bg-slate-500/15 transition-all"></div>
          <div className="flex items-center justify-between mb-2.5 relative z-10">
            <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
              1. Draft Dokumen
            </span>
            <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-slate-700 group-hover:text-white transition-all duration-300 shadow-2xs">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 relative z-10">
            <span className="text-2xl font-black text-slate-900 tracking-tight group-hover:text-slate-700 transition-colors">
              {draftCount}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">berkas draft</span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 relative z-10">
            <span className="flex items-center gap-1 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
              Total: <strong className="text-slate-700">{totalDocs}</strong>
            </span>
          </div>
        </div>

        <div
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50/60 via-white to-white p-4 border border-amber-200/90 shadow-xs transition-all duration-300"
        >
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all"></div>
          <div className="flex items-center justify-between mb-2.5 relative z-10">
            <span className="text-[11px] font-extrabold text-amber-800 uppercase tracking-wider">
              2. Submit Dokumen
            </span>
            <div className="h-9 w-9 rounded-xl bg-amber-100/80 text-amber-700 flex items-center justify-center group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white transition-all duration-300 shadow-2xs">
              <Send className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 relative z-10">
            <span className="text-2xl font-black text-amber-600 tracking-tight">
              {submitCount}
            </span>
            <span className="text-[11px] font-semibold text-amber-700/70">disubmit</span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-amber-100/80 flex items-center justify-between text-[10px] text-amber-800/80 relative z-10">
            <span className="flex items-center gap-1 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
              Menunggu Review
            </span>
            <span className="font-bold text-amber-700">PPK → Biro</span>
          </div>
        </div>

        <div
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50/60 via-white to-white p-4 border border-blue-200/90 shadow-xs transition-all duration-300"
        >
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all"></div>
          <div className="flex items-center justify-between mb-2.5 relative z-10">
            <span className="text-[11px] font-extrabold text-blue-800 uppercase tracking-wider">
              3. Review (Biro 01)
            </span>
            <div className="h-9 w-9 rounded-xl bg-blue-100/80 text-blue-700 flex items-center justify-center group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 shadow-2xs">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 relative z-10">
            <span className="text-2xl font-black text-blue-600 tracking-tight">
              {reviewCount}
            </span>
            <span className="text-[11px] font-semibold text-blue-700/70">sedang direview</span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-blue-100/80 flex items-center justify-between text-[10px] text-blue-800/80 relative z-10">
            <span className="flex items-center gap-1 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></span>
              Pemeriksaan Berkas
            </span>
            <span className="font-bold text-blue-600">Biro 01</span>
          </div>
        </div>

        {/* Card 4: Ditolak (Perlu Revisi) - Disembunyikan untuk role biro_01 & delegate */}
        {currentUser?.role !== "biro_01" && currentUser?.role !== "delegate" && (
          <div
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-50/60 via-white to-white p-4 border border-rose-200/90 shadow-xs transition-all duration-300"
          >
            <div className="absolute -right-6 -top-6 w-20 h-20 bg-rose-500/10 rounded-full blur-2xl group-hover:bg-rose-500/20 transition-all"></div>
            <div className="flex items-center justify-between mb-2.5 relative z-10">
              <span className="text-[11px] font-extrabold text-rose-800 uppercase tracking-wider">
                4. Ditolak
              </span>
              <div className="h-9 w-9 rounded-xl bg-rose-100/80 text-rose-700 flex items-center justify-center group-hover:scale-110 group-hover:bg-rose-600 group-hover:text-white transition-all duration-300 shadow-2xs">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1.5 relative z-10">
              <span className="text-2xl font-black text-rose-600 tracking-tight">
                {rejectedCount}
              </span>
              <span className="text-[11px] font-semibold text-rose-700/70">perlu revisi</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-rose-100/80 flex items-center justify-between text-[10px] text-rose-800/80 relative z-10">
              <span className="flex items-center gap-1 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                Dikembalikan ke PPK
              </span>
              <span className="font-bold text-rose-600">Revisi</span>
            </div>
          </div>
        )}

        {/* Card 5: Pengajuan Ulang */}
        <div
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-50/60 via-white to-white p-4 border border-orange-200/90 shadow-xs transition-all duration-300"
        >
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-orange-500/10 rounded-full blur-2xl group-hover:bg-orange-500/20 transition-all"></div>
          <div className="flex items-center justify-between mb-2.5 relative z-10">
            <span className="text-[11px] font-extrabold text-orange-800 uppercase tracking-wider">
              {currentUser?.role === "biro_01" || currentUser?.role === "delegate" ? "4. Pengajuan Ulang" : "5. Pengajuan Ulang"}
            </span>
            <div className="h-9 w-9 rounded-xl bg-orange-100/80 text-orange-700 flex items-center justify-center group-hover:scale-110 group-hover:bg-orange-500 group-hover:text-white transition-all duration-300 shadow-2xs">
              <RotateCcw className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 relative z-10">
            <span className="text-2xl font-black text-orange-600 tracking-tight">
              {resubmittedCount}
            </span>
            <span className="text-[11px] font-semibold text-orange-700/70">diajukan ulang</span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-orange-100/80 flex items-center justify-between text-[10px] text-orange-800/80 relative z-10">
            <span className="flex items-center gap-1 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500"></span>
              Pasca Perbaikan PPK
            </span>
            <span className="font-bold text-orange-600">Verifikasi Ulang</span>
          </div>
        </div>

        {/* Card 6: Disetujui */}
        <div
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 p-4 text-white shadow-lg shadow-emerald-500/20 hover:shadow-2xl hover:shadow-emerald-500/30 hover:-translate-y-1 transition-all duration-300 cursor-pointer"
        >
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-xl group-hover:scale-125 transition-transform duration-500"></div>
          <div className="flex items-center justify-between mb-2.5 relative z-10">
            <span className="text-[11px] font-extrabold text-emerald-100 uppercase tracking-wider">
              {currentUser?.role === "biro_01" || currentUser?.role === "delegate" ? "5. Disetujui" : "6. Disetujui"}
            </span>
            <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-md text-white flex items-center justify-center group-hover:scale-110 group-hover:bg-white group-hover:text-emerald-600 transition-all duration-300 shadow-2xs">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 relative z-10">
            <span className="text-2xl font-black tracking-tight text-white">
              {approvedCount}
            </span>
            <span className="text-[11px] font-medium text-emerald-100">disetujui</span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center justify-between text-[10px] text-emerald-50 relative z-10 font-medium">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-200" />
              Lolos Verifikasi
            </span>
            <span className="font-bold text-white">{approvalRate}%</span>
          </div>
        </div>
      </div>

      {/* 3. ANALITIK DISTRIBUSI STATUS TIMELINE & RINGKASAN REALISASI ANGGARAN (2 KOLOM SEJAJAR) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Panel Kiri (Kolom 7 dari 12): Grafik Garis Tren Modern (Height & Width Pas dengan Card Kanan) */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between h-full">
          <div className="flex flex-col h-full">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 tracking-tight">
                      Grafik Tren &amp; Distribusi Status Dokumen
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Visualisasi grafik kurva garis alur berkas
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold border border-slate-200">
                    Total: {totalDocs} Berkas
                  </span>
                </div>
              </div>
            </div>

            {/* Area Line Chart SVG Full Height di dalam Card */}
            <div className="flex-1 flex flex-col justify-between pt-4">
              {(() => {
                const stages = [
                  { label: "1. Draft", value: draftCount, color: "#64748b", desc: "Berkas konsep awal PPK" },
                  { label: "2. Submit", value: submitCount, color: "#f59e0b", desc: "Menunggu pemeriksaan berkas" },
                  { label: "3. Review", value: reviewCount, color: "#3b82f6", desc: "Sedang diuji oleh Biro 01" },
                  ...(currentUser?.role !== "biro_01" && currentUser?.role !== "delegate"
                    ? [{ label: "4. Ditolak", value: rejectedCount, color: "#f43f5e", desc: "Dikembalikan untuk revisi PPK" }]
                    : []),
                  { label: (currentUser?.role === "biro_01" || currentUser?.role === "delegate") ? "4. Ulang" : "5. Ulang", value: resubmittedCount, color: "#f97316", desc: "Pasca revisi / perbaikan PPK" },
                  { label: (currentUser?.role === "biro_01" || currentUser?.role === "delegate") ? "5. Selesai" : "6. Selesai", value: approvedCount, color: "#10b981", desc: "Lolos verifikasi lengkap & valid" },
                ];

                const maxVal = Math.max(1, ...stages.map((s) => s.value));
                // Dimensi SVG Canvas Full Height & Proportion
                const width = 640;
                const height = 280;
                const paddingX = 20;
                const paddingY = 24;
                const innerWidth = width - paddingX * 2;
                const innerHeight = height - paddingY * 2;

                // Titik koordinat
                const step = stages.length > 1 ? innerWidth / (stages.length - 1) : innerWidth;
                const points = stages.map((s, idx) => {
                  const x = paddingX + idx * step;
                  const ratio = s.value / maxVal;
                  const y = height - paddingY - ratio * innerHeight;
                  return { ...s, x, y };
                });

                // Path kurva halus (Smooth Cubic Bezier)
                let pathD = `M ${points[0].x} ${points[0].y}`;
                for (let i = 0; i < points.length - 1; i++) {
                  const p0 = points[i];
                  const p1 = points[i + 1];
                  const midX = (p0.x + p1.x) / 2;
                  pathD += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
                }

                // Path area gradien di bawah kurva
                const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

                return (
                  <div className="flex-1 flex flex-col justify-between rounded-xl border border-slate-200/80 bg-gradient-to-b from-slate-50/40 via-white to-white p-3 sm:p-4">
                    {/* SVG Graphic dengan Tooltip Saat Disorot (Titik Diam / Tidak Bergerak) */}
                    <div className="relative w-full flex-1 flex items-center">
                      <svg
                        viewBox={`0 0 ${width} ${height}`}
                        className="w-full h-64 sm:h-72 lg:h-80 overflow-visible"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          {/* Gradien Area Bawah Garis */}
                          <linearGradient id="lineAreaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                            <stop offset="60%" stopColor="#6366f1" stopOpacity="0.10" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                          </linearGradient>

                          {/* Gradien Stroke Garis Utama */}
                          <linearGradient id="lineStrokeGradient" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#64748b" />
                            <stop offset="25%" stopColor="#f59e0b" />
                            <stop offset="50%" stopColor="#3b82f6" />
                            <stop offset="75%" stopColor="#f97316" />
                            <stop offset="100%" stopColor="#10b981" />
                          </linearGradient>

                          {/* Glow Filter */}
                          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#3b82f6" floodOpacity="0.25" />
                          </filter>
                        </defs>

                        {/* Garis Grid Horizontal */}
                        <line
                          x1={paddingX}
                          y1={paddingY}
                          x2={width - paddingX}
                          y2={paddingY}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                          strokeWidth="1.2"
                        />
                        <line
                          x1={paddingX}
                          y1={paddingY + innerHeight / 2}
                          x2={width - paddingX}
                          y2={paddingY + innerHeight / 2}
                          stroke="#e2e8f0"
                          strokeDasharray="4 4"
                          strokeWidth="1.2"
                        />
                        <line
                          x1={paddingX}
                          y1={height - paddingY}
                          x2={width - paddingX}
                          y2={height - paddingY}
                          stroke="#cbd5e1"
                          strokeWidth="1.5"
                        />

                        {/* Area Gradient Fill */}
                        <path d={areaD} fill="url(#lineAreaGradient)" />

                        {/* Garis Kurva Utama */}
                        <path
                          d={pathD}
                          fill="none"
                          stroke="url(#lineStrokeGradient)"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          filter="url(#glow)"
                        />

                        {/* Titik Point (Nodes) pada Garis - Diam / Tidak Berubah Ukuran Saat Hover */}
                        {points.map((pt, i) => (
                          <g key={i} className="cursor-pointer group">
                            {/* Area sensitif hover */}
                            <circle cx={pt.x} cy={pt.y} r="25" fill="transparent" />

                            {/* Garis Bantu Vertikal ke Dasar */}
                            <line
                              x1={pt.x}
                              y1={pt.y}
                              x2={pt.x}
                              y2={height - paddingY}
                              stroke={pt.color}
                              strokeDasharray="4 4"
                              strokeWidth="1.2"
                              opacity="0.35"
                            />

                            {/* Halo Lingkaran Luar (Statis, Tidak Membesar / Bergerak) */}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r="8"
                              fill={pt.color}
                              opacity="0.20"
                            />

                            {/* Titik Putih Utama dengan Border Warna (Statis) */}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r="5"
                              fill="#ffffff"
                              stroke={pt.color}
                              strokeWidth="3"
                            />

                            {/* Nilai Tetap Di Atas Titik */}
                            <text
                              x={pt.x}
                              y={Math.max(16, pt.y - 12)}
                              textAnchor="middle"
                              fontSize="11"
                              fontWeight="900"
                              fill={pt.color}
                              className="select-none pointer-events-none"
                            >
                              {pt.value}
                            </text>

                            {/* Tooltip Card Saat Titik Disorot / Hover (Hanya Tooltip yang Muncul) */}
                            <g className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none">
                              <rect
                                x={Math.min(width - 140, Math.max(10, pt.x - 70))}
                                y={Math.max(6, pt.y - 56)}
                                width="140"
                                height="40"
                                rx="10"
                                fill="#0f172a"
                                opacity="0.95"
                                filter="url(#glow)"
                              />
                              <text
                                x={Math.min(width - 70, Math.max(80, pt.x))}
                                y={Math.max(22, pt.y - 40)}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="800"
                                fill="#ffffff"
                              >
                                {pt.label}: {pt.value} Berkas
                              </text>
                              <text
                                x={Math.min(width - 70, Math.max(80, pt.x))}
                                y={Math.max(36, pt.y - 26)}
                                textAnchor="middle"
                                fontSize="9.5"
                                fontWeight="500"
                                fill="#94a3b8"
                              >
                                {totalDocs > 0 ? `${Math.round((pt.value / totalDocs) * 100)}% dari total` : "0%"}
                              </text>
                            </g>
                          </g>
                        ))}
                      </svg>
                    </div>

                    {/* Label Sumbu X yang Tertata Rapi */}
                    <div
                      className="grid gap-1.5 pt-3 border-t border-slate-100"
                      style={{
                        gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {stages.map((stg, i) => (
                        <div key={i} className="flex flex-col items-center text-center px-0.5">
                          <span className="text-[11px] sm:text-xs font-extrabold text-slate-800 truncate w-full">
                            {stg.label}
                          </span>
                          <span
                            className="text-[10px] font-black px-2 py-0.5 rounded-full mt-1 border border-slate-200/80 shadow-2xs truncate max-w-full"
                            style={{ color: stg.color, backgroundColor: `${stg.color}15` }}
                          >
                            {stg.value} Berkas
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Panel Kanan (Kolom 5 dari 12): Rekapitulasi Nilai Pembayaran (Tinggi dan Lebar Pas Sesuai Grid) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-xs">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight">
                    Rekapitulasi Nilai Pembayaran
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Akumulasi nominal anggaran per tahapan
                  </p>
                </div>
              </div>
            </div>

            {/* List Ringkasan Nominal Sesuai Timeline Status */}
            <div className="space-y-2 mt-3.5">
              {/* 1. Nilai Draft Dokumen */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-slate-600 text-white flex items-center justify-center shadow-xs">
                    <FileText className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">
                      Draft Dokumen
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">
                      {draftCount} berkas
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black text-slate-800">
                    Rp {totalNilaiDraft.toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              {/* 2. Nilai Submit Dokumen */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                    <Send className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-amber-950">
                      Submit Dokumen
                    </div>
                    <div className="text-[10px] text-amber-700 font-medium">
                      {submitCount} berkas
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black text-amber-700">
                    Rp {totalNilaiSubmit.toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              {/* 3. Nilai Review (Biro 01) */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/60 border border-blue-200/80">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-blue-950">
                      Review (Biro 01)
                    </div>
                    <div className="text-[10px] text-blue-700 font-medium">
                      {reviewCount} berkas
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black text-blue-700">
                    Rp {totalNilaiReview.toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              {/* 4. Nilai Ditolak - Disembunyikan untuk role biro_01 & delegate */}
              {currentUser?.role !== "biro_01" && currentUser?.role !== "delegate" && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/60 border border-rose-200/80">
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-rose-500 text-white flex items-center justify-center shadow-xs">
                      <AlertTriangle className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-rose-950">
                        Ditolak
                      </div>
                      <div className="text-[10px] text-rose-700 font-medium">
                        {rejectedCount} berkas
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-black text-rose-700">
                      Rp {totalNilaiDitolak.toLocaleString("id-ID")}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. Nilai Pengajuan Ulang */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-orange-50/60 border border-orange-200/80">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-orange-500 text-white flex items-center justify-center shadow-xs">
                    <RotateCcw className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-orange-950">
                      Pengajuan Ulang
                    </div>
                    <div className="text-[10px] text-orange-700 font-medium">
                      {resubmittedCount} berkas
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black text-orange-700">
                    Rp {totalNilaiPengajuanUlang.toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              {/* 6. Nilai Disetujui */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                    <CheckCheck className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-emerald-950">
                      Disetujui
                    </div>
                    <div className="text-[10px] text-emerald-700 font-medium">
                      {approvedCount} berkas
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black text-emerald-700">
                    Rp {totalNilaiDisetujui.toLocaleString("id-ID")}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Distribusi Unit Kerja Teratas */}
          {topUnits.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <div className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Unit Kerja / PPK Teraktif</span>
                <span>Nominal</span>
              </div>
              <div className="space-y-1.5">
                {topUnits.slice(0, 2).map((u) => (
                  <div
                    key={u.name}
                    className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-2 truncate pr-2">
                      <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="font-bold text-slate-700 truncate">{u.name}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-semibold">
                        {u.count} dok
                      </span>
                    </div>
                    <span className="font-extrabold text-slate-900 shrink-0">
                      Rp {u.nilai.toLocaleString("id-ID")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Grafik Lingkaran (Donut) & Grafik Batang Representasi Pengajuan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Grafik Lingkaran (Donut Chart) - Rekapitulasi Nilai Pembayaran */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">Grafik Lingkaran Nilai Pembayaran</h3>
            <p className="text-xs text-slate-500 mt-0.5">Proporsi nominal pembayaran per tahapan</p>
          </div>
          {(() => {
            const sumBy = (statuses: string[]) =>
              documents
                .filter((d) => statuses.includes(String(d.status || "").toLowerCase()))
                .reduce((acc, d) => acc + Number(d.nilai_pembayaran || 0), 0);

            const items = [
              { label: "Draft", nominal: sumBy(["draft"]), color: "#64748b" },
              { label: "Submit", nominal: sumBy(["submit_dokumen", "menunggu_verifikasi"]), color: "#f59e0b" },
              { label: "Review", nominal: sumBy(["review", "sedang_diproses", "diproses"]), color: "#3b82f6" },
              { label: "Ditolak", nominal: sumBy(["ditolak", "dikembalikan"]), color: "#f43f5e" },
              { label: "Pengajuan Ulang", nominal: sumBy(["pengajuan_ulang", "menunggu_verifikasi_ulang"]), color: "#f97316" },
              { label: "Disetujui", nominal: sumBy(["disetujui", "lengkap_valid", "selesai", "done"]), color: "#10b981" },
            ];
            const totalNominal = items.reduce((acc, it) => acc + it.nominal, 0);
            const sum = totalNominal || 1;
            const r = 35;
            const c = 2 * Math.PI * r;
            let offset = 0;

            return (
              <div className="flex flex-col sm:flex-row items-center gap-6 my-4">
                <div className="h-52 w-52 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                    <circle cx="70" cy="70" r={r} fill="none" stroke="#e2e8f0" strokeWidth="70" className="opacity-30" />
                    {items.map((it) => {
                      const seg = (it.nominal / sum) * c;
                      const dash = `${seg} ${c - seg}`;
                      const curOffset = offset;
                      offset += seg;
                      if (it.nominal === 0) return null;
                      return (
                        <circle
                          key={it.label}
                          cx="70"
                          cy="70"
                          r={r}
                          fill="none"
                          stroke={it.color}
                          strokeWidth="70"
                          strokeDasharray={dash}
                          strokeDashoffset={-curOffset}
                          strokeLinecap="butt"
                        />
                      );
                    })}
                  </svg>
                </div>
                <div className="flex-1 w-full space-y-2">
                  {items.map((it) => (
                    <div key={it.label} className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-700 truncate">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: it.color }} />
                        {it.label}
                      </span>
                      <span className="font-bold text-slate-900 shrink-0">
                        Rp {it.nominal.toLocaleString("id-ID")}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 mt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-600 uppercase">Total Nilai</span>
                    <span className="font-black text-slate-900">
                      Rp {totalNominal.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Grafik Batang Horizontal (Dokumen Pendukung & Berkas Resmi: Disetujui, Ditolak, Draft) */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900">Grafik Batang Status Dokumen</h3>
            <p className="text-xs text-slate-500 mt-0.5">Jumlah dokumen pendukung & berkas resmi (Disetujui, Ditolak, Draft)</p>
          </div>
          {(() => {
            let attApproved = 0;
            let attRejected = 0;
            let attDraft = 0;

            documents.forEach((doc) => {
              (doc.attachments || []).forEach((att: any) => {
                const v = String(att?.verification_status || "").toLowerCase();
                if (v === "approved" || v === "disetujui") attApproved++;
                else if (v === "rejected" || v === "ditolak") attRejected++;
                else attDraft++;
              });
              const verif = (doc as any).official_docs_verification || {};
              (["BAST", "BAP", "BAPP"] as const).forEach((t) => {
                const isGen =
                  t === "BAST" ? doc.bast_generated : t === "BAP" ? doc.bap_generated : doc.bapp_generated;
                if (!isGen) return;
                const v = String(verif[t]?.status || "").toLowerCase();
                if (v === "approved" || v === "disetujui") attApproved++;
                else if (v === "rejected" || v === "ditolak") attRejected++;
                else attDraft++;
              });
            });

            const bars = [
              { label: "Disetujui", count: attApproved, color: "bg-emerald-500" },
              { label: "Ditolak", count: attRejected, color: "bg-rose-500" },
              { label: "Draft", count: attDraft, color: "bg-blue-500" },
            ];
            const maxBar = Math.max(1, ...bars.map((b) => b.count));
            return (
              <div className="space-y-4 my-4">
                {bars.map((b) => {
                  const w = Math.round((b.count / maxBar) * 100);
                  return (
                    <div key={b.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">{b.label}</span>
                        <span className="font-black text-slate-900">{b.count} dokumen</span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${b.color} transition-all duration-300`} style={{ width: `${w}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-200 bg-gradient-to-r from-slate-50/80 via-white to-blue-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
              <FileCheck2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Daftar Dokumen Pembayaran Terkini
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pantauan berkas pengajuan terbaru beserta kelengkapan lampiran dokumen pendukungnya
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-extrabold text-[11px]">
                <th className="px-4 py-3.5 text-center w-12">No</th>
                <th className="px-5 py-3.5">Nomor Surat &amp; Perihal</th>
                <th className="px-5 py-3.5">Petugas / Unit Kerja</th>
                <th className="px-5 py-3.5">Nilai Pembayaran</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Dokumen Pendukung</th>
                <th className="px-5 py-3.5 text-center w-24">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {urgentDocs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    Belum ada data dokumen pembayaran yang terdaftar
                  </td>
                </tr>
              ) : (
                urgentDocs.map((doc, idx) => (
                  <tr key={doc.id} className="hover:bg-blue-50/30 transition">
                    <td className="px-4 py-3.5 text-center font-extrabold text-slate-700 whitespace-nowrap">
                      {idx + 1}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="font-extrabold text-blue-700">{doc.nomor_surat}</div>
                      <div className="text-slate-600 truncate max-w-xs mt-0.5">
                        {doc.nama_kegiatan || doc.perihal || "-"}
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900">{doc.ppk_name}</div>
                      <div className="text-slate-500 text-[11px]">{doc.unit_kerja}</div>
                    </td>

                    <td className="px-5 py-3.5 font-black text-slate-900 whitespace-nowrap">
                      Rp {Number(doc.nilai_pembayaran).toLocaleString("id-ID")}
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${getBadgeClass(
                          doc.legend_color
                        )}`}
                      >
                        {doc.status === "dana_cair" ||
                        doc.status === "selesai" ||
                        doc.status === "lengkap_valid" ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-current"></span>
                        )}
                        {doc.legend_status}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(doc)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold border border-slate-200 hover:border-blue-200 transition cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 text-blue-600" />
                        <span>{doc.attachments?.length || 0} Berkas</span>
                      </button>
                    </td>

                    <td className="px-5 py-3.5 text-center">
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(doc)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-blue-600 hover:border-blue-600 text-slate-700 hover:text-white font-bold text-xs transition shadow-2xs cursor-pointer"
                          title="Lihat Detail & Lampiran"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Detail</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
