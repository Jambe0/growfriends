import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GrowFriends | Berbagi Barang Mahasiswa",
    template: "%s | GrowFriends",
  },
  description:
    "Platform berbagi barang antar mahasiswa melalui donasi, pinjam, dan tukar di lingkungan kampus.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2F6B4B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${dmSans.variable} ${bricolage.variable}`}>
      <body className="min-h-screen bg-[#F7F8F5] text-[#1E2E25] antialiased selection:bg-[#DCEAE0] selection:text-[#1E2E25]">
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
