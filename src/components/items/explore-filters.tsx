"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import type { Category } from "@/types/database";

interface ExploreFiltersProps {
  categories: Category[];
  initialValues: {
    q: string;
    category: string;
    method: string;
    condition: string;
    buyout: boolean;
    sort: string;
  };
}

export function ExploreFilters({ categories, initialValues }: ExploreFiltersProps) {
  const router = useRouter();
  const [q, setQ] = useState(initialValues.q);
  const [category, setCategory] = useState(initialValues.category);
  const [method, setMethod] = useState(initialValues.method);
  const [condition, setCondition] = useState(initialValues.condition);
  const [buyout, setBuyout] = useState(initialValues.buyout);
  const [sort, setSort] = useState(initialValues.sort);
  const [mobileOpen, setMobileOpen] = useState(false);

  function applyFilters(next: {
    q: string;
    category: string;
    method: string;
    condition: string;
    buyout: boolean;
    sort: string;
  }) {
    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.category) params.set("category", next.category);
    if (next.method) params.set("method", next.method);
    if (next.condition) params.set("condition", next.condition);
    if (next.buyout) params.set("buyout", "1");
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    const qs = params.toString();
    router.push(qs ? `/explore?${qs}` : "/explore");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyFilters({ q, category, method, condition, buyout, sort });
  }

  function handleReset() {
    setQ("");
    setCategory("");
    setMethod("");
    setCondition("");
    setBuyout(false);
    setSort("newest");
    router.push("/explore");
  }

  const activeExtraFilterCount = [
    Boolean(category),
    Boolean(method),
    Boolean(condition),
    buyout,
    sort !== "newest",
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(q || activeExtraFilterCount > 0);

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-[#D9E2DB] bg-white p-3.5 sm:p-4"
    >
      <div className="hidden items-center justify-between border-b border-[#E6ECE7] pb-2.5 lg:flex">
        <span className="text-sm font-bold text-[#1E2E25]">Filter</span>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#A62218] hover:underline"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="explore-search" className="sr-only lg:not-sr-only lg:text-xs lg:font-semibold lg:text-[#1E2E25]">
          Cari Barang
        </Label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#68786F]"
              aria-hidden="true"
            />
            <Input
              id="explore-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buku, kalkulator..."
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="secondary" className="shrink-0 px-3.5">
            Cari
          </Button>
          <Button
            type="button"
            variant={mobileOpen || activeExtraFilterCount > 0 ? "default" : "outline"}
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="explore-advanced-filters"
            className="shrink-0 px-3 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filter</span>
            {activeExtraFilterCount > 0 ? (
              <span className="rounded bg-white/20 px-1.5 py-0.5 text-[11px] font-bold">
                {activeExtraFilterCount}
              </span>
            ) : null}
          </Button>
        </div>
      </div>

      <div
        id="explore-advanced-filters"
        className={`${mobileOpen ? "grid" : "hidden"} gap-3.5 border-t border-[#E6ECE7] pt-3.5 sm:grid-cols-2 lg:block lg:space-y-4 lg:border-t-0 lg:pt-0`}
      >
        <div className="space-y-1.5">
          <Label htmlFor="filter-method" className="text-xs font-semibold text-[#1E2E25]">
            Cara Berbagi
          </Label>
          <SelectField
            id="filter-method"
            value={method}
            onChange={(e) => {
              const val = e.target.value;
              setMethod(val);
              applyFilters({
                q,
                category,
                method: val,
                condition,
                buyout: val === "DONATION" ? false : buyout,
                sort,
              });
            }}
          >
            <option value="">Semua Metode</option>
            <option value="DONATION">Donasi</option>
            <option value="BORROWING">Pinjam</option>
            <option value="EXCHANGE">Tukar</option>
          </SelectField>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-category" className="text-xs font-semibold text-[#1E2E25]">
            Kategori
          </Label>
          <SelectField
            id="filter-category"
            value={category}
            onChange={(e) => {
              const val = e.target.value;
              setCategory(val);
              applyFilters({ q, category: val, method, condition, buyout, sort });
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

        <div className="space-y-1.5">
          <Label htmlFor="filter-condition" className="text-xs font-semibold text-[#1E2E25]">
            Kondisi
          </Label>
          <SelectField
            id="filter-condition"
            value={condition}
            onChange={(e) => {
              const val = e.target.value;
              setCondition(val);
              applyFilters({ q, category, method, condition: val, buyout, sort });
            }}
          >
            <option value="">Semua Kondisi</option>
            <option value="NEW">Baru</option>
            <option value="LIKE_NEW">Seperti Baru</option>
            <option value="GOOD">Baik</option>
            <option value="FAIR">Layak Pakai</option>
          </SelectField>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-sort" className="text-xs font-semibold text-[#1E2E25]">
            Urutan
          </Label>
          <SelectField
            id="filter-sort"
            value={sort}
            onChange={(e) => {
              const val = e.target.value;
              setSort(val);
              applyFilters({ q, category, method, condition, buyout, sort: val });
            }}
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
          </SelectField>
        </div>

        <label className="flex min-h-11 items-center gap-2.5 rounded-lg border border-[#E6ECE7] bg-[#FAFBF8] px-3 py-2 text-xs font-medium text-[#1E2E25] sm:col-span-2 lg:col-span-1">
          <input
            type="checkbox"
            checked={buyout}
            disabled={method === "DONATION"}
            onChange={(e) => {
              const checked = e.target.checked;
              setBuyout(checked);
              applyFilters({ q, category, method, condition, buyout: checked, sort });
            }}
            className="h-4 w-4 accent-[#2B6244]"
          />
          <span>Hanya yang bisa tawar beli</span>
        </label>

        {hasActiveFilters ? (
          <div className="sm:col-span-2 lg:hidden">
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
              className="w-full text-[#A62218] hover:bg-[#FEF2F1]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Reset Semua Filter
            </Button>
          </div>
        ) : null}
      </div>
    </form>
  );
}
