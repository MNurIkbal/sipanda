"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, ShieldAlert, FileText, Calendar, Building2, User, Loader2 } from "lucide-react";
import { decryptDocId } from "@/lib/cryptoId";

interface VerificationData {
  id: number;
  nomor_surat: string;
  perihal?: string;
  nama_kegiatan?: string;
  ppk_name: string;
  unit_kerja: string;
  nilai_pembayaran: number;
  status: string;
  legend_status: string;
  verified_by_name?: string | null;
  verified_by_unit?: string | null;
  verified_by_role?: string | null;
  tanggal_verifikasi?: string | null;
  catatan_verifikasi?: string | null;
}

function VerifyContent() {
  const params = useParams();
  const docId = params?.id;
  const [data, setData] = useState<VerificationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!docId) return;
    const fetchDoc = async () => {
      try {
        setLoading(true);
        // Dekripsi token ID dari parameter URL (mendukung hex token terenkripsi maupun ID numerik)
        const paramStr = Array.isArray(docId) ? docId[0] : String(docId);
        const resolvedId = decryptDocId(paramStr);

        if (!resolvedId) {
          setError("Tanda tangan digital tidak valid atau tautan verifikasi rusak.");
          setLoading(false);
          return;
        }

        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
        const res = await fetch(`${apiBase}/documents/${resolvedId}`);
        const json = await res.json();
        if (json.success && json.data) {
          setData(json.data);
        } else {
          setError(json.message || "Dokumen tidak ditemukan atau belum diverifikasi.");
        }
      } catch (err: any) {
        setError("Gagal memuat informasi verifikasi dokumen.");
      } finally {
        setLoading(false);
      }
    };

    fetchDoc();
  }, [docId]);

  const formatDateIndo = (dateStr?: string | null) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      return `${day}-${month}-${year} ${hours}:${minutes}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 antialiased">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
            <p className="text-sm font-semibold text-slate-500">Memverifikasi keaslian dokumen...</p>
          </div>
        ) : error || !data ? (
          <div className="p-8 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <ShieldAlert className="h-9 w-9" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Dokumen Tidak Valid</h2>
              <p className="text-xs text-slate-500 mt-1">{error || "Informasi dokumen tidak dapat ditemukan."}</p>
            </div>
          </div>
        ) : (
          <div className="p-8 space-y-6">
            {/* Kartu Ikon Centang Hijau */}
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="h-12 w-12 text-white stroke-[2.5]" />
              </div>
            </div>

            {/* Waktu Penandatanganan */}
            <div className="text-center space-y-1">
              <div className="text-xs font-semibold text-slate-400">Waktu Penandatanganan</div>
              <div className="text-base font-extrabold text-slate-900">
                {formatDateIndo(data.tanggal_verifikasi)}
              </div>
            </div>

            {/* Nama Verifikator */}
            <div className="text-center space-y-1">
              <div className="text-xs font-semibold text-slate-400">Nama</div>
              <div className="text-base font-extrabold text-slate-900">
                {data.verified_by_name || "Biro 01 Keuangan"}
              </div>
            </div>

            {/* Unit Kerja */}
            <div className="text-center space-y-1">
              <div className="text-xs font-semibold text-slate-400">Unit Kerja</div>
              <div className="text-sm font-extrabold text-slate-800">
                {data.verified_by_unit || "Biro Perencanaan & Keuangan"}
              </div>
            </div>

            {/* Jabatan */}
            <div className="text-center space-y-1">
              <div className="text-xs font-semibold text-slate-400">Jabatan</div>
              <div className="text-sm font-extrabold text-slate-800">
                {data.verified_by_role === "biro_01" ? "Verifikator Biro 01 Keuangan" : data.verified_by_role || "Verifikator Keuangan"}
              </div>
            </div>

            {/* Detail Dokumen Resmi */}
            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-1.5">
                <div className="flex justify-between items-center text-slate-500">
                  <span>Nomor Dokumen:</span>
                  <span className="font-bold text-slate-800">{data.nomor_surat}</span>
                </div>
                <div className="flex justify-between items-center text-slate-500">
                  <span>PPK / Unit:</span>
                  <span className="font-bold text-slate-800">{data.ppk_name}</span>
                </div>
                <div className="flex justify-between items-center text-slate-500">
                  <span>Status Dokumen:</span>
                  <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {data.legend_status || "Disetujui"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
        </div>
      }
    >
      <VerifyContent />
    </Suspense>
  );
}
