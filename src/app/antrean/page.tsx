"use client";

import React, { useMemo } from "react";
import { Lock } from "lucide-react";
import { PRIORITY_META } from "@/core/lexicon-data";
import { cn } from "@/lib/utils";
import {
  sortTicketsByPriority,
  useSuaraDaftarStore,
} from "@/services/sync-store";

export default function PublicQueuePage() {
  const tickets = useSuaraDaftarStore((s) => s.tickets);
  const lastCalledTicketId = useSuaraDaftarStore((s) => s.lastCalledTicketId);

  const waiting = useMemo(
    () =>
      sortTicketsByPriority(tickets.filter((t) => t.status !== "Dipanggil")),
    [tickets]
  );

  const called = useMemo(
    () => tickets.filter((t) => t.status === "Dipanggil").reverse(),
    [tickets]
  );

  const spotlight =
    called.find((t) => t.id === lastCalledTicketId) ?? called[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Layar Antrean Publik
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tampilan monitor ruang tunggu Puskesmas.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Lock className="w-3.5 h-3.5 text-emerald-600" />
          Privasi terjaga: keluhan tidak pernah ditampilkan
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Spotlight */}
        <div className="lg:col-span-5 rounded-2xl bg-[#0f2d5e] text-white p-6 sm:p-8 flex flex-col justify-between min-h-60 sm:min-h-72">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">
            Sedang Dipanggil
          </p>

          {spotlight ? (
            <div className="my-6 sm:my-8 space-y-2">
              <p className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight tabular-nums">
                {spotlight.patientInitials} {spotlight.code}
              </p>
              <p className="text-lg sm:text-xl font-medium text-blue-100">
                {spotlight.poli}
              </p>
            </div>
          ) : (
            <div className="my-8 text-blue-200/80">
              <p className="text-xl font-semibold">Belum ada panggilan</p>
              <p className="text-xs mt-1">
                Otomatis diperbarui saat perawat memanggil pasien.
              </p>
            </div>
          )}

          <p className="text-xs text-blue-200/70">
            SUARA-DAFTAR · Puskesmas Kota Makassar
          </p>
        </div>

        {/* Waiting Grid */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Menunggu Giliran ({waiting.length})
          </p>

          {waiting.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">
              Tidak ada pasien menunggu saat ini.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {waiting.map((q) => (
                <div
                  key={q.id}
                  className={cn(
                    "rounded-xl p-4 border text-center",
                    q.priority === "S"
                      ? "bg-red-50 border-red-300 text-red-900"
                      : "bg-slate-50 border-slate-200 text-slate-900"
                  )}
                >
                  <p className="text-2xl font-bold tabular-nums">
                    {q.patientInitials} {q.code}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{q.poli}</p>
                  <p className="text-[11px] font-semibold mt-2 text-slate-500">
                    {PRIORITY_META[q.priority].label}
                  </p>
                </div>
              ))}
            </div>
          )}

          {called.length > 1 && (
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Panggilan Sebelumnya
              </p>
              <div className="flex flex-wrap gap-2">
                {called.slice(1, 7).map((c) => (
                  <span
                    key={c.id}
                    className="px-2.5 py-1 rounded-md bg-slate-100 text-xs font-medium text-slate-700 tabular-nums"
                  >
                    {c.patientInitials} {c.code} · {c.poli}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
