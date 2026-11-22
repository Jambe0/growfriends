import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  normalizeSupabaseError,
  slugifyCategory,
  getInitials,
} from "@/lib/utils/format";
import {
  categoryFormSchema,
  createItemRequestSchema,
  itemFormSchema,
  loginSchema,
  needFormSchema,
  needResponseSchema,
  profileUpdateSchema,
  registerSchema,
  reportSchema,
  validateImageFileMetadata,
  verifyImageMagicBytes,
} from "@/lib/validations/schemas";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Authentication & Profile Validation", () => {
  it("accepts a valid student registration payload", () => {
    const res = registerSchema.safeParse({
      full_name: "Nadya Putri Ramadhani",
      nim: "2301040021",
      university_email: "nadya@student.kampus.ac.id",
      faculty: "Fakultas Ilmu Komputer",
      study_program: "Teknik Informatika",
      password: "Password123",
      confirm_password: "Password123",
    });
    expect(res.success).toBe(true);
  });

  it("rejects mismatched confirmation password and weak password", () => {
    const weak = registerSchema.safeParse({
      full_name: "Budi Santoso",
      nim: "2301040022",
      university_email: "budi@student.kampus.ac.id",
      faculty: "Teknik",
      study_program: "Teknik Sipil",
      password: "onlyletters",
      confirm_password: "onlyletters",
    });
    expect(weak.success).toBe(false);

    const mismatch = registerSchema.safeParse({
      full_name: "Budi Santoso",
      nim: "2301040022",
      university_email: "budi@student.kampus.ac.id",
      faculty: "Teknik",
      study_program: "Teknik Sipil",
      password: "Password123",
      confirm_password: "Password999",
    });
    expect(mismatch.success).toBe(false);
  });

  it("validates login and profile consent update", () => {
    expect(
      loginSchema.safeParse({
        university_email: "nadya@student.kampus.ac.id",
        password: "Password123",
      }).success,
    ).toBe(true);

    expect(
      profileUpdateSchema.safeParse({
        full_name: "Nadya Putri",
        nim: "2301040021",
        faculty: "Fakultas Ilmu Komputer",
        study_program: "Teknik Informatika",
        bio: "Aktif di perpustakaan pusat",
        contact_whatsapp: "081234567890",
        show_contact_on_approved: true,
      }).success,
    ).toBe(true);

    expect(
      profileUpdateSchema.safeParse({
        full_name: "Nadya Putri",
        nim: "2301040021",
        faculty: "Fakultas Ilmu Komputer",
        study_program: "Teknik Informatika",
        contact_whatsapp: "not-a-phone",
        show_contact_on_approved: false,
      }).success,
    ).toBe(false);
  });
});

describe("Item Sharing & Need Board Validation", () => {
  it("accepts valid item payload and rejects excessive images", () => {
    const valid = itemFormSchema.safeParse({
      title: "Kalkulator Scientific Casio FX-991EX",
      description: "Kondisi mulus, baterai masih penuh, lengkap dengan penutup depan.",
      category_id: VALID_UUID,
      condition: "LIKE_NEW",
      sharing_method: "BORROWING",
      borrow_max_days: 7,
      location_note: "Perpustakaan Pusat",
      images: [
        {
          storage_path: "user-1/photo.jpg",
          public_url: "https://demo.supabase.co/storage/v1/object/public/item-images/user-1/photo.jpg",
        },
      ],
    });
    expect(valid.success).toBe(true);

    const tooManyImages = itemFormSchema.safeParse({
      title: "Buku Kalkulus",
      description: "Masih lengkap tanpa sobek dan sangat layak pakai untuk semester awal.",
      category_id: VALID_UUID,
      condition: "GOOD",
      sharing_method: "DONATION",
      images: Array.from({ length: 6 }, (_, i) => ({
        storage_path: `user-1/${i}.jpg`,
        public_url: `https://demo.supabase.co/storage/v1/object/public/item-images/user-1/${i}.jpg`,
      })),
    });
    expect(tooManyImages.success).toBe(false);
  });

  it("validates need creation and responses", () => {
    expect(
      needFormSchema.safeParse({
        title: "Dibutuhkan: Kalkulator Scientific",
        description: "Sedang membutuhkan kalkulator scientific untuk praktikum fisika dasar.",
        category_id: VALID_UUID,
        preferred_method: "BORROWING",
      }).success,
    ).toBe(true);

    expect(
      needResponseSchema.safeParse({
        need_id: VALID_UUID,
        message: "Saya punya kalkulator scientific cadangan yang bisa kamu pinjam minggu ini.",
        offered_item_id: VALID_UUID,
        contact_note: "Bisa ketemu di kantin teknik jam 12.00.",
      }).success,
    ).toBe(true);
  });
});

describe("Request Workflows (Donation, Borrowing, Exchange)", () => {
  const futureDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().slice(0, 10);
  };

  it("accepts valid donation request", () => {
    const res = createItemRequestSchema.safeParse({
      item_id: VALID_UUID,
      sharing_method: "DONATION",
      message: "Halo, saya membutuhkan buku ini untuk mata kuliah semester 2.",
    });
    expect(res.success).toBe(true);
  });

  it("enforces borrowing dates and rejects inverted date ranges", () => {
    const validBorrow = createItemRequestSchema.safeParse({
      item_id: VALID_UUID,
      sharing_method: "BORROWING",
      message: "Ingin meminjam kalkulator untuk ujian praktikum.",
      borrow_start_date: futureDate(1),
      borrow_end_date: futureDate(5),
    });
    expect(validBorrow.success).toBe(true);

    const invertedBorrow = createItemRequestSchema.safeParse({
      item_id: VALID_UUID,
      sharing_method: "BORROWING",
      message: "Ingin meminjam kalkulator untuk ujian praktikum.",
      borrow_start_date: futureDate(5),
      borrow_end_date: futureDate(2),
    });
    expect(invertedBorrow.success).toBe(false);

    const missingDates = createItemRequestSchema.safeParse({
      item_id: VALID_UUID,
      sharing_method: "BORROWING",
      message: "Ingin meminjam kalkulator tanpa tanggal.",
    });
    expect(missingDates.success).toBe(false);
  });

  it("enforces exchange offered item details", () => {
    const validExchange = createItemRequestSchema.safeParse({
      item_id: VALID_UUID,
      sharing_method: "EXCHANGE",
      message: "Saya ingin menukar jas lab ukuran M dengan ukuran L milik Anda.",
      exchange_item_title: "Jas Laboratorium Ukuran M",
      exchange_item_description: "Baru dipakai 2 kali praktikum, kondisi bersih dan kancing lengkap.",
    });
    expect(validExchange.success).toBe(true);

    const missingExchangeDetails = createItemRequestSchema.safeParse({
      item_id: VALID_UUID,
      sharing_method: "EXCHANGE",
      message: "Saya mau tukar barang ini.",
    });
    expect(missingExchangeDetails.success).toBe(false);
  });
});

describe("Image Upload Security & Utilities", () => {
  it("validates image MIME type, 5 MB limit, and magic bytes", () => {
    expect(validateImageFileMetadata({ type: "image/jpeg", size: 1024 * 500 }).valid).toBe(true);
    expect(validateImageFileMetadata({ type: "image/png", size: 5 * 1024 * 1024 }).valid).toBe(true);
    expect(validateImageFileMetadata({ type: "image/webp", size: 1000 }).valid).toBe(true);
    expect(validateImageFileMetadata({ type: "image/svg+xml", size: 1000 }).valid).toBe(false);
    expect(validateImageFileMetadata({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 }).valid).toBe(
      false,
    );

    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webpHeader = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    const spoofedHtml = new TextEncoder().encode("<html><script>alert(1)</script></html>");

    expect(verifyImageMagicBytes(jpegHeader, "image/jpeg")).toBe(true);
    expect(verifyImageMagicBytes(pngHeader, "image/png")).toBe(true);
    expect(verifyImageMagicBytes(webpHeader, "image/webp")).toBe(true);
    expect(verifyImageMagicBytes(spoofedHtml, "image/jpeg")).toBe(false);
  });

  it("formats slugs, initials, reports, categories, and friendly errors", () => {
    expect(slugifyCategory("Buku & Materi Kuliah")).toBe("buku-materi-kuliah");
    expect(getInitials("Nadya Putri Ramadhani")).toBe("NR");
    expect(
      normalizeSupabaseError({ message: "uq_item_requests_single_approved" }),
    ).toContain("disetujui");
    expect(
      reportSchema.safeParse({
        target_type: "ITEM",
        target_id: VALID_UUID,
        reason: "Mengandung unsur komersial atau jual beli",
      }).success,
    ).toBe(true);
    expect(
      categoryFormSchema.safeParse({
        name: "Olahraga Kampus",
        slug: "olahraga-kampus",
        icon_name: "package",
        sort_order: 8,
        is_active: true,
      }).success,
    ).toBe(true);
  });
});

describe("Database Migrations & RLS Security Integrity", () => {
  const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
  const schemaSql = fs.readFileSync(
    path.join(migrationsDir, "202611220001_initial_schema.sql"),
    "utf8",
  );
  const rlsSql = fs.readFileSync(
    path.join(migrationsDir, "202611220002_rls_and_workflows.sql"),
    "utf8",
  );
  const storageSql = fs.readFileSync(
    path.join(migrationsDir, "202611220003_storage_buckets.sql"),
    "utf8",
  );

  const requiredTables = [
    "profiles",
    "categories",
    "items",
    "item_images",
    "needs",
    "item_requests",
    "need_responses",
    "transactions",
    "notifications",
    "reports",
  ];

  it("defines all 10 required tables and enables RLS on every table", () => {
    for (const table of requiredTables) {
      expect(schemaSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
    }
  });

  it("protects against privilege escalation and request approval race conditions", () => {
    expect(schemaSql).toContain("'STUDENT'");
    expect(schemaSql).toContain("prevent_profile_privilege_escalation");
    expect(schemaSql).toContain("uq_item_requests_single_approved");
    expect(schemaSql).toContain("uq_item_requests_active_per_user");
    expect(rlsSql).toContain("FOR UPDATE");
    expect(rlsSql).toContain("get_request_counterparty_contact");
  });

  it("defines separate Storage buckets and RLS policies for item-images and avatars", () => {
    expect(storageSql).toContain("'item-images'");
    expect(storageSql).toContain("'avatars'");
    expect(storageSql).toContain("5242880");
    expect(storageSql).toContain("item_images_storage_insert_own");
    expect(storageSql).toContain("avatars_storage_insert_own");
  });
});
