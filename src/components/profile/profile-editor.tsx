"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { updateAvatarAction, updateProfileAction } from "@/lib/actions/auth";
import { compressImageBeforeUpload } from "@/lib/utils/compress-image";
import { profileUpdateSchema, validateImageFileMetadata } from "@/lib/validations/schemas";
import type { Profile } from "@/types/database";

type ProfileFormValues = z.infer<typeof profileUpdateSchema>;

export function ProfileEditor({ profile }: { profile: Profile }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      full_name: profile.full_name,
      nim: profile.nim,
      faculty: profile.faculty,
      study_program: profile.study_program,
      bio: profile.bio ?? "",
      contact_whatsapp: profile.contact_whatsapp ?? "",
      show_contact_on_approved: profile.show_contact_on_approved,
    },
  });

  const showContact = useWatch({ control, name: "show_contact_on_approved" });

  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);

    const check = validateImageFileMetadata({ type: file.type, size: file.size });
    if (!check.valid) {
      setFeedback({ type: "error", text: check.error ?? "Format foto tidak valid." });
      event.target.value = "";
      return;
    }

    setUploadingAvatar(true);
    try {
      const compressed = await compressImageBeforeUpload(file, { maxDimension: 512, quality: 0.82 });
      const formData = new FormData();
      formData.append("bucket", "avatars");
      formData.append("file", compressed);

      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = (await res.json()) as { public_url?: string; error?: string };
      if (!res.ok || !data.public_url) {
        setFeedback({ type: "error", text: data.error ?? "Gagal mengunggah foto profil." });
        return;
      }

      const saveRes = await updateAvatarAction(data.public_url);
      if (!saveRes.success) {
        setFeedback({ type: "error", text: saveRes.error ?? "Gagal menyimpan foto profil." });
        return;
      }

      setAvatarUrl(data.public_url);
      setFeedback({ type: "success", text: "Foto profil diperbarui." });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Gagal mengunggah foto profil." });
    } finally {
      setUploadingAvatar(false);
      event.target.value = "";
    }
  }

  function handleRemoveAvatar() {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateAvatarAction(null);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error ?? "Gagal menghapus foto profil." });
        return;
      }
      setAvatarUrl(null);
      setFeedback({ type: "success", text: "Foto profil dihapus." });
      router.refresh();
    });
  }

  function onSubmit(values: ProfileFormValues) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateProfileAction(values);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error ?? "Gagal memperbarui profil." });
        return;
      }
      setFeedback({ type: "success", text: res.message ?? "Profil diperbarui." });
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Identitas & Privasi Kontak</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {feedback ? (
          <Alert variant={feedback.type === "success" ? "success" : "error"}>
            {feedback.text}
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#D9E2DB] bg-[#FAFBF8] p-4">
          <UserAvatar name={profile.full_name} src={avatarUrl} size="xl" />
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-[#1E2E25]">Foto Profil</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingAvatar ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Ganti Foto
                  </>
                )}
              </Button>
              {avatarUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={handleRemoveAvatar}
                  className="text-[#A62218] hover:bg-[#FEF2F1]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Hapus
                </Button>
              ) : null}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              className="sr-only"
              aria-label="Unggah foto profil"
            />
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-name">Nama Lengkap</Label>
              <Input id="prof-name" {...register("full_name")} />
              {errors.full_name ? (
                <p className="text-xs font-medium text-[#A62218]">{errors.full_name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-nim">NIM</Label>
              <Input id="prof-nim" {...register("nim")} />
              {errors.nim ? (
                <p className="text-xs font-medium text-[#A62218]">{errors.nim.message}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-email">Email Akun</Label>
            <Input id="prof-email" value={profile.university_email} disabled />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-faculty">Fakultas</Label>
              <Input id="prof-faculty" {...register("faculty")} />
              {errors.faculty ? (
                <p className="text-xs font-medium text-[#A62218]">{errors.faculty.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-prodi">Program Studi</Label>
              <Input id="prof-prodi" {...register("study_program")} />
              {errors.study_program ? (
                <p className="text-xs font-medium text-[#A62218]">
                  {errors.study_program.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prof-bio">Catatan Singkat (opsional)</Label>
            <Textarea
              id="prof-bio"
              rows={2}
              placeholder="Contoh: Biasa di kampus hari Senin sampai Kamis."
              {...register("bio")}
            />
            {errors.bio ? (
              <p className="text-xs font-medium text-[#A62218]">{errors.bio.message}</p>
            ) : null}
          </div>

          <div className="space-y-3 rounded-xl border border-[#D9E2DB] bg-[#FAFBF8] p-4">
            <div className="space-y-1.5">
              <Label htmlFor="prof-wa">Nomor WhatsApp (opsional)</Label>
              <Input
                id="prof-wa"
                placeholder="081234567890"
                {...register("contact_whatsapp")}
              />
              {errors.contact_whatsapp ? (
                <p className="text-xs font-medium text-[#A62218]">
                  {errors.contact_whatsapp.message}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div>
                <Label htmlFor="prof-consent" className="text-sm font-medium text-[#1E2E25]">
                  Tampilkan kontak saat permintaan disetujui
                </Label>
                <p className="text-xs text-[#4E6156]">
                  Hanya terlihat oleh pihak yang bertransaksi denganmu.
                </p>
              </div>
              <Switch
                id="prof-consent"
                checked={showContact}
                onCheckedChange={(checked) =>
                  setValue("show_contact_on_approved", checked, { shouldDirty: true })
                }
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
