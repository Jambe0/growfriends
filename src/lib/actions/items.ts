"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeSupabaseError } from "@/lib/utils/format";
import { itemFormSchema } from "@/lib/validations/schemas";
import type { ActionResult } from "@/types/database";

export async function createItemAction(rawInput: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = itemFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali informasi barang Anda.",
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

  const values = parsed.data;
  const borrowMaxDays =
    values.sharing_method === "BORROWING" && typeof values.borrow_max_days === "number"
      ? values.borrow_max_days
      : null;
  const allowBuyout = values.sharing_method !== "DONATION" && Boolean(values.allow_buyout);
  const buyoutReferencePrice =
    allowBuyout && typeof values.buyout_reference_price === "number"
      ? values.buyout_reference_price
      : null;

  const { data: created, error: insertError } = await supabase
    .from("items")
    .insert({
      owner_id: user.id,
      category_id: values.category_id,
      title: values.title,
      description: values.description,
      condition: values.condition,
      sharing_method: values.sharing_method,
      status: "AVAILABLE",
      location_note: values.location_note || null,
      borrow_max_days: borrowMaxDays,
      exchange_preference: values.sharing_method === "EXCHANGE" ? values.exchange_preference || null : null,
      allow_buyout: allowBuyout,
      buyout_reference_price: buyoutReferencePrice,
    })
    .select("id")
    .single();

  if (insertError || !created) {
    return {
      success: false,
      error: normalizeSupabaseError(insertError, "Gagal mempublikasikan barang."),
    };
  }

  if (values.images.length > 0) {
    const imageRows = values.images.map((img, index) => ({
      item_id: created.id,
      storage_path: img.storage_path,
      public_url: img.public_url,
      sort_order: index,
    }));

    const { error: imageError } = await supabase.from("item_images").insert(imageRows);
    if (imageError) {
      return {
        success: false,
        error: normalizeSupabaseError(imageError, "Barang dibuat, tetapi gagal menyimpan lampiran gambar."),
        data: { id: created.id },
      };
    }
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath("/home");
  revalidatePath("/explore");
  revalidatePath("/profile");
  return {
    success: true,
    message: "Barang berhasil dipublikasikan ke GrowFriends.",
    data: { id: created.id },
  };
}

export async function updateItemAction(
  itemId: string,
  rawInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = itemFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali informasi barang Anda.",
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

  const { data: existing } = await supabase
    .from("items")
    .select("id, owner_id, status")
    .eq("id", itemId)
    .maybeSingle();

  if (!existing || existing.owner_id !== user.id) {
    return { success: false, error: "Anda tidak memiliki izin untuk mengubah barang ini." };
  }

  const values = parsed.data;
  const borrowMaxDays =
    values.sharing_method === "BORROWING" && typeof values.borrow_max_days === "number"
      ? values.borrow_max_days
      : null;
  const allowBuyout = values.sharing_method !== "DONATION" && Boolean(values.allow_buyout);
  const buyoutReferencePrice =
    allowBuyout && typeof values.buyout_reference_price === "number"
      ? values.buyout_reference_price
      : null;

  const nextStatus =
    existing.status === "PENDING"
      ? "PENDING"
      : values.status ?? existing.status;

  const { error: updateError } = await supabase
    .from("items")
    .update({
      category_id: values.category_id,
      title: values.title,
      description: values.description,
      condition: values.condition,
      sharing_method: values.sharing_method,
      status: nextStatus,
      location_note: values.location_note || null,
      borrow_max_days: borrowMaxDays,
      exchange_preference: values.sharing_method === "EXCHANGE" ? values.exchange_preference || null : null,
      allow_buyout: allowBuyout,
      buyout_reference_price: buyoutReferencePrice,
    })
    .eq("id", itemId)
    .eq("owner_id", user.id);

  if (updateError) {
    return {
      success: false,
      error: normalizeSupabaseError(updateError, "Gagal memperbarui barang."),
    };
  }

  const { data: oldImages } = await supabase
    .from("item_images")
    .select("id, storage_path")
    .eq("item_id", itemId);

  const newPathSet = new Set(values.images.map((i) => i.storage_path));
  const removedPaths = (oldImages ?? [])
    .map((img) => img.storage_path as string)
    .filter((p) => !newPathSet.has(p) && p.startsWith(`${user.id}/`));

  await supabase.from("item_images").delete().eq("item_id", itemId);

  if (values.images.length > 0) {
    const imageRows = values.images.map((img, index) => ({
      item_id: itemId,
      storage_path: img.storage_path,
      public_url: img.public_url,
      sort_order: index,
    }));
    await supabase.from("item_images").insert(imageRows);
  }

  if (removedPaths.length > 0) {
    await supabase.storage.from("item-images").remove(removedPaths);
  }

  revalidatePath("/home");
  revalidateTag("items", "max");
  revalidatePath("/explore");
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/profile");

  return {
    success: true,
    message: "Perubahan barang berhasil disimpan.",
    data: { id: itemId },
  };
}

export async function deleteItemAction(itemId: string): Promise<ActionResult> {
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

  const { data: item } = await supabase
    .from("items")
    .select("id, owner_id, status")
    .eq("id", itemId)
    .maybeSingle();

  if (!item || item.owner_id !== user.id) {
    return { success: false, error: "Anda tidak memiliki izin untuk menghapus barang ini." };
  }

  if (item.status === "PENDING") {
    return {
      success: false,
      error: "Barang yang sedang dalam proses transaksi aktif tidak dapat dihapus.",
    };
  }

  const { data: images } = await supabase
    .from("item_images")
    .select("storage_path")
    .eq("item_id", itemId);

  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", itemId)
    .eq("owner_id", user.id);

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal menghapus barang."),
    };
  }

  const pathsToRemove = (images ?? [])
    .map((img) => img.storage_path as string)
    .filter((p) => p.startsWith(`${user.id}/`));

  if (pathsToRemove.length > 0) {
    await supabase.storage.from("item-images").remove(pathsToRemove);
  }

  revalidateTag("items", "max");
  revalidatePath("/");
  revalidatePath("/home");
  revalidatePath("/explore");
  revalidatePath("/profile");
  return { success: true, message: "Barang berhasil dihapus." };
}

export async function toggleItemAvailabilityAction(
  itemId: string,
  nextStatus: "AVAILABLE" | "UNAVAILABLE",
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

  const { data: item } = await supabase
    .from("items")
    .select("id, owner_id, status")
    .eq("id", itemId)
    .maybeSingle();

  if (!item || item.owner_id !== user.id) {
    return { success: false, error: "Anda tidak memiliki izin mengubah status barang ini." };
  }

  if (item.status === "PENDING") {
    return {
      success: false,
      error: "Status tidak dapat diubah secara manual saat transaksi sedang berlangsung.",
    };
  }

  const { error } = await supabase
    .from("items")
    .update({ status: nextStatus })
    .eq("id", itemId)
    .eq("owner_id", user.id);

  if (error) {
    return { success: false, error: normalizeSupabaseError(error, "Gagal memperbarui status.") };
  }

  revalidateTag("items", "max");
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/explore");
  revalidatePath("/home");
  revalidatePath("/profile");
  return {
    success: true,
    message: nextStatus === "AVAILABLE" ? "Barang ditandai tersedia kembali." : "Barang ditandai tidak tersedia.",
  };
}
