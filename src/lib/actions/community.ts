"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeSupabaseError, slugifyCategory } from "@/lib/utils/format";
import { categoryFormSchema, reportSchema } from "@/lib/validations/schemas";
import type { ActionResult, ReportStatus, UserRole } from "@/types/database";

async function assertAdminServerSide() {
  const supabase = await createClient();
  if (!supabase) {
    return { error: "Konfigurasi Supabase belum diisi.", supabase: null, userId: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Silakan masuk terlebih dahulu.", supabase: null, userId: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "ADMIN" || profile.is_suspended) {
    return { error: "Akses ditolak. Hanya administrator yang diizinkan.", supabase: null, userId: null };
  }

  return { error: null, supabase, userId: user.id };
}

export async function markNotificationReadAction(notificationId: string): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) return { success: false, error: "Konfigurasi Supabase belum diisi." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Silakan masuk terlebih dahulu." };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: normalizeSupabaseError(error, "Gagal memperbarui notifikasi.") };
  }

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) return { success: false, error: "Konfigurasi Supabase belum diisi." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Silakan masuk terlebih dahulu." };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (error) {
    return { success: false, error: normalizeSupabaseError(error, "Gagal menandai notifikasi.") };
  }

  revalidatePath("/notifications");
  revalidatePath("/", "layout");
  return { success: true, message: "Semua notifikasi ditandai sudah dibaca." };
}

export async function submitReportAction(rawInput: unknown): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali detail laporan Anda.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) return { success: false, error: "Konfigurasi Supabase belum diisi." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Silakan masuk terlebih dahulu." };

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: parsed.data.target_type,
    target_id: parsed.data.target_id,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
    status: "OPEN",
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengirim laporan."),
    };
  }

  revalidatePath("/admin");
  return {
    success: true,
    message: "Laporan berhasil dikirim dan akan segera ditinjau oleh administrator.",
  };
}

export async function adminCreateCategoryAction(rawInput: unknown): Promise<ActionResult> {
  const auth = await assertAdminServerSide();
  if (auth.error || !auth.supabase) return { success: false, error: auth.error ?? "Akses ditolak." };

  const rawObj = (typeof rawInput === "object" && rawInput !== null ? rawInput : {}) as Record<
    string,
    unknown
  >;
  const nameStr = typeof rawObj.name === "string" ? rawObj.name : "";
  const providedSlug = typeof rawObj.slug === "string" && rawObj.slug.trim() ? rawObj.slug : slugifyCategory(nameStr);

  const parsed = categoryFormSchema.safeParse({
    ...rawObj,
    slug: providedSlug,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali data kategori.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { error } = await auth.supabase.from("categories").insert({
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description || null,
    icon_name: parsed.data.icon_name,
    sort_order: parsed.data.sort_order,
    is_active: parsed.data.is_active,
  });

  if (error) {
    return { success: false, error: normalizeSupabaseError(error, "Gagal menambahkan kategori.") };
  }

  revalidateTag("categories", "max");
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/explore");
  revalidatePath("/needs");
  return { success: true, message: "Kategori baru berhasil ditambahkan." };
}

export async function adminToggleCategoryAction(
  categoryId: string,
  isActive: boolean,
): Promise<ActionResult> {
  const auth = await assertAdminServerSide();
  if (auth.error || !auth.supabase) return { success: false, error: auth.error ?? "Akses ditolak." };

  const { error } = await auth.supabase
    .from("categories")
    .update({ is_active: isActive })
    .eq("id", categoryId);

  if (error) {
    return { success: false, error: normalizeSupabaseError(error, "Gagal memperbarui kategori.") };
  }

  revalidateTag("categories", "max");
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/explore");
  return {
    success: true,
    message: isActive ? "Kategori diaktifkan kembali." : "Kategori dinonaktifkan.",
  };
}

export async function adminModerateItemAction(
  itemId: string,
  isRemoved: boolean,
): Promise<ActionResult> {
  const auth = await assertAdminServerSide();
  if (auth.error || !auth.supabase) return { success: false, error: auth.error ?? "Akses ditolak." };

  const { error } = await auth.supabase
    .from("items")
    .update({
      is_removed: isRemoved,
      status: isRemoved ? "UNAVAILABLE" : "AVAILABLE",
    })
    .eq("id", itemId);

  if (error) {
    return { success: false, error: normalizeSupabaseError(error, "Gagal memoderasi barang.") };
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/explore");
  revalidatePath("/home");
  return {
    success: true,
    message: isRemoved ? "Listing barang berhasil diturunkan." : "Listing barang dipulihkan.",
  };
}

export async function adminUpdateUserAction(
  targetUserId: string,
  isSuspended: boolean,
  reason?: string,
  role?: UserRole,
): Promise<ActionResult> {
  const auth = await assertAdminServerSide();
  if (auth.error || !auth.supabase) return { success: false, error: auth.error ?? "Akses ditolak." };

  const { error } = await auth.supabase.rpc("admin_update_user_status", {
    p_target_user_id: targetUserId,
    p_is_suspended: isSuspended,
    p_suspended_reason: reason?.trim() || null,
    p_role: role ?? null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal memperbarui status pengguna."),
    };
  }

  revalidateTag("items", "max");
  revalidateTag("needs", "max");
  revalidatePath("/admin");
  return {
    success: true,
    message: isSuspended ? "Akun pengguna telah ditangguhkan." : "Status pengguna berhasil diperbarui.",
  };
}

export async function adminUpdateReportAction(
  reportId: string,
  status: ReportStatus,
  adminNotes?: string,
): Promise<ActionResult> {
  const auth = await assertAdminServerSide();
  if (auth.error || !auth.supabase || !auth.userId) {
    return { success: false, error: auth.error ?? "Akses ditolak." };
  }

  const { error } = await auth.supabase
    .from("reports")
    .update({
      status,
      admin_notes: adminNotes?.trim() || null,
      resolved_by: auth.userId,
    })
    .eq("id", reportId);

  if (error) {
    return { success: false, error: normalizeSupabaseError(error, "Gagal memperbarui laporan.") };
  }

  revalidatePath("/admin");
  return { success: true, message: "Status laporan berhasil diperbarui." };
}
