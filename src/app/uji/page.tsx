"use client";

import React, { useMemo, useState } from "react";
import { Check, Download, Play, Trash2, X } from "lucide-react";
import {
  OFFICIAL_TEST_SCENARIOS,
  runTestSuite,
  type SuiteSummary,
} from "@/core/test-scenarios";
import { cn } from "@/lib/utils";
import { useSuaraDaftarStore } from "@/services/sync-store";

export default function TestAndEvalPage() {
  const lexicon = useSuaraDaftarStore((s) => s.lexicon);
  const tickets = useSuaraDaftarStore((s) => s.tickets);
  const clearTickets = useSuaraDaftarStore((s) => s.clearTickets);

  const [summary, setSummary] = useState<SuiteSummary | null>(null);

  const pilotMetrics = useMemo(() => {
    const n = tickets.length;
    if (n === 0) return { n: 0, avgSec: 0, agreementPct: 0, fallbackCount: 0 };
    const avgSec = Math.round(
      tickets.reduce((acc, t) => acc + t.durationSec, 0) / n
    );
    const verified = tickets.filter((t) => t.status !== "Menunggu verifikasi");
    const agreed = verified.filter((t) => !t.nurseOverride).length;
    const agreementPct = verified.length
      ? Math.round((agreed / verified.length) * 100)
      : 100;
    const fallbackCount = tickets.filter(
      (t) => t.mode === "fallback" || t.mode === "help"
    ).length;
    return { n, avgSec, agreementPct, fallbackCount };
  }, [tickets]);

  const handleRun = () => {
    setSummary(runTestSuite(lexicon, OFFICIAL_TEST_SCENARIOS));
  };

  const handleExportCsv = () => {
    const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = [
      "waktu",
      "kode",
      "inisial",
      "usia",
      "profil",
      "keluhan",
      "terdeteksi",
      "saran_poli",
      "poli_akhir",
      "prioritas",
      "override_perawat",
      "keyakinan",
      "bahasa",
      "durasi_detik",
      "pengulangan",
      "status",
    ].join(",");

    const rows = tickets.map((t) =>
      [
        t.timeLabel,
        t.code,
        t.patientInitials,
        t.patientAge,
        t.profile,
        t.transcript,
        t.keywords.join("; "),
        t.suggestedPoli,
        t.poli,
        t.priority,
        t.nurseOverride ? "ya" : "tidak",
        t.confidence.toFixed(2),
        t.detectedLanguages.join("/"),
        t.durationSec,
        t.retryCount,
        t.status,
      ]
        .map(q)
        .join(",")
    );

    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "log-suara-daftar.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Uji Skenario
          </h1>
          <p className="hidden sm:block text-sm text-slate-500 mt-0.5 max-w-2xl">
            Verifikasi 16 kalimat uji Lampiran 1 terhadap mesin pencocokan berbasis aturan (uji logika pada teks, bukan akurasi ucapan lapangan).
          </p>
        </div>

        <button
          type="button"
          onClick={handleRun}
          className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0f2d5e] text-white font-semibold text-sm hover:bg-[#173d7a] cursor-pointer"
        >
          <Play className="w-4 h-4" /> Jalankan 16 Skenario
        </button>
      </div>

      {summary && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200">
            <div className="p-4">
              <p className="text-xs text-slate-500">Kesesuaian Poli &amp; Prioritas</p>
              <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-0.5">
                {summary.accuracyPct}% ({summary.passed}/{summary.total})
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500">Recall Tanda Bahaya</p>
              <p className="text-2xl font-bold text-red-700 tabular-nums mt-0.5">
                {summary.redFlagDetected}/{summary.redFlagTotal}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500">Alarm Palsu</p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {summary.falseAlarms}
              </p>
            </div>
          </div>

          {/* Mobile stacked scenario list */}
          <div className="sm:hidden divide-y divide-slate-100">
            {summary.results.map((r) => (
              <div key={r.scenario.id} className="p-4 space-y-1.5">
                <p className="text-sm text-slate-900 font-medium">
                  {r.scenario.id}. {r.scenario.utterance}
                </p>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-600">
                    Kunci {r.expectedCode} → Hasil{" "}
                    <strong className="text-slate-900">{r.actualCode}</strong>
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 font-semibold",
                      r.passed ? "text-emerald-700" : "text-red-700"
                    )}
                  >
                    {r.passed ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <X className="w-3.5 h-3.5" />
                    )}
                    {r.passed ? "Sesuai" : "Beda"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Tablet/Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold w-10">#</th>
                  <th className="py-2.5 px-4 font-semibold">Kalimat Uji</th>
                  <th className="py-2.5 px-4 font-semibold">Kunci</th>
                  <th className="py-2.5 px-4 font-semibold">Hasil</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.results.map((r) => (
                  <tr key={r.scenario.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-xs text-slate-400 tabular-nums">
                      {r.scenario.id}
                    </td>
                    <td className="py-2.5 px-4 text-slate-900">
                      {r.scenario.utterance}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600">
                      {r.expectedCode}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900">
                      {r.actualCode}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-semibold",
                          r.passed ? "text-emerald-700" : "text-red-700"
                        )}
                      >
                        {r.passed ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <X className="w-3.5 h-3.5" />
                        )}
                        {r.passed ? "Sesuai" : "Beda"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Session Metrics & Export */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Data Log Sesi Pilot
            </h2>
            <p className="text-xs text-slate-500">
              Target pilot Bab 3.10: kesesuaian saran poli dengan penilaian perawat ≥ 80%.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={tickets.length === 0}
              className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Unduh CSV ({tickets.length})
            </button>
            <button
              type="button"
              onClick={clearTickets}
              disabled={tickets.length === 0}
              className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Kosongkan Antrean
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Sesi Tercatat</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">
              {pilotMetrics.n}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Rerata Durasi</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">
              {pilotMetrics.avgSec} dtk
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Kesesuaian vs Perawat</p>
            <p className="text-xl font-bold text-emerald-700 tabular-nums">
              {pilotMetrics.agreementPct}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Dialihkan ke Perawat</p>
            <p className="text-xl font-bold text-amber-700 tabular-nums">
              {pilotMetrics.fallbackCount}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
