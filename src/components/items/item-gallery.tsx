"use client";

import { useState } from "react";
import { Maximize2, Package } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ItemImage } from "@/types/database";

export function ItemGallery({
  images,
  title,
}: {
  images: ItemImage[];
  title: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const activeImage = images[selectedIndex] ?? images[0];

  return (
    <div className="space-y-2.5">
      <div className="relative flex min-h-[260px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#D9E2DB] bg-[#FAFBF8] p-2 sm:min-h-[340px]">
        {activeImage ? (
          <>
            {/* Main detail image renders at its natural original aspect ratio without auto-cropping */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage.public_url}
              alt={title}
              width={960}
              height={720}
              fetchPriority="high"
              className="mx-auto block h-auto max-h-[560px] w-auto max-w-full rounded-lg object-contain"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Lihat gambar ukuran penuh"
              className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-[#D9E2DB] bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-[#1E2E25] shadow-xs hover:bg-[#FAFBF8]"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#2B6244]" aria-hidden="true" />
              Ukuran Asli
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-[#4E6156]">
            <Package className="h-9 w-9 text-[#6B9C78]" aria-hidden="true" />
            <span className="text-xs font-medium">Belum ada foto</span>
          </div>
        )}
      </div>

      {images.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, index) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Lihat foto ${index + 1}`}
              aria-pressed={index === selectedIndex}
              className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                index === selectedIndex
                  ? "border-[#2B6244]"
                  : "border-[#D9E2DB] opacity-75 hover:opacity-100"
              }`}
            >
              {/* Small preview thumbnail auto-crops from center so it never stretches */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.public_url}
                alt={`${title} pratinjau ${index + 1}`}
                width={120}
                height={96}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            </button>
          ))}
        </div>
      ) : null}

      {activeImage ? (
        <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
          <DialogContent className="max-w-4xl p-4 sm:p-6">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
            </DialogHeader>
            <div className="flex items-center justify-center overflow-auto rounded-lg bg-[#FAFBF8] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage.public_url}
                alt={title}
                width={1400}
                height={1400}
                className="h-auto max-h-[80vh] w-auto max-w-full object-contain"
              />
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
