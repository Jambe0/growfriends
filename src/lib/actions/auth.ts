"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { normalizeSupabaseError } from "@/lib/utils/format";
import {
  forgotPasswordSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/schemas";
import type { ActionResult } from "@/types/database";

export async function registerAction(rawInput: unknown): Promise<ActionResult<{ needsEmailVerification: boolean }>> {
  const parsed = registerSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali data pendaftaran Anda.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      success: false,
      error: "Konfigurasi Supabase belum diisi. Lengkapi file .env.local terlebih dahulu.",
    };
  }

  const { full_name, nim, university_email, faculty, study_program, password } = parsed.data;

  // Role is assigned by DB trigger, not from client metadata.
  const { data, error } = await supabase.auth.signUp({
    email: university_email,
    password,
    options: {
      emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/`,
      data: {
        full_name,
        nim,
        faculty,
        study_program,
      },
    },
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal membuat akun mahasiswa."),
    };
  }

  const needsEmailVerification = !data.session;

  return {
    success: true,
    message: needsEmailVerification
      ? "Akun berhasil dibuat. Periksa kotak masuk email Anda untuk verifikasi sebelum masuk."
      : "Akun berhasil dibuat. Mengarahkan ke beranda GrowFriends...",
    data: { needsEmailVerification },
  };
}

export async function loginAction(rawInput: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Masukkan email dan kata sandi dengan benar.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      success: false,
      error: "Konfigurasi Supabase belum diisi. Lengkapi file .env.local terlebih dahulu.",
    };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.university_email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal masuk ke akun Anda."),
    };
  }

  revalidatePath("/", "layout");
  return { success: true, message: "Berhasil masuk." };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function forgotPasswordAction(rawInput: unknown): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Masukkan alamat email yang valid.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return {
      success: false,
      error: "Konfigurasi Supabase belum diisi.",
    };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.university_email, {
    redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal mengirim tautan reset kata sandi."),
    };
  }

  return {
    success: true,
    message:
      "Jika email tersebut terdaftar, tautan untuk mengatur ulang kata sandi telah dikirim ke kotak masuk Anda.",
  };
}

export async function resetPasswordAction(rawInput: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali kata sandi baru Anda.",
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
    return {
      success: false,
      error: "Sesi pemulihan tidak ditemukan atau sudah kedaluwarsa. Silakan minta tautan baru.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal memperbarui kata sandi."),
    };
  }

  return {
    success: true,
    message: "Kata sandi berhasil diperbarui. Anda dapat melanjutkan ke beranda.",
  };
}

export async function updateProfileAction(rawInput: unknown): Promise<ActionResult> {
  const parsed = profileUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: "Periksa kembali data profil Anda.",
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
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      nim: parsed.data.nim,
      faculty: parsed.data.faculty,
      study_program: parsed.data.study_program,
      bio: parsed.data.bio || null,
      contact_whatsapp: parsed.data.contact_whatsapp || null,
      show_contact_on_approved: parsed.data.show_contact_on_approved,
    })
    .eq("id", user.id);

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal menyimpan perubahan profil."),
    };
  }

  revalidateTag("items", "max");
  revalidateTag("needs", "max");
  revalidatePath("/profile");
  revalidatePath("/settings");
  revalidatePath("/");
  return { success: true, message: "Pengaturan akun berhasil diperbarui." };
}

export async function updateAvatarAction(avatarUrl: string | null): Promise<ActionResult> {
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
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", user.id);

  if (error) {
    return {
      success: false,
      error: normalizeSupabaseError(error, "Gagal memperbarui foto profil."),
    };
  }

  revalidateTag("items", "max");
  revalidateTag("needs", "max");
  revalidatePath("/profile");
  revalidatePath("/settings");
  revalidatePath("/");
  return { success: true, message: avatarUrl ? "Foto profil berhasil diperbarui." : "Foto profil dihapus." };
}
