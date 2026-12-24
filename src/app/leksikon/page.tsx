"use client";

import React, { useMemo, useState } from "react";
import { Download, Plus, Search, Trash2 } from "lucide-react";
import { SYMPTOM_CONCEPTS, YES_NO_VOCAB } from "@/core/lexicon-data";
import type { Language } from "@/core/types";
import { cn } from "@/lib/utils";
import { useSuaraDaftarStore } from "@/services/sync-store";

export default function LexiconPage() {
  const lexicon = useSuaraDaftarStore((s) => s.lexicon);
  const addLexiconEntry = useSuaraDaftarStore((s) => s.addLexiconEntry);
  const toggleLexiconVerified = useSuaraDaftarStore(
    (s) => s.toggleLexiconVerified
  );
  const removeLexiconEntry = useSuaraDaftarStore((s) => s.removeLexiconEntry);

  const [conceptId, setConceptId] = useState(SYMPTOM_CONCEPTS[0].id);
  const [language, setLanguage] = useState<Language>("Makassar");
  const [term, setTerm] = useState("");
  const [source, setSource] = useState("");
  const [verified, setVerified] = useState(false);

  const [search, setSearch] = useState("");
  const [langFilter, setLangFilter] = useState<"ALL" | Language>("ALL");
  const [showAddMobile, setShowAddMobile] = useState(false);
  const [toast, setToast] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? "" : c)), 2400);
  };

  const filteredLexicon = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lexicon.filter((item) => {
      if (langFilter !== "ALL" && item.language !== langFilter) return false;
      if (!q) return true;
      const conceptLabel =
        SYMPTOM_CONCEPTS.find((c) => c.id === item.conceptId)?.label ?? "";
      return (
        item.term.toLowerCase().includes(q) ||
        conceptLabel.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q)
      );
    });
  }, [langFilter, lexicon, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) {
      notify("Masukkan kata atau frasa daerah terlebih dahulu.");
      return;
    }
    addLexiconEntry({ conceptId, language, term, verified, source });
    setTerm("");
    setSource("");
    setVerified(false);
    notify("Kata ditambahkan ke leksikon.");
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(lexicon, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leksikon-suara-daftar.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium sm:max-w-sm">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Leksikon Bugis &amp; Makassar
          </h1>
          <p className="hidden sm:block text-sm text-slate-500 mt-0.5 max-w-2xl">
            Entri awal Bugis dan Makassar (3 konsep dasar) masih berstatus belum diverifikasi penutur asli dan siap dilengkapi bersama penutur asli atau kamus.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowAddMobile((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f2d5e] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {showAddMobile ? "Tutup Form" : "Tambah Kata"}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form (collapsible on mobile so list is immediately clean) */}
        <form
          onSubmit={handleAdd}
          className={cn(
            "lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-4",
            !showAddMobile && "hidden lg:block"
          )}
        >
          <h2 className="text-sm font-bold text-slate-900">
            Tambah Padanan Kata Daerah
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Konsep Gejala
              </label>
              <select
                value={conceptId}
                onChange={(e) => setConceptId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {SYMPTOM_CONCEPTS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Bahasa
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Makassar">Makassar</option>
                <option value="Bugis">Bugis</option>
                <option value="Indonesia">Indonesia</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kata / Frasa
              </label>
              <input
                type="text"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Contoh: garring ulu"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Sumber (Penutur / Kamus)
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Kamus / Penutur asli"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
                className="w-4 h-4 accent-[#0f2d5e]"
              />
              Sudah diverifikasi penutur asli
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#0f2d5e] text-white font-semibold text-sm hover:bg-[#173d7a] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Kata
          </button>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">
              Konfirmasi Suara (Ya / Tidak)
            </p>
            <p>Ya: {YES_NO_VOCAB.yes.join(", ")}</p>
            <p>Tidak: {YES_NO_VOCAB.no.join(", ")}</p>
          </div>
        </form>

        {/* Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-48">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kata daerah atau gejala..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#0f2d5e]"
              />
            </div>
            <div className="flex gap-1">
              {(["ALL", "Bugis", "Makassar", "Indonesia"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLangFilter(l)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer",
                    langFilter === l
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {l === "ALL" ? "Semua" : l}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile stacked list (no horizontal scroll) */}
          <div className="sm:hidden divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {filteredLexicon.map((entry) => {
              const concept = SYMPTOM_CONCEPTS.find(
                (c) => c.id === entry.conceptId
              );
              return (
                <div key={entry.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        {entry.term}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {entry.language} · {concept?.label ?? entry.conceptId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLexiconEntry(entry.id)}
                      aria-label={`Hapus ${entry.term}`}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 truncate">
                      {entry.source}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleLexiconVerified(entry.id)}
                      className={cn(
                        "font-medium shrink-0 cursor-pointer hover:underline",
                        entry.verified ? "text-emerald-700" : "text-amber-700"
                      )}
                    >
                      {entry.verified ? "Terverifikasi" : "Belum diverifikasi"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tablet/Desktop table */}
          <div className="hidden sm:block overflow-x-auto max-h-[520px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Kata Daerah</th>
                  <th className="py-2.5 px-4 font-semibold">Bahasa</th>
                  <th className="py-2.5 px-4 font-semibold">Konsep Gejala</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLexicon.map((entry) => {
                  const concept = SYMPTOM_CONCEPTS.find(
                    (c) => c.id === entry.conceptId
                  );
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-semibold text-slate-900">
                        {entry.term}
                        <span className="block text-[11px] font-normal text-slate-400">
                          {entry.source}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {entry.language}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-700">
                        {concept?.label ?? entry.conceptId}
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => toggleLexiconVerified(entry.id)}
                          className={cn(
                            "text-xs font-medium cursor-pointer hover:underline",
                            entry.verified
                              ? "text-emerald-700"
                              : "text-amber-700"
                          )}
                        >
                          {entry.verified ? "Terverifikasi" : "Belum"}
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeLexiconEntry(entry.id)}
                          aria-label={`Hapus ${entry.term}`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
