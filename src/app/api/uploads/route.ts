import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  validateImageFileMetadata,
  verifyImageMagicBytes,
} from "@/lib/validations/schemas";

const ALLOWED_BUCKETS = new Set(["item-images", "avatars"]);

function extensionForMime(mime: string): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "bin";
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Konfigurasi Supabase belum diisi." },
      { status: 503 },
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan untuk mengunggah gambar." },
      { status: 401 },
    );
  }

  const formData = await request.formData();
  const bucket = String(formData.get("bucket") ?? "item-images");
  const file = formData.get("file");

  if (!ALLOWED_BUCKETS.has(bucket)) {
    return NextResponse.json({ error: "Bucket penyimpanan tidak valid." }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File gambar tidak ditemukan." }, { status: 400 });
  }

  const metaCheck = validateImageFileMetadata({ type: file.type, size: file.size });
  if (!metaCheck.valid) {
    return NextResponse.json({ error: metaCheck.error }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyImageMagicBytes(new Uint8Array(buffer), file.type)) {
    return NextResponse.json(
      { error: "Isi file tidak cocok dengan format gambar JPEG, PNG, atau WebP." },
      { status: 400 },
    );
  }

  const ext = extensionForMime(file.type);
  const storagePath = `${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, buffer, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Gagal mengunggah gambar: ${uploadError.message}` },
      { status: 500 },
    );
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(storagePath);

  return NextResponse.json({
    storage_path: storagePath,
    public_url: publicUrl,
  });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Konfigurasi Supabase belum diisi." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    bucket?: string;
    storage_path?: string;
  } | null;

  const bucket = body?.bucket ?? "";
  const storagePath = body?.storage_path ?? "";

  if (!ALLOWED_BUCKETS.has(bucket) || !storagePath) {
    return NextResponse.json({ error: "Parameter penghapusan tidak valid." }, { status: 400 });
  }

  // Enforce ownership server-side in addition to Storage RLS
  if (!storagePath.startsWith(`${user.id}/`)) {
    return NextResponse.json(
      { error: "Anda hanya dapat menghapus gambar yang Anda unggah sendiri." },
      { status: 403 },
    );
  }

  const { error } = await supabase.storage.from(bucket).remove([storagePath]);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
