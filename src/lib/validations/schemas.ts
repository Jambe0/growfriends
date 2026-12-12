import { z } from "zod";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const sharingMethodSchema = z.enum(["DONATION", "BORROWING", "EXCHANGE"]);
export const itemConditionSchema = z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]);
export const itemStatusSchema = z.enum(["AVAILABLE", "PENDING", "UNAVAILABLE"]);
export const needStatusSchema = z.enum(["OPEN", "FULFILLED", "CLOSED"]);
export const reportTargetTypeSchema = z.enum(["ITEM", "NEED", "USER"]);
export const reportStatusSchema = z.enum(["OPEN", "REVIEWED", "RESOLVED", "DISMISSED"]);
export const userRoleSchema = z.enum(["STUDENT", "ADMIN"]);

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(120, "Nama lengkap maksimal 120 karakter."),
    nim: z
      .string()
      .trim()
      .min(4, "NIM minimal 4 karakter.")
      .max(32, "NIM maksimal 32 karakter.")
      .regex(/^[A-Za-z0-9./-]+$/, "NIM hanya boleh berisi huruf, angka, titik, atau tanda hubung."),
    university_email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Masukkan alamat email yang valid."),
    faculty: z
      .string()
      .trim()
      .min(2, "Fakultas wajib diisi.")
      .max(120, "Nama fakultas maksimal 120 karakter."),
    study_program: z
      .string()
      .trim()
      .min(2, "Program studi wajib diisi.")
      .max(120, "Nama program studi maksimal 120 karakter."),
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(72, "Kata sandi maksimal 72 karakter.")
      .regex(/[A-Za-z]/, "Kata sandi harus mengandung minimal satu huruf.")
      .regex(/[0-9]/, "Kata sandi harus mengandung minimal satu angka."),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirm_password"],
  });

export const loginSchema = z.object({
  university_email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan alamat email yang valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const forgotPasswordSchema = z.object({
  university_email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan alamat email yang valid."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter.")
      .max(72, "Kata sandi baru maksimal 72 karakter.")
      .regex(/[A-Za-z]/, "Kata sandi harus mengandung minimal satu huruf.")
      .regex(/[0-9]/, "Kata sandi harus mengandung minimal satu angka."),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirm_password"],
  });

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(120, "Nama lengkap maksimal 120 karakter."),
  nim: z
    .string()
    .trim()
    .min(4, "NIM minimal 4 karakter.")
    .max(32, "NIM maksimal 32 karakter.")
    .regex(/^[A-Za-z0-9./-]+$/, "Format NIM tidak valid."),
  faculty: z
    .string()
    .trim()
    .min(2, "Fakultas wajib diisi.")
    .max(120, "Nama fakultas maksimal 120 karakter."),
  study_program: z
    .string()
    .trim()
    .min(2, "Program studi wajib diisi.")
    .max(120, "Nama program studi maksimal 120 karakter."),
  bio: z
    .string()
    .trim()
    .max(400, "Bio maksimal 400 karakter.")
    .optional()
    .or(z.literal("")),
  contact_whatsapp: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)[0-9]{8,14}$/, "Masukkan nomor WhatsApp Indonesia yang valid (contoh: 081234567890).")
    .optional()
    .or(z.literal("")),
  show_contact_on_approved: z.boolean(),
});

export const uploadedImageSchema = z.object({
  storage_path: z.string().min(1),
  public_url: z.string().url(),
});

export const itemFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Nama barang minimal 3 karakter.")
      .max(140, "Nama barang maksimal 140 karakter."),
    description: z
      .string()
      .trim()
      .min(10, "Deskripsi minimal 10 karakter agar temanmu paham kondisi barang.")
      .max(3000, "Deskripsi maksimal 3000 karakter."),
    category_id: z.string().uuid("Pilih kategori barang yang valid."),
    condition: itemConditionSchema,
    sharing_method: sharingMethodSchema,
    status: z.enum(["AVAILABLE", "UNAVAILABLE"]).optional(),
    location_note: z
      .string()
      .trim()
      .max(180, "Catatan lokasi maksimal 180 karakter.")
      .optional()
      .or(z.literal("")),
    borrow_max_days: z
      .union([z.coerce.number().int().min(1, "Minimal 1 hari.").max(180, "Maksimal 180 hari."), z.literal(""), z.null()])
      .optional(),
    exchange_preference: z
      .string()
      .trim()
      .max(300, "Preferensi tukar maksimal 300 karakter.")
      .optional()
      .or(z.literal("")),
    allow_buyout: z.boolean().default(false),
    buyout_reference_price: z
      .union([
        z.coerce
          .number()
          .int("Nominal harus berupa bilangan bulat.")
          .min(1000, "Harga patokan minimal Rp1.000.")
          .max(50000000, "Harga patokan maksimal Rp50.000.000."),
        z.literal(""),
        z.null(),
      ])
      .optional(),
    images: z
      .array(uploadedImageSchema)
      .max(5, "Maksimal 5 foto untuk setiap barang."),
  })
  .superRefine((data, ctx) => {
    if (data.sharing_method === "DONATION" && data.allow_buyout) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["allow_buyout"],
        message: "Barang donasi bersifat gratis dan tidak dapat membuka opsi tawar beli.",
      });
    }
  });

export const createBuyoutRequestSchema = z.object({
  item_id: z.string().uuid("Barang tidak valid."),
  offered_price: z.coerce
    .number()
    .int("Nominal penawaran harus berupa angka bulat.")
    .min(1000, "Penawaran minimal Rp1.000.")
    .max(50000000, "Penawaran maksimal Rp50.000.000."),
  message: z
    .string()
    .trim()
    .min(5, "Tuliskan pesan singkat untuk pemilik barang (minimal 5 karakter).")
    .max(1500, "Pesan maksimal 1500 karakter."),
});

export const counterBuyoutOfferSchema = z.object({
  request_id: z.string().uuid("Permintaan tidak valid."),
  new_price: z.coerce
    .number()
    .int("Nominal harga harus berupa angka bulat.")
    .min(1000, "Nominal minimal Rp1.000.")
    .max(50000000, "Nominal maksimal Rp50.000.000."),
  note: z
    .string()
    .trim()
    .max(500, "Catatan maksimal 500 karakter.")
    .optional()
    .or(z.literal("")),
});

export const needFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Judul kebutuhan minimal 5 karakter.")
    .max(140, "Judul kebutuhan maksimal 140 karakter."),
  description: z
    .string()
    .trim()
    .min(10, "Jelaskan kebutuhan Anda minimal 10 karakter.")
    .max(2000, "Deskripsi maksimal 2000 karakter."),
  category_id: z.string().uuid("Pilih kategori yang valid."),
  preferred_method: sharingMethodSchema,
  status: needStatusSchema.optional(),
});

export const needResponseSchema = z.object({
  need_id: z.string().uuid("Kebutuhan tidak valid."),
  message: z
    .string()
    .trim()
    .min(5, "Tuliskan pesan singkat minimal 5 karakter.")
    .max(1500, "Pesan maksimal 1500 karakter."),
  offered_item_id: z.string().uuid().optional().or(z.literal("")).or(z.null()),
  contact_note: z
    .string()
    .trim()
    .max(240, "Catatan koordinasi maksimal 240 karakter.")
    .optional()
    .or(z.literal("")),
});

export const createItemRequestSchema = z
  .object({
    item_id: z.string().uuid("Barang tidak valid."),
    sharing_method: sharingMethodSchema,
    message: z
      .string()
      .trim()
      .min(5, "Tuliskan pesan untuk pemilik barang (minimal 5 karakter).")
      .max(1500, "Pesan maksimal 1500 karakter."),
    borrow_start_date: z.string().optional().or(z.literal("")),
    borrow_end_date: z.string().optional().or(z.literal("")),
    exchange_item_title: z.string().trim().max(140).optional().or(z.literal("")),
    exchange_item_description: z.string().trim().max(1500).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.sharing_method === "BORROWING") {
      if (!data.borrow_start_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["borrow_start_date"],
          message: "Tanggal mulai peminjaman wajib diisi.",
        });
      }
      if (!data.borrow_end_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["borrow_end_date"],
          message: "Tanggal pengembalian wajib diisi.",
        });
      }
      if (data.borrow_start_date && data.borrow_end_date) {
        const start = new Date(`${data.borrow_start_date}T00:00:00`);
        const end = new Date(`${data.borrow_end_date}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["borrow_end_date"],
            message: "Format tanggal peminjaman tidak valid.",
          });
        } else {
          if (start < today) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["borrow_start_date"],
              message: "Tanggal mulai peminjaman tidak boleh sebelum hari ini.",
            });
          }
          if (end < start) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["borrow_end_date"],
              message: "Tanggal pengembalian harus sama atau setelah tanggal mulai.",
            });
          }
        }
      }
    }

    if (data.sharing_method === "EXCHANGE") {
      if (!data.exchange_item_title || data.exchange_item_title.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["exchange_item_title"],
          message: "Nama barang yang Anda tawarkan untuk tukar wajib diisi.",
        });
      }
      if (!data.exchange_item_description || data.exchange_item_description.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["exchange_item_description"],
          message: "Jelaskan kondisi barang yang Anda tawarkan (minimal 5 karakter).",
        });
      }
    }
  });

export const reportSchema = z.object({
  target_type: reportTargetTypeSchema,
  target_id: z.string().uuid("Target laporan tidak valid."),
  reason: z
    .string()
    .trim()
    .min(3, "Pilih atau tuliskan alasan laporan.")
    .max(120, "Alasan maksimal 120 karakter."),
  details: z
    .string()
    .trim()
    .max(1500, "Detail laporan maksimal 1500 karakter.")
    .optional()
    .or(z.literal("")),
});

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter.")
    .max(80, "Nama kategori maksimal 80 karakter."),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung."),
  description: z
    .string()
    .trim()
    .max(240, "Deskripsi kategori maksimal 240 karakter.")
    .optional()
    .or(z.literal("")),
  icon_name: z.string().trim().min(1).max(40).default("package"),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  is_active: z.boolean().default(true),
});

export function validateImageFileMetadata(file: { type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: "Format file tidak didukung. Gunakan gambar JPEG, PNG, atau WebP.",
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: "File gambar kosong atau tidak valid.",
    };
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: "Ukuran gambar melebihi batas maksimal 5 MB.",
    };
  }
  return { valid: true };
}

export function verifyImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}
