export interface User {
  id: number;
  email: string;
  full_name: string;
  nip?: string;
  role: 'biro_01' | 'ppk' | 'superadmin' | 'delegate';
  delegate_for_user_id?: number | null;
  delegate_for_name?: string | null;
  unit_kerja?: string;
  phone?: string;
  avatar_url?: string;
  is_active?: boolean;
}

export interface Attachment {
  id: number;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type?: string;
  document_type?: string;
  nomor_dokumen?: string;
  tanggal_dokumen?: string | null;
  nilai_pembayaran?: number;
  uraian?: string;
  nama_perusahaan?: string;
  params?: Record<string, any>;
  metadata?: Record<string, any>;
  verification_status?: "pending" | "approved" | "rejected";
  verification_note?: string;
}

export interface PaymentDocument {
  id: number;
  nomor_surat: string;
  nomor_agenda?: string;
  nama_kegiatan: string;
  kategori: string;
  ppk_name: string;
  unit_kerja: string;
  nilai_pembayaran: number;
  tanggal_pengajuan: string;

  jenis_dokumen?: string;
  jenis_tagihan?: string;
  kategori_pengadaan?: "Pengadaan Barang / Jasa" | "Harwat(Pemeliharaan dan Perawatan)" | string;
  perihal?: string;
  tanggal_dokumen?: string | null;
  tanggal_diterima?: string;
  pihak_eksternal?: string;
  keterangan?: string;

  status: string;
  bast_generated?: boolean;
  bap_generated?: boolean;
  bapp_generated?: boolean;
  ppd_generated?: boolean;
  official_docs_data?: Record<string, any>;
  official_docs_verification?: Record<string, { status: string; note?: string }>;
  catatan_revisi?: string;
  catatan_verifikasi?: string;
  catatan_perbaikan?: string;
  tanggal_verifikasi?: string | null;
  verified_by_name?: string | null;
  verified_by_unit?: string | null;
  verified_by_role?: string | null;
  legend_status: string;
  legend_color: string;
  attachments: Attachment[];
  created_at?: string;
  updated_at?: string;
}

export interface AuditTrail {
  id: number;
  document_id?: number | null;
  nomor_surat?: string;
  user_name: string;
  user_role: string;
  action: string;
  description: string;
  previous_status?: string | null;
  new_status?: string | null;
  created_at: string;
}

export interface MonitoringStats {
  total: number;
  menunggu: number;
  diverifikasi?: number;
  dikembalikan: number;
  revisiUlang?: number;
  lengkapValid: number;
  sedangDiproses: number;
  pengajuanKPPN: number;
  menungguPencairan: number;
  danaCair: number;
  totalNilai: number;
  aging?: {
    [key: string]: number;
  };
}

export interface AppNotification {
  id: string;
  document_id: number;
  nomor_surat: string;
  perihal?: string;
  title: string;
  message: string;
  type: "new_submission" | "resubmission" | "approved" | "rejected" | "info";
  timestamp: string;
  read: boolean;
  target_role: "biro_01" | "ppk" | "all";
}

export interface MasterItem {
  id: number;
  nama: string;
  kategori?: string | null;
  jenis_dokumen?: string | null;
  status?: string;
  keterangan?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}
