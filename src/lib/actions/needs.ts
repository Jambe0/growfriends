"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeSupabaseError } from "@/lib/utils/format";
import { needFormSchema, needResponseSchema } from "@/lib/validations/schemas";
import type { ActionResult, NeedStatus } from "@/types/database";

export async function createNeedAction(rawInput: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = needFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali detail kebutuhan Anda.",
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

  const { data, error } = await supabase
    .from("needs")
    .insert({
      owner_id: user.id,
      category_id: parsed.data.category_id,
      title: parsed.data.title,
      description: parsed.data.description,
      preferred_method: parsed.data.preferred_method,
      status: "OPEN",
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mempublikasikan kebutuhan."),
    };
  }

  revalidateTag("needs", "max");
  revalidatePath("/");
  revalidatePath("/needs");
  revalidatePath("/home");
  return {
    success: true,
    message: "Kebutuhan berhasil dipublikasikan di Papan Kebutuhan.",
    data: { id: data.id },
  };
}

export async function updateNeedAction(
  needId: string,
  rawInput: unknown,
): Promise<ActionResult> {
  const parsed = needFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali detail kebutuhan Anda.",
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

  const { error } = await supabase
    .from("needs")
    .update({
      category_id: parsed.data.category_id,
      title: parsed.data.title,
      description: parsed.data.description,
      preferred_method: parsed.data.preferred_method,
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
    })
    .eq("id", needId)
    .eq("owner_id", user.id);

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal memperbarui kebutuhan."),
    };
  }

  revalidateTag("needs", "max");
  revalidatePath("/");
  revalidatePath("/needs");
  revalidatePath("/home");
  return { success: true, message: "Kebutuhan berhasil diperbarui." };
}

export async function updateNeedStatusAction(
  needId: string,
  status: NeedStatus,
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

  const { error } = await supabase
    .from("needs")
    .update({ status })
    .eq("id", needId)
    .eq("owner_id", user.id);

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengubah status kebutuhan."),
    };
  }

  revalidateTag("needs", "max");
  revalidatePath("/");
  revalidatePath("/needs");
  revalidatePath("/home");
  return {
    success: true,
    message:
      status === "FULFILLED"
        ? "Kebutuhan ditandai sudah terpenuhi."
        : status === "OPEN"
          ? "Kebutuhan dibuka kembali."
          : "Kebutuhan ditutup.",
  };
}

export async function deleteNeedAction(needId: string): Promise<ActionResult> {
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

  const { error } = await supabase
    .from("needs")
    .delete()
    .eq("id", needId)
    .eq("owner_id", user.id);

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal menghapus postingan kebutuhan."),
    };
  }

  revalidateTag("needs", "max");
  revalidatePath("/");
  revalidatePath("/needs");
  revalidatePath("/home");
  return { success: true, message: "Postingan kebutuhan berhasil dihapus." };
}

export async function respondToNeedAction(rawInput: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = needResponseSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali pesan bantuan Anda.",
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

  const { data, error } = await supabase.rpc("create_need_response", {
    p_need_id: parsed.data.need_id,
    p_message: parsed.data.message,
    p_offered_item_id: parsed.data.offered_item_id || null,
    p_contact_note: parsed.data.contact_note || null,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengirim tawaran bantuan."),
    };
  }

  revalidatePath("/needs");
  revalidatePath("/notifications");
  return {
    success: true,
    message: "Tawaran bantuan Anda telah dikirim ke pembuat kebutuhan.",
    data: { id: String(data) },
  };
}
