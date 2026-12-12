"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeSupabaseError } from "@/lib/utils/format";
import {
  counterBuyoutOfferSchema,
  createBuyoutRequestSchema,
  createItemRequestSchema,
} from "@/lib/validations/schemas";
import type { ActionResult } from "@/types/database";

export async function createItemRequestAction(
  rawInput: unknown,
): Promise<ActionResult<{ requestId: string }>> {
  const parsed = createItemRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali detail permintaan Anda.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const v = parsed.data;
  const { data, error } = await supabase.rpc("create_item_request", {
    p_item_id: v.item_id,
    p_message: v.message,
    p_borrow_start_date: v.sharing_method === "BORROWING" ? v.borrow_start_date || null : null,
    p_borrow_end_date: v.sharing_method === "BORROWING" ? v.borrow_end_date || null : null,
    p_exchange_item_title: v.sharing_method === "EXCHANGE" ? v.exchange_item_title || null : null,
    p_exchange_item_description:
      v.sharing_method === "EXCHANGE" ? v.exchange_item_description || null : null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengirim permintaan."),
    };
  }

  const requestId = String(data);
  revalidatePath(`/items/${v.item_id}`);
  revalidatePath("/activity");
  revalidatePath("/notifications");
  return {
    success: true,
    message: "Permintaan berhasil dikirim ke pemilik barang.",
    data: { requestId },
  };
}

export async function approveItemRequestAction(
  requestId: string,
  ownerNote?: string,
  handoverNote?: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { error } = await supabase.rpc("approve_item_request", {
    p_request_id: requestId,
    p_owner_note: ownerNote?.trim() || null,
    p_handover_note: handoverNote?.trim() || null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal menyetujui permintaan."),
    };
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/activity");
  revalidatePath("/explore");
  revalidatePath("/notifications");
  return { success: true, message: "Permintaan disetujui. Koordinasikan serah terima dengan pemohon." };
}

export async function rejectItemRequestAction(
  requestId: string,
  ownerNote?: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { error } = await supabase.rpc("reject_item_request", {
    p_request_id: requestId,
    p_owner_note: ownerNote?.trim() || null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal menolak permintaan."),
    };
  }

  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/activity");
  revalidatePath("/notifications");
  return { success: true, message: "Permintaan telah ditolak." };
}

export async function cancelItemRequestAction(requestId: string): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { error } = await supabase.rpc("cancel_item_request", {
    p_request_id: requestId,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal membatalkan permintaan."),
    };
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/activity");
  revalidatePath("/explore");
  return { success: true, message: "Permintaan berhasil dibatalkan." };
}

export async function confirmHandoverAction(
  requestId: string,
  handoverLocation?: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { data, error } = await supabase.rpc("confirm_handover", {
    p_request_id: requestId,
    p_handover_location: handoverLocation?.trim() || null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengonfirmasi serah terima."),
    };
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/activity");
  revalidatePath("/profile");
  revalidatePath("/notifications");

  const completed = data === "COMPLETED";
  return {
    success: true,
    message: completed
      ? "Serah terima selesai dan transaksi dinyatakan selesai."
      : "Konfirmasi serah terima Anda tersimpan. Menunggu konfirmasi pihak lainnya.",
  };
}

export async function confirmBorrowReturnByBorrowerAction(
  requestId: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { error } = await supabase.rpc("confirm_borrow_return_by_borrower", {
    p_request_id: requestId,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal menandai pengembalian barang."),
    };
  }

  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/activity");
  revalidatePath("/notifications");
  return {
    success: true,
    message: "Pengembalian telah ditandai. Menunggu konfirmasi penerimaan kembali dari pemilik.",
  };
}

export async function confirmBorrowReturnByOwnerAction(
  requestId: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { error } = await supabase.rpc("confirm_borrow_return_by_owner", {
    p_request_id: requestId,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengonfirmasi pengembalian barang."),
    };
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/activity");
  revalidatePath("/explore");
  revalidatePath("/profile");
  revalidatePath("/notifications");
  return {
    success: true,
    message: "Pengembalian barang dikonfirmasi. Transaksi selesai dan barang kembali tersedia.",
  };
}

export async function createBuyoutRequestAction(
  rawInput: unknown,
): Promise<ActionResult<{ requestId: string }>> {
  const parsed = createBuyoutRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali nominal penawaran dan pesan Anda.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { data, error } = await supabase.rpc("create_buyout_request", {
    p_item_id: parsed.data.item_id,
    p_offered_price: parsed.data.offered_price,
    p_message: parsed.data.message,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengirim penawaran tawar beli."),
    };
  }

  const requestId = String(data);
  revalidatePath(`/items/${parsed.data.item_id}`);
  revalidatePath("/activity");
  revalidatePath("/notifications");
  return {
    success: true,
    message: "Penawaran tawar beli berhasil dikirim ke pemilik barang.",
    data: { requestId },
  };
}

export async function counterBuyoutOfferAction(
  rawInput: unknown,
): Promise<ActionResult<{ round: number }>> {
  const parsed = counterBuyoutOfferSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali nominal harga balasan Anda.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { data, error } = await supabase.rpc("counter_buyout_offer", {
    p_request_id: parsed.data.request_id,
    p_new_price: parsed.data.new_price,
    p_note: parsed.data.note || null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengirim harga balasan."),
    };
  }

  revalidatePath(`/requests/${parsed.data.request_id}`);
  revalidatePath("/activity");
  revalidatePath("/notifications");
  return {
    success: true,
    message: "Harga balasan berhasil dikirim.",
    data: { round: Number(data) },
  };
}

export async function acceptBuyoutOfferAction(
  requestId: string,
  handoverNote?: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  if (!supabase) {
    return { success: false, error: "Konfigurasi Supabase belum diisi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Silakan masuk terlebih dahulu." };
  }

  const { error } = await supabase.rpc("accept_buyout_offer", {
    p_request_id: requestId,
    p_handover_note: handoverNote?.trim() || null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal menyepakati penawaran harga."),
    };
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath(`/requests/${requestId}`);
  revalidatePath("/activity");
  revalidatePath("/explore");
  revalidatePath("/notifications");
  return {
    success: true,
    message: "Harga disepakati. Silakan koordinasikan serah terima di kampus.",
  };
}
