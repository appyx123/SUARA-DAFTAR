"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Check,
  Code2,
  Megaphone,
  Send,
  ShieldAlert,
} from "lucide-react";
import {
  NURSE_STANDARD_MESSAGES,
  POLI_OPTIONS,
  PRIORITY_META,
} from "@/core/lexicon-data";
import { buildFhirBundlePreview } from "@/core/fhir-mapper";
import type { Priority, TriageTicket } from "@/core/types";
import { cn } from "@/lib/utils";
import {
  sortTicketsByPriority,
  useSuaraDaftarStore,
} from "@/services/sync-store";
import { playEmergencyAlarm, speakText } from "@/services/tts-service";

function HighlightedTranscript({ ticket }: { ticket: TriageTicket }) {
  const terms = ticket.matchedTokens
    .map((t) => t.matchedTerm)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (terms.length === 0) return <span>{ticket.transcript}</span>;

  const patternFromTerm = (term: string) =>
    term
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\s+/g, "['’]?\\s+") + "['’]?";
  const regex = new RegExp(`(${terms.map(patternFromTerm).join("|")})`, "gi");
  const parts = ticket.transcript.split(regex);

  return (
    <span>
      {parts.map((part, idx) => {
        const cleanPart = part.replace(/['’]/g, "").toLowerCase();
        const matched = ticket.matchedTokens.find(
          (tk) => tk.matchedTerm.toLowerCase() === cleanPart
        );
        if (!matched) return <React.Fragment key={idx}>{part}</React.Fragment>;
        return (
          <mark
            key={idx}
            className={cn(
              "px-1 py-0.5 rounded font-semibold",
              matched.isRedFlag
                ? "bg-red-100 text-red-900"
                : matched.language !== "Indonesia"
                  ? "bg-blue-100 text-blue-900"
                  : "bg-amber-100 text-amber-950"
            )}
          >
            {part}
          </mark>
        );
      })}
    </span>
  );
}

function PriorityDot({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        "w-2.5 h-2.5 rounded-full shrink-0",
        priority === "S"
          ? "bg-red-600"
          : priority === "P"
            ? "bg-amber-500"
            : "bg-emerald-600"
      )}
    />
  );
}

export default function NurseDashboardPage() {
  const tickets = useSuaraDaftarStore((s) => s.tickets);
  const verifyTicket = useSuaraDaftarStore((s) => s.verifyTicket);
  const changeTicketPoli = useSuaraDaftarStore((s) => s.changeTicketPoli);
  const escalateTicket = useSuaraDaftarStore((s) => s.escalateTicket);
  const callTicket = useSuaraDaftarStore((s) => s.callTicket);
  const sendNurseMessage = useSuaraDaftarStore((s) => s.sendNurseMessage);
  const seedDemoTickets = useSuaraDaftarStore((s) => s.seedDemoTickets);

  const [filterPri, setFilterPri] = useState<"ALL" | Priority>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [selectedMsgId, setSelectedMsgId] = useState("");
  const [showFhir, setShowFhir] = useState(false);
  const [toast, setToast] = useState("");

  const sortedTickets = useMemo(
    () => sortTicketsByPriority(tickets),
    [tickets]
  );

  const filteredTickets = useMemo(
    () =>
      filterPri === "ALL"
        ? sortedTickets
        : sortedTickets.filter((t) => t.priority === filterPri),
    [filterPri, sortedTickets]
  );

  const activeTicket = useMemo(() => {
    if (selectedId) {
      const found = sortedTickets.find((t) => t.id === selectedId);
      if (found) return found;
    }
    return filteredTickets[0] ?? sortedTickets[0] ?? null;
  }, [filteredTickets, selectedId, sortedTickets]);

  const unverifiedRedFlags = tickets.filter(
    (t) => t.priority === "S" && t.status === "Menunggu verifikasi"
  );

  const kpi = useMemo(() => {
    const total = tickets.length;
    const red = tickets.filter((t) => t.priority === "S").length;
    const attention = tickets.filter((t) => t.priority === "P").length;
    const regular = tickets.filter((t) => t.priority === "R").length;
    const avgSec = total
      ? Math.round(tickets.reduce((s, t) => s + t.durationSec, 0) / total)
      : 0;
    return { total, red, attention, regular, avgSec };
  }, [tickets]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? "" : c)), 2500);
  };

  const handleCall = (ticket: TriageTicket) => {
    const called = callTicket(ticket.id);
    if (called) {
      speakText(
        `Nomor antrean ${called.patientInitials} ${called.code}, silakan menuju ${called.poli}.`,
        { rate: 0.85 }
      );
      notify(`Memanggil ${called.patientInitials} ${called.code}`);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium sm:max-w-sm">
          {toast}
        </div>
      )}

      {/* Page Heading */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Dasbor Perawat
          </h1>
          <p className="hidden sm:block text-sm text-slate-500 mt-0.5">
            Verifikasi keluhan, ubah poli, atau panggil pasien berdasarkan prioritas.
          </p>
        </div>

        {unverifiedRedFlags.length > 0 && (
          <button
            type="button"
            onClick={() => {
              playEmergencyAlarm();
              setSelectedId(unverifiedRedFlags[0].id);
              setMobileDetailOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
          >
            <BellRing className="w-4 h-4" />
            {unverifiedRedFlags.length} Tanda Bahaya
          </button>
        )}
      </div>

      {/* Clean Unified KPI Bar */}
      <div className="bg-slate-200 rounded-xl border border-slate-200 overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="p-4 bg-white">
          <p className="text-xs font-medium text-slate-500">Total Antrean</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {kpi.total}
            <span className="block sm:inline text-xs font-normal text-slate-400 sm:ml-2">
              rerata {kpi.avgSec} dtk
            </span>
          </p>
        </div>
        <div className="p-4 bg-white">
          <p className="text-xs font-medium text-red-700">Tanda Bahaya</p>
          <p className="text-2xl font-bold text-red-700 tabular-nums mt-1">
            {kpi.red}
          </p>
        </div>
        <div className="p-4 bg-white">
          <p className="text-xs font-medium text-amber-700">Perlu Perhatian</p>
          <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {kpi.attention}
          </p>
        </div>
        <div className="p-4 bg-white">
          <p className="text-xs font-medium text-emerald-700">Reguler</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {kpi.regular}
          </p>
        </div>
      </div>

      {tickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-base font-bold text-slate-900">
              Belum ada antrean masuk
            </h2>
            <p className="text-sm text-slate-500">
              Pendaftaran dari tab Daftar Pasien akan muncul otomatis di sini. Anda juga dapat memuat data simulasi untuk mencoba alur kerja perawat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              seedDemoTickets();
              notify("4 tiket simulasi dimuat.");
            }}
            className="px-4 py-2.5 rounded-lg bg-[#0f2d5e] text-white text-sm font-semibold hover:bg-[#173d7a] cursor-pointer"
          >
            Muat 4 Tiket Simulasi
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Clean Queue List (hidden on mobile when inspecting detail) */}
          <div
            className={cn(
              "lg:col-span-6 bg-white rounded-2xl border border-slate-200 overflow-hidden",
              mobileDetailOpen && "hidden lg:block"
            )}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Antrean ({filteredTickets.length})
              </span>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["ALL", "Semua"],
                    ["S", "Segera"],
                    ["P", "Perhatian"],
                    ["R", "Reguler"],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setFilterPri(code)}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
                      filterPri === code
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredTickets.map((t) => {
                const isSelected = activeTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(t.id);
                      setMobileDetailOpen(true);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-4 transition-colors cursor-pointer border-l-3",
                      isSelected
                        ? "bg-slate-50 border-l-[#0f2d5e]"
                        : "bg-white border-l-transparent hover:bg-slate-50/70"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <PriorityDot priority={t.priority} />
                        <span className="font-bold text-sm text-slate-900 tabular-nums">
                          {t.code}
                        </span>
                        <span className="text-sm text-slate-700 truncate">
                          {t.patientInitials} ({t.patientAge} th)
                        </span>
                      </div>
                      <span className="text-xs text-slate-400 tabular-nums shrink-0">
                        {t.timeLabel}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 mt-1.5 line-clamp-1">
                      &ldquo;{t.transcript}&rdquo;
                    </p>

                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        {t.poli}
                      </span>
                      <span>{t.status}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Clean Detail Inspector (full-screen master-detail on mobile) */}
          {activeTicket && (
            <div
              className={cn(
                "lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 lg:sticky lg:top-20",
                !mobileDetailOpen && "hidden lg:block"
              )}
            >
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f2d5e] pb-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Antrean
              </button>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <PriorityDot priority={activeTicket.priority} />
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {PRIORITY_META[activeTicket.priority].label} ·{" "}
                      {activeTicket.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
                    Tiket {activeTicket.code} — {activeTicket.patientInitials} (
                    {activeTicket.patientAge} th)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeTicket.cardCode} · Profil {activeTicket.profile} ·
                    Bahasa {activeTicket.detectedLanguages.join("/")}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-600 tabular-nums">
                  Keyakinan {Math.round(activeTicket.confidence * 100)}%
                </span>
              </div>

              {/* Transcript */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Ucapan Pasien
                </p>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-900 leading-relaxed">
                  &ldquo;
                  <HighlightedTranscript ticket={activeTicket} />
                  &rdquo;
                </div>
              </div>

              {/* Matched concepts & rule reasons */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Gejala Terdeteksi
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeTicket.matchedTokens.length > 0 ? (
                    activeTicket.matchedTokens
                      .filter(
                        (tok, i, arr) =>
                          arr.findIndex(
                            (t) =>
                              t.conceptId === tok.conceptId &&
                              t.language === tok.language
                          ) === i
                      )
                      .map((tok, i) => (
                        <span
                          key={`${tok.conceptId}-${i}`}
                        className={cn(
                          "text-xs px-2.5 py-1 rounded-md font-medium border",
                          tok.isRedFlag
                            ? "bg-red-50 text-red-800 border-red-200"
                            : "bg-slate-50 text-slate-700 border-slate-200"
                        )}
                      >
                        {tok.conceptLabel}
                        {tok.language !== "Indonesia"
                          ? ` (${tok.language})`
                          : ""}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">
                      Tidak dikenali sistem (dialihkan ke perawat).
                    </span>
                  )}
                </div>

                {activeTicket.ruleReasons.length > 0 && (
                  <div className="text-xs text-slate-600 space-y-1 pt-1">
                    {activeTicket.ruleReasons.map((r, i) => (
                      <p key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Decision Controls */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Poli Tujuan
                  </label>
                  <select
                    value={activeTicket.poli}
                    onChange={(e) => {
                      changeTicketPoli(activeTicket.id, e.target.value);
                      notify(`Poli tiket ${activeTicket.code} diubah.`);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                  >
                    {POLI_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      verifyTicket(activeTicket.id);
                      notify(`Tiket ${activeTicket.code} disetujui.`);
                    }}
                    className="py-2.5 px-3 rounded-lg bg-[#0f2d5e] text-white font-semibold text-xs hover:bg-[#173d7a] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Setujui
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCall(activeTicket)}
                    className="py-2.5 px-3 rounded-lg border border-slate-300 text-slate-800 font-semibold text-xs hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5" /> Panggil
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      escalateTicket(activeTicket.id);
                      playEmergencyAlarm();
                      notify(`Tiket ${activeTicket.code} dinaikkan ke SEGERA.`);
                    }}
                    className="py-2.5 px-3 rounded-lg border border-red-300 text-red-700 font-semibold text-xs hover:bg-red-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> SEGERA
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedMsgId}
                    onChange={(e) => setSelectedMsgId(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                  >
                    <option value="">Kirim pesan standar ke pasien...</option>
                    {NURSE_STANDARD_MESSAGES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedMsgId}
                    onClick={() => {
                      const msg = NURSE_STANDARD_MESSAGES.find(
                        (m) => m.id === selectedMsgId
                      );
                      if (!msg) return;
                      sendNurseMessage(activeTicket.code, msg.text);
                      speakText(msg.text, { rate: 0.85 });
                      notify(`Pesan "${msg.label}" terkirim.`);
                      setSelectedMsgId("");
                    }}
                    className="w-full sm:w-auto justify-center px-3.5 py-2.5 sm:py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Kirim
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFhir((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0f2d5e] cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {showFhir
                    ? "Sembunyikan pratinjau HL7-FHIR"
                    : "Lihat pratinjau HL7-FHIR (SIMPUS/SATUSEHAT)"}
                </button>
                {showFhir && (
                  <pre className="mt-2 p-3 rounded-lg bg-slate-900 text-slate-100 text-[11px] overflow-x-auto max-h-56">
                    {JSON.stringify(
                      buildFhirBundlePreview(activeTicket),
                      null,
                      2
                    )}
                  </pre>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
