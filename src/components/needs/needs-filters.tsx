"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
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

  const hasFilters = Boolean(q || category || method || status);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply({ q, category, method, status });
      }}
      className="flex flex-col gap-3 rounded-xl border border-[#D4DDD6] bg-white p-3.5 lg:flex-row lg:items-center"
    >
      <div className="relative flex-1">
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
          className="pl-9 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:w-[540px]">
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
            className="text-xs"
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
            className="text-xs"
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
            className="text-xs"
          >
            <option value="">Semua Status</option>
            <option value="OPEN">Masih Dibutuhkan</option>
            <option value="FULFILLED">Terpenuhi</option>
            <option value="CLOSED">Ditutup</option>
          </SelectField>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" variant="secondary">
          Cari
        </Button>
        {hasFilters ? (
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
        ) : null}
      </div>
    </form>
  );
}
