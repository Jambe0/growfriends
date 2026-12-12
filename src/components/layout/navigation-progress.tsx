"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [state, setState] = useState<{
    active: boolean;
    percent: number;
    startedKey: string;
  }>({
    active: false,
    percent: 0,
    startedKey: routeKey,
  });

  const trickleRef = useRef<number | null>(null);
  const currentKeyRef = useRef(routeKey);

  useEffect(() => {
    currentKeyRef.current = routeKey;
    if (trickleRef.current) {
      window.clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
  }, [routeKey]);

  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      const nextKey = `${nextUrl.pathname}?${nextUrl.searchParams.toString()}`;
      if (nextKey === currentKeyRef.current) return;

      if (trickleRef.current) {
        window.clearInterval(trickleRef.current);
      }

      const startedKey = currentKeyRef.current;
      setState({ active: true, percent: 24, startedKey });

      trickleRef.current = window.setInterval(() => {
        setState((prev) => {
          if (!prev.active || prev.startedKey !== currentKeyRef.current) {
            return prev;
          }
          const nextPercent = prev.percent >= 88 ? 88 : prev.percent + Math.max(2, (90 - prev.percent) * 0.16);
          return { ...prev, percent: nextPercent };
        });
      }, 180);
    }

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      if (trickleRef.current) {
        window.clearInterval(trickleRef.current);
      }
    };
  }, []);

  const isVisible = state.active && state.startedKey === routeKey;
  if (!isVisible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent"
    >
      <div
        className="h-full bg-[#2B6244] transition-[width] duration-200 ease-out"
        style={{ width: `${state.percent}%` }}
      />
    </div>
  );
}
