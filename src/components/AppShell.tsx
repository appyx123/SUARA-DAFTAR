"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mic } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSuaraDaftarStore } from "@/services/sync-store";
import { webSpeechAdapter } from "@/services/speech-adapter";

const NAV_ITEMS = [
  { href: "/kiosk", label: "Daftar Pasien" },
  { href: "/perawat", label: "Dasbor Perawat" },
  { href: "/antrean", label: "Antrean Publik" },
  { href: "/leksikon", label: "Leksikon" },
  { href: "/uji", label: "Uji Skenario" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrate = useSuaraDaftarStore((s) => s.hydrate);
  const largeText = useSuaraDaftarStore((s) => s.accessibility.largeText);
  const toggleLargeText = useSuaraDaftarStore((s) => s.toggleLargeText);
  const tickets = useSuaraDaftarStore((s) => s.tickets);

  const [online, setOnline] = useState(true);
  const [speechReady, setSpeechReady] = useState(false);

  useEffect(() => {
    hydrate();
    setOnline(navigator.onLine);
    setSpeechReady(webSpeechAdapter.isSupported());

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [hydrate]);

  // Actually scale root font-size on <html> so all rem typography responds cleanly
  useEffect(() => {
    document.documentElement.classList.toggle("sd-large-text", largeText);
  }, [largeText]);

  const unverifiedRedFlags = tickets.filter(
    (t) => t.priority === "S" && t.status === "Menunggu verifikasi"
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#0f172a] overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 min-h-14 sm:h-16 py-2 sm:py-0 flex items-center justify-between gap-3 sm:gap-6">
          {/* Brand */}
          <Link href="/kiosk" className="flex items-center gap-2.5 shrink-0">
            <span className="w-8 h-8 rounded-lg bg-[#0f2d5e] text-white flex items-center justify-center">
              <Mic className="w-4 h-4" />
            </span>
            <div className="leading-tight">
              <span className="font-bold text-sm tracking-tight text-[#0f2d5e] block">
                SUARA-DAFTAR
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:block">
                Puskesmas Kota Makassar
              </span>
            </div>
          </Link>

          {/* Clean underline navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center h-full gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const showAlert =
                item.href === "/perawat" && unverifiedRedFlags > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative h-full inline-flex items-center gap-1.5 px-3 text-sm font-medium transition-colors",
                    active
                      ? "text-[#0f2d5e] font-semibold"
                      : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  <span>{item.label}</span>
                  {showAlert && (
                    <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold bg-red-600 text-white">
                      {unverifiedRedFlags}
                    </span>
                  )}
                  {active && (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#0f2d5e] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Subtle status + real text size control */}
          <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
            <span className="hidden lg:inline-flex items-center gap-1.5">
              <span
                className={cn(
                  "w-2 h-2 rounded-full",
                  online && speechReady
                    ? "bg-emerald-500"
                    : online
                      ? "bg-amber-400"
                      : "bg-red-500"
                )}
              />
              {!online
                ? "Offline"
                : speechReady
                  ? "Suara siap"
                  : "Mode teks"}
            </span>

            <button
              type="button"
              onClick={toggleLargeText}
              aria-pressed={largeText}
              title="Ubah ukuran huruf untuk kemudahan membaca"
              className={cn(
                "px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap",
                largeText
                  ? "bg-[#0f2d5e] text-white border-[#0f2d5e]"
                  : "bg-white text-slate-700 border-slate-300 hover:border-slate-400 hover:text-slate-900"
              )}
            >
              <span className="hidden sm:inline">
                {largeText ? "Teks Besar: Aktif" : "Perbesar Teks"}
              </span>
              <span className="sm:hidden">
                {largeText ? "Teks Besar ✓" : "Teks +"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet scrollable nav */}
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-slate-100 px-3 flex items-center gap-1 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const showAlert =
              item.href === "/perawat" && unverifiedRedFlags > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "py-2.5 px-3 text-xs font-medium whitespace-nowrap border-b-2 transition-colors inline-flex items-center gap-1.5",
                  active
                    ? "border-[#0f2d5e] text-[#0f2d5e] font-semibold"
                    : "border-transparent text-slate-500"
                )}
              >
                <span>{item.label}</span>
                {showAlert && (
                  <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full text-[10px] font-bold bg-red-600 text-white">
                    {unverifiedRedFlags}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-3.5 px-4 text-center text-xs text-slate-500">
        SUARA-DAFTAR · Alat bantu pendaftaran berbasis aturan, bukan alat diagnosis medis. Keputusan akhir tetap pada tenaga kesehatan.
      </footer>
    </div>
  );
}
