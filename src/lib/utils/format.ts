import type {
  ItemCondition,
  ItemStatus,
  NeedStatus,
  NotificationType,
  ReportStatus,
  ReportTargetType,
  RequestStatus,
  SharingMethod,
  TransactionStatus,
} from "@/types/database";

export const SHARING_METHOD_LABELS: Record<SharingMethod, string> = {
  DONATION: "Donasi",
  BORROWING: "Pinjam",
  EXCHANGE: "Tukar",
};

export const SHARING_METHOD_DESCRIPTIONS: Record<SharingMethod, string> = {
  DONATION: "Diberikan gratis tanpa perlu dikembalikan.",
  BORROWING: "Dipinjam sementara dan dikembalikan sesuai tanggal kesepakatan.",
  EXCHANGE: "Ditukar dengan barang lain sesuai kesepakatan bersama.",
};

export const ITEM_CONDITION_LABELS: Record<ItemCondition, string> = {
  NEW: "Baru",
  LIKE_NEW: "Seperti Baru",
  GOOD: "Baik",
  FAIR: "Layak Pakai",
};

export const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  AVAILABLE: "Tersedia",
  PENDING: "Diproses",
  UNAVAILABLE: "Tidak Tersedia",
};

export const NEED_STATUS_LABELS: Record<NeedStatus, string> = {
  OPEN: "Dicari",
  FULFILLED: "Terpenuhi",
  CLOSED: "Ditutup",
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  PENDING: "Menunggu",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CANCELLED: "Dibatalkan",
  COMPLETED: "Selesai",
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  IN_PROGRESS: "Berlangsung",
  RETURN_SUBMITTED: "Menunggu Konfirmasi Kembali",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  OPEN: "Baru",
  REVIEWED: "Ditinjau",
  RESOLVED: "Selesai",
  DISMISSED: "Diabaikan",
};

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  ITEM: "Barang",
  NEED: "Kebutuhan",
  USER: "Pengguna",
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  REQUEST_RECEIVED: "Permintaan Masuk",
  REQUEST_APPROVED: "Disetujui",
  REQUEST_REJECTED: "Ditolak",
  REQUEST_CANCELLED: "Dibatalkan",
  BORROW_DUE_SOON: "Pengingat Kembali",
  ITEM_RETURNED: "Barang Kembali",
  TRANSACTION_COMPLETED: "Selesai",
  NEED_RESPONSE: "Bantuan Teman",
  OFFER_COUNTERED: "Negosiasi Harga",
  SYSTEM: "Info",
};

export function formatRupiah(amount: number | null | undefined): string {
  if (typeof amount !== "number" || Number.isNaN(amount)) return "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeID(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRelativeTimeID(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return "Baru saja";
  if (diffMinutes < 60) return `${diffMinutes} mnt lalu`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return formatDateID(date);
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return "GF";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function normalizeSupabaseError(error: unknown, fallback = "Terjadi kendala. Silakan coba lagi."): string {
  if (!error) return fallback;
  const message =
    typeof error === "string"
      ? error
      : typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : fallback;

  if (message.includes("Invalid login credentials")) {
    return "Email atau kata sandi belum sesuai.";
  }
  if (message.includes("Email not confirmed")) {
    return "Email belum diverifikasi. Cek kotak masuk emailmu.";
  }
  if (message.includes("User already registered")) {
    return "Email ini sudah terdaftar. Silakan langsung masuk.";
  }
  if (message.includes("profiles_nim_key")) {
    return "NIM tersebut sudah terdaftar pada akun lain.";
  }
  if (message.includes("uq_item_requests_active_per_user")) {
    return "Kamu sudah punya permintaan aktif untuk barang ini.";
  }
  if (message.includes("uq_item_requests_single_approved")) {
    return "Barang ini sudah disetujui untuk mahasiswa lain.";
  }
  if (message.includes("row-level security policy")) {
    return "Kamu tidak memiliki akses untuk tindakan ini.";
  }
  return message || fallback;
}
