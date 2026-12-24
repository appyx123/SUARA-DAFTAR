import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "SUARA-DAFTAR · Pendaftaran Suara & Skrining Tanda Bahaya",
  description:
    "Inovasi pendaftaran berbasis suara dengan leksikon bahasa daerah Bugis & Makassar serta skrining tanda bahaya untuk layanan kesehatan primer yang inklusif di Kota Makassar.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#0A2A66",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#eef2f9] text-[#0a1f44]"
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
