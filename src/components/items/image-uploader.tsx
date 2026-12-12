"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { compressImageBeforeUpload } from "@/lib/utils/compress-image";
import { validateImageFileMetadata } from "@/lib/validations/schemas";

export interface UploadedImageValue {
  storage_path: string;
  public_url: string;
}

interface ImageUploaderProps {
  value: UploadedImageValue[];
  onChange: (images: UploadedImageValue[]) => void;
  maxImages?: number;
}

export function ImageUploader({
  value,
  onChange,
  maxImages = 5,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFullImage, setActiveFullImage] = useState<string | null>(null);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    setError(null);
    const remainingSlots = maxImages - value.length;
    if (remainingSlots <= 0) {
      setError(`Maksimal ${maxImages} foto.`);
      event.target.value = "";
      return;
    }

    const toUpload = files.slice(0, remainingSlots);
    setUploading(true);

    const newlyUploaded: UploadedImageValue[] = [];
    for (const rawFile of toUpload) {
      const check = validateImageFileMetadata({ type: rawFile.type, size: rawFile.size });
      if (!check.valid) {
        setError(check.error ?? "File gambar tidak valid.");
        continue;
      }

      const file = await compressImageBeforeUpload(rawFile, { maxDimension: 1600, quality: 0.82 });
      const formData = new FormData();
      formData.append("bucket", "item-images");
      formData.append("file", file);

      try {
        const res = await fetch("/api/uploads", {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as {
          storage_path?: string;
          public_url?: string;
          error?: string;
        };

        if (!res.ok || !data.storage_path || !data.public_url) {
          setError(data.error ?? "Gagal mengunggah foto.");
          continue;
        }
        newlyUploaded.push({
          storage_path: data.storage_path,
          public_url: data.public_url,
        });
      } catch {
        setError("Koneksi terputus saat mengunggah foto.");
      }
    }

    if (newlyUploaded.length > 0) {
      onChange([...value, ...newlyUploaded]);
    }
    setUploading(false);
    event.target.value = "";
  }

  async function handleRemove(index: number) {
    const target = value[index];
    if (!target) return;
    setError(null);

    const updated = value.filter((_, i) => i !== index);
    onChange(updated);

    try {
      await fetch("/api/uploads", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bucket: "item-images",
          storage_path: target.storage_path,
        }),
      });
    } catch {
      // Reconciled on save
    }
  }

  return (
    <div className="space-y-2.5">
      {error ? <Alert variant="error">{error}</Alert> : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {value.map((img, index) => (
          <div
            key={img.storage_path}
            className="relative aspect-square w-full overflow-hidden rounded-lg border border-[#D9E2DB] bg-[#FAFBF8]"
          >
            <button
              type="button"
              onClick={() => setActiveFullImage(img.public_url)}
              aria-label={`Lihat ukuran asli foto ${index + 1}`}
              className="absolute inset-0 block h-full w-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.public_url}
                alt={`Foto barang ${index + 1}`}
                width={240}
                height={240}
                className="h-full w-full object-cover object-center"
              />
            </button>
            {index === 0 ? (
              <span className="pointer-events-none absolute bottom-2 left-2 rounded bg-[#1E2E25]/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                Sampul
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void handleRemove(index)}
              aria-label={`Hapus foto ${index + 1}`}
              className="absolute top-2 right-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/95 text-[#A62218] shadow-xs hover:bg-[#FEF2F1]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}

        {value.length < maxImages ? (
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#B8C7BC] bg-[#FAFBF8] px-3 text-center text-xs font-semibold text-[#2B6244] transition-colors hover:border-[#2B6244] hover:bg-[#E6F0E8]/60 disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Mengunggah...</span>
              </>
            ) : (
              <>
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
                <span>Tambah Foto</span>
              </>
            )}
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        id="item-images-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFileSelect}
        className="sr-only"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4E6156]">
        <p>JPEG, PNG, atau WebP (maks. 5 MB). Klik thumbnail untuk melihat ukuran asli.</p>
        {value.length < maxImages ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            Pilih Foto
          </Button>
        ) : null}
      </div>

      <Dialog
        open={Boolean(activeFullImage)}
        onOpenChange={(open) => {
          if (!open) setActiveFullImage(null);
        }}
      >
        <DialogContent className="max-w-3xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>Ukuran Gambar Asli</DialogTitle>
          </DialogHeader>
          {activeFullImage ? (
            <div className="flex items-center justify-center overflow-auto rounded-lg bg-[#FAFBF8] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeFullImage}
                alt="Gambar barang ukuran asli"
                width={1200}
                height={1200}
                className="h-auto max-h-[78vh] w-auto max-w-full object-contain"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
