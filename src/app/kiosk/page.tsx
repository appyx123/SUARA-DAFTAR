"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Mic,
  MicOff,
  PhoneCall,
  QrCode,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  ACCESSIBILITY_PROFILES,
  DEMO_PATIENTS,
  EXAMPLE_UTTERANCES,
  PRIORITY_META,
} from "@/core/lexicon-data";
import { analyzeComplaint, parseYesNoVoice } from "@/core/triage-engine";
import type { PatientCard, TriageAnalysis, TriageTicket } from "@/core/types";
import { cn } from "@/lib/utils";
import { useSuaraDaftarStore } from "@/services/sync-store";
import { webSpeechAdapter } from "@/services/speech-adapter";
import { playEmergencyAlarm, speakText } from "@/services/tts-service";
import {
  DemoQrCardsGrid,
  QrCameraScanner,
} from "@/components/QrScannerModal";

type KioskStep = "idle" | "listen" | "confirm" | "done";

const STEPS: { key: KioskStep; label: string }[] = [
  { key: "idle", label: "1. Kartu" },
  { key: "listen", label: "2. Keluhan" },
  { key: "confirm", label: "3. Konfirmasi" },
  { key: "done", label: "4. Tiket" },
];

export default function KioskPage() {
  const hydrated = useSuaraDaftarStore((s) => s.hydrated);
  const consentGiven = useSuaraDaftarStore((s) => s.consentGiven);
  const consentAccepted = useSuaraDaftarStore((s) => s.consentAccepted);
  const setConsentItem = useSuaraDaftarStore((s) => s.setConsentItem);
  const acceptConsent = useSuaraDaftarStore((s) => s.acceptConsent);
  const accessibility = useSuaraDaftarStore((s) => s.accessibility);
  const setProfile = useSuaraDaftarStore((s) => s.setProfile);
  const toggleSpeechRate = useSuaraDaftarStore((s) => s.toggleSpeechRate);
  const lexicon = useSuaraDaftarStore((s) => s.lexicon);
  const tickets = useSuaraDaftarStore((s) => s.tickets);
  const addTicket = useSuaraDaftarStore((s) => s.addTicket);
  const activeNurseMessage = useSuaraDaftarStore((s) => s.activeNurseMessage);
  const clearNurseMessage = useSuaraDaftarStore((s) => s.clearNurseMessage);

  const [showConsent, setShowConsent] = useState(false);
  const [activePatient, setActivePatient] = useState<PatientCard | null>(null);
  const [cardScanned, setCardScanned] = useState(false);
  const [scanFailures, setScanFailures] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [showQrDemo, setShowQrDemo] = useState(false);

  const [step, setStep] = useState<KioskStep>("idle");
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [demoInput, setDemoInput] = useState("");
  const [showTextDemo, setShowTextDemo] = useState(false);
  const [promptMessage, setPromptMessage] = useState(
    "Silakan ceritakan keluhan Anda."
  );
  const [analysis, setAnalysis] = useState<TriageAnalysis | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [issuedTicket, setIssuedTicket] = useState<TriageTicket | null>(null);
  const [toast, setToast] = useState("");

  const startTimeRef = useRef<number>(0);
  const stopRecRef = useRef<(() => void) | null>(null);
  const activePatientRef = useRef<PatientCard | null>(null);
  const handleUtteranceRef = useRef<(u: string, c?: number) => void>(() => {});
  const kbBufferRef = useRef("");
  const kbTimeRef = useRef(0);

  const canAcceptConsent = consentGiven[0] && consentGiven[1];

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 3200);
  }, []);

  const speak = useCallback(
    (msg: string, onEnd?: () => void) => {
      setPromptMessage(msg);
      speakText(msg, {
        rate: accessibility.speechRate,
        mute: accessibility.muteTts,
        onEnd,
      });
    },
    [accessibility.muteTts, accessibility.speechRate]
  );

  const issueFinalTicket = useCallback(
    (
      patient: PatientCard,
      res: {
        keywords: string[];
        matchedTokens: TriageAnalysis["matchedTokens"];
        poli: string;
        priority: TriageAnalysis["priority"];
        confidence: number;
        ruleReasons: string[];
        detectedLanguages: TriageAnalysis["detectedLanguages"];
      },
      utterance: string,
      mode: TriageTicket["mode"],
      retries: number
    ) => {
      const durationSec = Math.max(
        1,
        Math.round((performance.now() - startTimeRef.current) / 1000)
      );
      const created = addTicket({
        patientInitials: patient.initials,
        patientName: patient.displayName,
        cardCode: patient.cardCode,
        cardVerified: cardScanned,
        patientAge: patient.age,
        profile: accessibility.profile,
        transcript: utterance,
        keywords: res.keywords,
        matchedTokens: res.matchedTokens,
        suggestedPoli: res.poli,
        poli: res.poli,
        suggestedPriority: res.priority,
        priority: res.priority,
        confidence: res.confidence,
        ruleReasons: res.ruleReasons,
        detectedLanguages: res.detectedLanguages,
        durationSec,
        retryCount: retries,
        mode,
        status: "Menunggu verifikasi",
        nurseOverride: false,
      });

      setIssuedTicket(created);
      setStep("done");

      const waitingCount =
        tickets.filter((t) => t.status === "Menunggu verifikasi").length + 1;
      if (res.priority === "S" || mode === "help") {
        playEmergencyAlarm();
      }
      speak(
        res.priority === "S"
          ? `Mohon tetap duduk. Petugas segera datang. Nomor Anda ${created.code}.`
          : `Nomor antrean ${created.code}, ${created.poli}. Perkiraan tunggu ${waitingCount * 5} menit.`
      );
    },
    [accessibility.profile, addTicket, cardScanned, speak, tickets]
  );

  const startVoiceListen = useCallback(() => {
    stopRecRef.current?.();
    stopRecRef.current = webSpeechAdapter.start({
      lang: "id-ID",
      interimResults: true,
      onStart: () => setIsListening(true),
      onResult: (r) => {
        setTranscript(r.transcript);
        if (r.isFinal) {
          setIsListening(false);
          handleUtteranceRef.current(r.transcript, r.confidence);
        }
      },
      onError: (msg) => {
        setIsListening(false);
        notify(msg);
      },
      onEnd: () => setIsListening(false),
    });
  }, [notify]);

  const handleFail = useCallback(
    (patient: PatientCard, utterance: string, currentRetries: number) => {
      const nextRetries = currentRetries + 1;
      setRetryCount(nextRetries);
      if (nextRetries > 2) {
        issueFinalTicket(
          patient,
          {
            keywords: ["Tidak dikenali sistem"],
            matchedTokens: [],
            poli: "Poli Umum (verifikasi perawat)",
            priority: "R",
            confidence: 0,
            ruleReasons: ["Dialihkan ke perawat setelah 3 kali gagal dikenali"],
            detectedLanguages: ["Indonesia"],
          },
          utterance,
          "fallback",
          nextRetries
        );
      } else {
        setStep("listen");
        speak(
          "Maaf, saya belum paham. Mohon ceritakan sekali lagi dengan pelan.",
          accessibility.autoMic ? () => startVoiceListen() : undefined
        );
      }
    },
    [accessibility.autoMic, issueFinalTicket, speak, startVoiceListen]
  );

  const startConfirmVoice = useCallback(
    (patient: PatientCard, currentRes: TriageAnalysis, utterance: string) => {
      stopRecRef.current?.();
      stopRecRef.current = webSpeechAdapter.start({
        lang: "id-ID",
        interimResults: false,
        onResult: (r) => {
          if (!r.isFinal) return;
          const yn = parseYesNoVoice(r.transcript, lexicon);
          if (yn === "yes") {
            issueFinalTicket(patient, currentRes, utterance, "ok", retryCount);
          } else if (yn === "no") {
            setAnalysis(null);
            handleFail(patient, utterance, retryCount);
          }
        },
      });
    },
    [handleFail, issueFinalTicket, lexicon, retryCount]
  );

  const handleUtterance = useCallback(
    (utterance: string, asrConfidence = 1) => {
      const patient = activePatientRef.current ?? activePatient;
      if (!patient) return;
      const trimmed = utterance.trim();
      if (!trimmed) {
        notify("Silakan ucapkan atau ketik keluhan terlebih dahulu.");
        return;
      }
      setTranscript(trimmed);
      const res = analyzeComplaint(trimmed, {
        regionalLexicon: lexicon,
        patientAge: patient.age,
        asrConfidence,
      });

      if (!res) {
        handleFail(patient, trimmed, retryCount);
        return;
      }

      setAnalysis(res);
      if (res.isRedFlag) {
        issueFinalTicket(patient, res, trimmed, "red_flag", retryCount);
        return;
      }

      setStep("confirm");
      const lowConfNote =
        res.confidence < 0.75 ? " Saya kurang yakin." : "";
      speak(
        `Saya dengar: ${res.keywords.join(", ")}.${lowConfNote} Apakah benar?`,
        () => startConfirmVoice(patient, res, trimmed)
      );
    },
    [
      activePatient,
      handleFail,
      issueFinalTicket,
      lexicon,
      notify,
      retryCount,
      speak,
      startConfirmVoice,
    ]
  );
  handleUtteranceRef.current = handleUtterance;

  const beginSessionForPatient = useCallback(
    (patient: PatientCard, viaScanner: boolean) => {
      stopRecRef.current?.();
      activePatientRef.current = patient;
      setActivePatient(patient);
      setCardScanned(viaScanner);
      setCameraOpen(false);
      setScanFailures(0);
      setRetryCount(0);
      setTranscript("");
      setDemoInput("");
      setAnalysis(null);
      setIssuedTicket(null);
      clearNurseMessage();
      startTimeRef.current = performance.now();
      setStep("listen");
      speak(
        `${viaScanner ? "Kartu terbaca. " : ""}Selamat datang. Tekan tombol mikrofon, lalu ceritakan keluhan Anda.`,
        accessibility.autoMic ? () => startVoiceListen() : undefined
      );
    },
    [accessibility.autoMic, clearNurseMessage, speak, startVoiceListen]
  );

  const handleScannedCode = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      const found = DEMO_PATIENTS.find((p) => p.cardCode === code);
      if (!found) {
        const nextFail = scanFailures + 1;
        setScanFailures(nextFail);
        if (nextFail >= 2) {
          setCameraOpen(false);
          setScanFailures(0);
          speak("Kartu belum dikenali. Silakan tekan tombol Panggil Petugas.");
          notify("Kartu tidak dikenal (2x). Silakan panggil petugas.");
        } else {
          notify(`Kode "${code}" tidak dikenal. Coba pindai lagi.`);
        }
        return;
      }
      beginSessionForPatient(found, true);
    },
    [beginSessionForPatient, notify, scanFailures, speak]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!consentAccepted || showConsent || step !== "idle") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const now = Date.now();
      if (now - kbTimeRef.current > 100) kbBufferRef.current = "";
      kbTimeRef.current = now;
      if (e.key === "Enter") {
        if (kbBufferRef.current.length > 3) {
          handleScannedCode(kbBufferRef.current);
        }
        kbBufferRef.current = "";
      } else if (e.key.length === 1) {
        kbBufferRef.current += e.key;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [consentAccepted, handleScannedCode, showConsent, step]);

  useEffect(() => () => stopRecRef.current?.(), []);

  const handleCallStaff = () => {
    stopRecRef.current?.();
    const pt = activePatient ?? DEMO_PATIENTS[0];
    if (!startTimeRef.current) startTimeRef.current = performance.now();
    issueFinalTicket(
      pt,
      {
        keywords: ["Meminta bantuan petugas"],
        matchedTokens: [],
        poli: "Poli Umum (verifikasi perawat)",
        priority: "P",
        confidence: 0,
        ruleReasons: ["Pasien menekan tombol Panggil Petugas"],
        detectedLanguages: ["Indonesia"],
      },
      "(Pasien meminta bantuan petugas secara langsung)",
      "help",
      retryCount
    );
  };

  const resetKiosk = () => {
    stopRecRef.current?.();
    activePatientRef.current = null;
    setActivePatient(null);
    setStep("idle");
    setTranscript("");
    setDemoInput("");
    setAnalysis(null);
    setIssuedTicket(null);
    setRetryCount(0);
    setIsListening(false);
    clearNurseMessage();
  };

  if (!hydrated) {
    return (
      <div className="max-w-xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-400">
          Memuat SUARA-DAFTAR...
        </div>
      </div>
    );
  }

  // --- CONSENT SCREEN ---
  if (!consentAccepted || showConsent) {
    return (
      <div className="max-w-xl mx-auto">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              UU No. 27 Tahun 2022 · Pelindungan Data Pribadi
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Persetujuan Pemrosesan Suara
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sebelum memulai pendaftaran, mohon konfirmasi dua hal berikut.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                idx: 0 as const,
                title: "Suara keluhan diubah menjadi teks",
                desc: "Aplikasi ini tidak menyimpan rekaman audio. Pada Chrome, pengenalan suara diproses melalui layanan peramban.",
              },
              {
                idx: 1 as const,
                title: "Alat bantu pendaftaran, bukan diagnosis",
                desc: "Sistem hanya menyarankan poli dan memberi peringatan dini. Perawat yang mengambil keputusan akhir.",
              },
            ].map((item) => (
              <button
                key={item.idx}
                type="button"
                onClick={() => setConsentItem(item.idx, !consentGiven[item.idx])}
                className={cn(
                  "w-full text-left p-4 rounded-xl border flex items-start gap-3.5 transition-colors cursor-pointer",
                  consentGiven[item.idx]
                    ? "border-[#0f2d5e] bg-slate-50"
                    : "border-slate-200 hover:border-slate-300"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors",
                    consentGiven[item.idx]
                      ? "bg-[#0f2d5e] border-[#0f2d5e] text-white"
                      : "border-slate-400 bg-white"
                  )}
                >
                  {consentGiven[item.idx] && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Profil Aksesibilitas
            </label>
            <div className="flex flex-wrap gap-2">
              {ACCESSIBILITY_PROFILES.map((prof) => (
                <button
                  key={prof}
                  type="button"
                  onClick={() => setProfile(prof)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer",
                    accessibility.profile === prof
                      ? "bg-[#0f2d5e] text-white border-[#0f2d5e]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                  )}
                >
                  {prof}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={!canAcceptConsent}
            onClick={() => {
              acceptConsent();
              setShowConsent(false);
            }}
            className="w-full py-3.5 px-5 rounded-xl font-semibold text-sm bg-[#0f2d5e] text-white hover:bg-[#173d7a] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Setuju &amp; Lanjutkan
          </button>
        </div>
      </div>
    );
  }

  const currentStepIdx = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium sm:max-w-sm"
        >
          {toast}
        </div>
      )}

      {activeNurseMessage && (
        <div
          role="alert"
          className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between gap-4"
        >
          <div>
            <p className="text-xs font-semibold text-blue-800">
              Pesan Petugas ({activeNurseMessage.ticketCode}) · {activeNurseMessage.at}
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">
              {activeNurseMessage.text}
            </p>
          </div>
          <button
            type="button"
            onClick={clearNurseMessage}
            className="text-xs font-medium text-blue-800 hover:underline cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Minimal Step Progress + Profile selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {STEPS.map((s, idx) => (
            <li key={s.key} className="flex items-center gap-2">
              <span
                className={cn(
                  "font-medium",
                  idx === currentStepIdx
                    ? "text-[#0f2d5e] font-semibold"
                    : idx < currentStepIdx
                      ? "text-emerald-700"
                      : "text-slate-400"
                )}
              >
                {s.label}
              </span>
              {idx < STEPS.length - 1 && (
                <span className="text-slate-300">/</span>
              )}
            </li>
          ))}
        </ol>

        <div className="flex items-center justify-between sm:justify-end gap-2 text-xs">
          <select
            aria-label="Profil aksesibilitas"
            value={accessibility.profile}
            onChange={(e) =>
              setProfile(e.target.value as (typeof ACCESSIBILITY_PROFILES)[number])
            }
            className="flex-1 sm:flex-none rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            {ACCESSIBILITY_PROFILES.map((prof) => (
              <option key={prof} value={prof}>
                Profil: {prof}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowConsent(true)}
            className="text-slate-500 hover:text-slate-900 underline cursor-pointer"
          >
            Privasi
          </button>
        </div>
      </div>

      {/* Main Kiosk Surface */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-8 space-y-6">
        {/* STEP 1: CARD SCAN */}
        {step === "idle" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Pindai Kartu Berobat
              </h1>
              <p className="text-sm text-slate-600">
                Arahkan QR kartu ke kamera atau tempelkan ke pemindai barcode USB. Anda tidak perlu menyebutkan NIK.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setCameraOpen((v) => !v)}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0f2d5e] text-white font-semibold text-sm hover:bg-[#173d7a] transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                {cameraOpen ? "Tutup Kamera" : "Buka Pemindai QR"}
              </button>
              <button
                type="button"
                onClick={() => setShowQrDemo((v) => !v)}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-300 text-slate-700 font-medium text-sm hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                {showQrDemo ? "Sembunyikan QR Contoh" : "Lihat QR Contoh"}
              </button>
            </div>

            {cameraOpen && (
              <QrCameraScanner
                onDetected={handleScannedCode}
                onClose={() => setCameraOpen(false)}
              />
            )}

            {showQrDemo && <DemoQrCardsGrid />}

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Atau Mulai Langsung dengan Kartu Simulasi (1 Klik)
              </p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {DEMO_PATIENTS.map((p) => (
                  <button
                    key={p.cardCode}
                    type="button"
                    onClick={() => beginSessionForPatient(p, false)}
                    className="w-full text-left px-4 py-3.5 bg-white hover:bg-slate-50 flex items-center justify-between gap-4 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {p.displayName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Inisial {p.initials} · {p.age} tahun · {p.cardCode}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#0f2d5e]">
                      Pilih →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* STEP 2: LISTEN */}
        {step === "listen" && activePatient && (
          <>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="text-sm text-slate-600">
                Pasien{" "}
                <strong className="text-slate-900">
                  {activePatient.initials}
                </strong>{" "}
                ({activePatient.age} th)
              </div>
              <button
                type="button"
                onClick={resetKiosk}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Ganti kartu
              </button>
            </div>

            <div className="text-center py-4 space-y-6">
              <h1
                aria-live="polite"
                className="text-xl sm:text-2xl font-bold text-slate-900 max-w-md mx-auto leading-snug"
              >
                {promptMessage}
              </h1>

              <div className="relative inline-flex items-center justify-center">
                {isListening && (
                  <span className="absolute inset-0 rounded-full bg-red-500/25 animate-mic-ring" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isListening) {
                      stopRecRef.current?.();
                      setIsListening(false);
                    } else {
                      startVoiceListen();
                    }
                  }}
                  className={cn(
                    "relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full flex flex-col items-center justify-center gap-2 font-semibold text-white transition-colors cursor-pointer shadow-md",
                    isListening
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-[#0f2d5e] hover:bg-[#173d7a]"
                  )}
                >
                  {isListening ? (
                    <MicOff className="w-10 h-10" />
                  ) : (
                    <Mic className="w-10 h-10" />
                  )}
                  <span className="text-sm">
                    {isListening ? "Mendengarkan..." : "Tekan & Bicara"}
                  </span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-4 text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => speak(promptMessage)}
                  className="inline-flex items-center gap-1.5 hover:text-[#0f2d5e] font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Ulangi suara
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => {
                    toggleSpeechRate();
                    notify("Kecepatan suara diperbarui.");
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[#0f2d5e] font-medium cursor-pointer"
                >
                  {accessibility.muteTts ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  {accessibility.speechRate < 0.7
                    ? "Suara lebih cepat"
                    : "Suara lebih lambat"}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-500">Transkrip</p>
              <p
                aria-live="polite"
                className="mt-1 text-base text-slate-900 min-h-7"
              >
                {transcript || (
                  <span className="text-slate-400">
                    Ucapan Anda akan muncul di sini...
                  </span>
                )}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowTextDemo((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer py-1"
              >
                <span>Mode Demo Tanpa Mikrofon (Ketik / Contoh Kalimat)</span>
                <ChevronDown
                  className={cn(
                    "w-4 h-4 transition-transform",
                    showTextDemo && "rotate-180"
                  )}
                />
              </button>
              {showTextDemo && (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={demoInput}
                      onChange={(e) => setDemoInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleUtterance(demoInput, 1);
                      }}
                      placeholder="Ketik keluhan pasien..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0f2d5e]"
                    />
                    <button
                      type="button"
                      onClick={() => handleUtterance(demoInput, 1)}
                      className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0f2d5e] text-white font-semibold text-sm hover:bg-[#173d7a] cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Kirim
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EXAMPLE_UTTERANCES.map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => handleUtterance(ex, 1)}
                        className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#0f2d5e] hover:bg-white text-slate-700 transition-colors cursor-pointer"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* STEP 3: CONFIRM */}
        {step === "confirm" && activePatient && analysis && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Konfirmasi Keluhan
              </p>
              <h1 className="text-2xl font-bold text-slate-900">
                Apakah keluhan ini sudah benar?
              </h1>
              <p className="text-sm text-slate-600 italic">
                &ldquo;{transcript}&rdquo;
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
              <p className="text-xs font-medium text-slate-500">
                Gejala yang dipahami sistem:
              </p>
              <div className="flex flex-wrap gap-2">
                {analysis.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-3 py-1 rounded-lg text-sm font-semibold bg-white border border-slate-300 text-slate-900"
                  >
                    {kw}
                  </span>
                ))}
              </div>
              {analysis.confidence < 0.75 && (
                <p className="text-xs text-amber-700 font-medium pt-1">
                  Keyakinan pencocokan rendah ({Math.round(analysis.confidence * 100)}%). Mohon periksa kembali.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  issueFinalTicket(
                    activePatient,
                    analysis,
                    transcript,
                    "ok",
                    retryCount
                  )
                }
                className="py-4 rounded-xl bg-[#0f2d5e] text-white font-bold text-base hover:bg-[#173d7a] transition-colors cursor-pointer"
              >
                Ya, Benar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnalysis(null);
                  handleFail(activePatient, transcript, retryCount);
                }}
                className="py-4 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold text-base hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Tidak, Ulangi
              </button>
            </div>
            <p className="text-center text-xs text-slate-500">
              Anda juga dapat menjawab lisan: &ldquo;Ya / Iye&rdquo; atau &ldquo;Tidak / De&apos;&rdquo;.
            </p>
          </div>
        )}

        {/* STEP 4: TICKET ISSUED */}
        {step === "done" && issuedTicket && (
          <div className="space-y-6">
            <div
              className={cn(
                "rounded-xl p-6 text-white",
                issuedTicket.priority === "S" ? "bg-red-700" : "bg-[#0f2d5e]"
              )}
            >
              <div className="flex items-center justify-between text-xs font-medium text-white/80">
                <span>Tiket Antrean</span>
                <span>{PRIORITY_META[issuedTicket.priority].label}</span>
              </div>
              <p className="text-4xl sm:text-5xl font-bold tracking-tight tabular-nums mt-3">
                {issuedTicket.patientInitials} {issuedTicket.code}
              </p>
              <p className="text-lg font-semibold mt-1 text-white/95">
                {issuedTicket.poli}
              </p>
            </div>

            <div className="flex items-start gap-3 text-sm text-slate-700">
              {issuedTicket.priority === "S" ? (
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">
                  {issuedTicket.priority === "S"
                    ? "Tanda bahaya terdeteksi. Mohon tetap duduk, petugas segera mendatangi Anda."
                    : "Tiket telah masuk ke Dasbor Perawat untuk verifikasi."}
                </p>
                <p className="text-xs text-slate-500">
                  Keluhan tercatat: &ldquo;{issuedTicket.transcript}&rdquo; · {issuedTicket.durationSec} detik
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetKiosk}
              className="w-full py-3.5 rounded-xl bg-[#0f2d5e] text-white font-semibold text-sm hover:bg-[#173d7a] transition-colors cursor-pointer"
            >
              Pendaftaran Pasien Baru
            </button>
          </div>
        )}

        {/* Dignified, always-accessible Staff Call footer inside Kiosk */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Kesulitan mendaftar atau butuh bantuan langsung?
          </span>
          <button
            type="button"
            onClick={handleCallStaff}
            className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 font-semibold text-xs transition-colors cursor-pointer shrink-0"
          >
            <PhoneCall className="w-3.5 h-3.5" /> Panggil Petugas
          </button>
        </div>
      </div>
    </div>
  );
}
