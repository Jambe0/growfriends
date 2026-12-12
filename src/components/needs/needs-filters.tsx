"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import type { Category } from "@/types/database";

interface NeedsFiltersProps {
  categories: Category[];
  initialValues: {
    q: string;
    category: string;
    method: string;
    status: string;
  };
}

export function NeedsFilters({ categories, initialValues }: NeedsFiltersProps) {
  const router = useRouter();
  const [q, setQ] = useState(initialValues.q);
  const [category, setCategory] = useState(initialValues.category);
  const [method, setMethod] = useState(initialValues.method);
  const [status, setStatus] = useState(initialValues.status);
  const [mobileOpen, setMobileOpen] = useState(false);

  function apply(next: { q: string; category: string; method: string; status: string }) {
    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.category) params.set("category", next.category);
    if (next.method) params.set("method", next.method);
    if (next.status) params.set("status", next.status);
    const qs = params.toString();
    router.push(qs ? `/needs?${qs}` : "/needs");
  }

  function handleReset() {
    setQ("");
    setCategory("");
    setMethod("");
    setStatus("");
    router.push("/needs");
  }

  const extraCount = [Boolean(category), Boolean(method), Boolean(status)].filter(Boolean).length;
  const hasFilters = Boolean(q || extraCount > 0);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply({ q, category, method, status });
      }}
      className="flex flex-col gap-3 rounded-xl border border-[#D4DDD6] bg-white p-3.5 lg:flex-row lg:items-center"
    >
      <div className="flex flex-1 gap-2">
        <div className="relative min-w-0 flex-1">
          <Label htmlFor="needs-search" className="sr-only">
            Cari kebutuhan mahasiswa
          </Label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#68786F]"
            aria-hidden="true"
          />
          <Input
            id="needs-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari kalkulator, jas lab, buku..."
            className="pl-10"
          />
        </div>

        <Button type="submit" variant="secondary" className="shrink-0 px-3.5 lg:hidden">
          Cari
        </Button>

        <Button
          type="button"
          variant={mobileOpen || extraCount > 0 ? "default" : "outline"}
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="needs-advanced-filters"
          className="shrink-0 px-3 sm:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {extraCount > 0 ? (
            <span className="rounded bg-white/20 px-1.5 py-0.5 text-[11px] font-bold">
              {extraCount}
            </span>
          ) : null}
        </Button>
      </div>

      <div
        id="needs-advanced-filters"
        className={`${mobileOpen ? "grid" : "hidden"} grid-cols-1 gap-2 sm:grid sm:grid-cols-3 lg:w-[500px]`}
      >
        <div>
          <Label htmlFor="needs-filter-cat" className="sr-only">
            Kategori
          </Label>
          <SelectField
            id="needs-filter-cat"
            value={category}
            onChange={(e) => {
              const val = e.target.value;
              setCategory(val);
              apply({ q, category: val, method, status });
            }}
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </SelectField>
        </div>

        <div>
          <Label htmlFor="needs-filter-method" className="sr-only">
            Metode Berbagi
          </Label>
          <SelectField
            id="needs-filter-method"
            value={method}
            onChange={(e) => {
              const val = e.target.value;
              setMethod(val);
              apply({ q, category, method: val, status });
            }}
          >
            <option value="">Semua Metode</option>
            <option value="DONATION">Donasi</option>
            <option value="BORROWING">Pinjam</option>
            <option value="EXCHANGE">Tukar</option>
          </SelectField>
        </div>

        <div>
          <Label htmlFor="needs-filter-status" className="sr-only">
            Status Kebutuhan
          </Label>
          <SelectField
            id="needs-filter-status"
            value={status}
            onChange={(e) => {
              const val = e.target.value;
              setStatus(val);
              apply({ q, category, method, status: val });
            }}
          >
            <option value="">Semua Status</option>
            <option value="OPEN">Masih Dibutuhkan</option>
            <option value="FULFILLED">Terpenuhi</option>
            <option value="CLOSED">Ditutup</option>
          </SelectField>
        </div>
      </div>

      <div className="hidden items-center gap-2 lg:flex">
        <Button type="submit" variant="secondary">
          Cari
        </Button>
        {hasFilters ? (
          <Button type="button" variant="ghost" onClick={handleReset}>
            <X className="h-4 w-4" aria-hidden="true" />
            Reset
          </Button>
        ) : null}
      </div>

      {hasFilters ? (
        <div className={`${mobileOpen ? "block" : "hidden"} sm:block lg:hidden`}>
          <Button
            type="button"
            variant="ghost"
            onClick={handleReset}
            className="w-full text-[#A62218] hover:bg-[#FEF2F1] sm:w-auto"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Reset Filter
          </Button>
        </div>
      ) : null}
    </form>
  );
}
