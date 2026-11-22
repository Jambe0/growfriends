import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import { SetupBanner } from "@/components/shared/setup-banner";
import { Button } from "@/components/ui/button";
import { getAuthContext } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NEED_EXAMPLES = [
  {
    category: "Alat Praktikum",
    item: "Kalkulator scientific untuk ujian praktikum besok",
    tag: "Pinjam",
    tagStyle: "border-[#BDD0E8] bg-[#ECF3FB] text-[#1A436B]",
  },
  {
    category: "Laboratorium",
    item: "Jas laboratorium lengan panjang ukuran M",
    tag: "Pinjam / Tukar",
    tagStyle: "border-[#EBCDB6] bg-[#FDF4EC] text-[#7D360A]",
  },
  {
    category: "Buku Kuliah",
    item: "Buku referensi Kalkulus atau Fisika Dasar",
    tag: "Donasi",
    tagStyle: "border-[#B4CEBC] bg-[#E6F0E8] text-[#1E4731]",
  },
];

export default async function LandingPage() {
  const { configured, user } = await getAuthContext();

  return (
    <div className="min-h-screen bg-[#FAFBF8] text-[#1E2E25]">
      <header className="border-b border-[#E3EAE4] bg-[#FAFBF8]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLogo href="/" size="md" />

          <Button variant="outline" size="sm" asChild>
            <Link href={user ? "/home" : "/login"}>
              {user ? "Buka Beranda" : "Masuk"}
            </Link>
          </Button>
        </div>
      </header>

      <main>
        {!configured ? (
          <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
            <SetupBanner />
          </div>
        ) : null}

        <section className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 md:pt-10 md:pb-14">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-5">
              <h1 className="text-3xl leading-[1.12] font-bold text-[#1E2E25] sm:text-4xl lg:text-[42px]">
                Yang kamu butuhkan, mungkin dimiliki temanmu.
              </h1>
              <p className="mt-3.5 text-base leading-relaxed text-[#4E6156]">
                Pinjam alat praktikum, wariskan buku kuliah, atau tukar perlengkapan kos dengan teman sekampus.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Button size="lg" asChild>
                  <Link href={user ? "/home" : "/register"}>
                    {user ? "Masuk ke Beranda" : "Mulai Berbagi"}
                  </Link>
                </Button>
                {!user ? (
                  <Link
                    href="/login"
                    className="text-sm font-semibold text-[#2B6244] hover:underline"
                  >
                    Sudah punya akun?
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-7">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-sharing.svg"
                alt="Ilustrasi hitam putih perlengkapan kuliah seperti buku, jas laboratorium, kalkulator, dan lampu belajar"
                width={640}
                height={460}
                fetchPriority="high"
                className="h-auto w-full"
              />
            </div>
          </div>
        </section>

        <section id="cara-berbagi" className="border-t border-[#E3EAE4] bg-white py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold text-[#1E2E25]">Tiga cara berbagi</h2>

            <div className="mt-6 grid gap-5 lg:grid-cols-12">
              <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DCE6DE] bg-[#FAFBF8] p-5 sm:p-6 lg:col-span-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/mode-borrowing.svg"
                  alt="Ilustrasi hitam putih jas laboratorium, kalkulator scientific, dan kalender pinjam"
                  width={480}
                  height={340}
                  loading="lazy"
                  className="h-auto w-full rounded-xl"
                />
                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-bold text-[#1E2E25]">Pinjam</h3>
                    <p className="mt-0.5 text-sm text-[#4E6156]">
                      Pinjam untuk praktikum atau ujian, kembalikan sesuai tanggal.
                    </p>
                  </div>
                  <span className="rounded-md bg-[#ECF3FB] px-2.5 py-1 text-xs font-semibold text-[#1A436B]">
                    Jas lab &middot; Kalkulator
                  </span>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-1">
                <div className="grid items-center gap-4 rounded-2xl border border-[#DCE6DE] bg-[#FAFBF8] p-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/mode-donation.svg"
                      alt="Ilustrasi hitam putih tumpukan buku kuliah dan lampu meja untuk donasi"
                      width={480}
                      height={340}
                      loading="lazy"
                      className="h-auto w-full rounded-xl"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <span className="rounded-md bg-[#E6F0E8] px-2 py-0.5 text-xs font-semibold text-[#1E4731]">
                      Buku &middot; Diktat
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#1E2E25]">Donasi</h3>
                    <p className="mt-0.5 text-sm text-[#4E6156]">
                      Berikan barang kuliah yang sudah lulus pakai secara gratis.
                    </p>
                  </div>
                </div>

                <div className="grid items-center gap-4 rounded-2xl border border-[#DCE6DE] bg-[#FAFBF8] p-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/mode-exchange.svg"
                      alt="Ilustrasi hitam putih dua tas kanvas mahasiswa yang saling bertukar barang"
                      width={480}
                      height={340}
                      loading="lazy"
                      className="h-auto w-full rounded-xl"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <span className="rounded-md bg-[#FDF4EC] px-2 py-0.5 text-xs font-semibold text-[#7D360A]">
                      Perabot kos &middot; Alat gambar
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#1E2E25]">Tukar</h3>
                    <p className="mt-0.5 text-sm text-[#4E6156]">
                      Tukar barang dengan perlengkapan lain sesuai kesepakatan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="butuh-barang" className="border-t border-[#E3EAE4] bg-[#FAFBF8] py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#DCE6DE] pb-6 md:flex-row md:items-end">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold text-[#1E2E25]">
                  Butuh bantuan barang untuk kuliah atau kos?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4E6156]">
                  Tulis barang yang sedang kamu cari di Papan Kebutuhan supaya teman kampus yang punya bisa langsung membantu.
                </p>
              </div>

              <Button variant="warm" asChild className="shrink-0">
                <Link href={user ? "/needs/create" : "/register"}>
                  {user ? "Tulis Kebutuhan" : "Pasang Kebutuhanmu"}
                </Link>
              </Button>
            </div>

            <div className="mt-6">
              <p className="text-xs font-semibold text-[#4E6156]">
                Contoh catatan di Papan Kebutuhan:
              </p>

              <div className="mt-3 grid gap-4 md:grid-cols-3">
                {NEED_EXAMPLES.map((ex) => (
                  <article
                    key={ex.item}
                    className="flex flex-col justify-between rounded-xl border border-[#DCE6DE] border-l-4 border-l-[#B3531B] bg-white p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 border-b border-[#EEF3EF] pb-2.5">
                        <span className="text-xs font-medium text-[#4E6156]">{ex.category}</span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${ex.tagStyle}`}
                        >
                          {ex.tag}
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-bold leading-snug text-[#1E2E25]">
                        {ex.item}
                      </p>
                    </div>

                    <p className="mt-4 text-xs font-semibold text-[#B3531B]">
                      Saya Bisa Membantu
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E3EAE4] bg-white py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 text-xs text-[#4E6156] sm:px-6">
          <BrandLogo size="sm" />
          <span>Komunitas berbagi mahasiswa kampus</span>
        </div>
      </footer>
    </div>
  );
}
