"use client";

import { create } from "zustand";
import { INITIAL_REGIONAL_LEXICON } from "@/core/lexicon-data";
import type {
  AccessibilityProfile,
  Language,
  Priority,
  RegionalLexiconEntry,
  TicketStatus,
  TriageTicket,
} from "@/core/types";

const STORAGE_KEY = "suara_daftar_v2_state";
const CHANNEL_NAME = "suara_daftar_v2_sync";

export interface AccessibilitySettings {
  profile: AccessibilityProfile;
  largeText: boolean;
  speechRate: number;
  muteTts: boolean;
  autoMic: boolean;
}

export interface PersistedPayload {
  consentGiven: [boolean, boolean];
  consentAccepted: boolean;
  accessibility: AccessibilitySettings;
  tickets: TriageTicket[];
  counters: Record<Priority, number>;
  lexicon: RegionalLexiconEntry[];
  activeNurseMessage: { ticketCode: string; text: string; at: string } | null;
  lastCalledTicketId: string | null;
}

export interface AppState extends PersistedPayload {
  hydrated: boolean;
  hydrate: () => void;
  setConsentItem: (index: 0 | 1, val: boolean) => void;
  acceptConsent: () => void;
  setProfile: (profile: AccessibilityProfile) => void;
  toggleLargeText: () => void;
  toggleSpeechRate: () => void;
  addTicket: (
    ticketData: Omit<TriageTicket, "id" | "code" | "createdAt" | "timeLabel">
  ) => TriageTicket;
  verifyTicket: (id: string) => void;
  changeTicketPoli: (id: string, poli: string) => void;
  escalateTicket: (id: string) => void;
  callTicket: (id: string) => TriageTicket | null;
  sendNurseMessage: (ticketCode: string, text: string) => void;
  clearNurseMessage: () => void;
  clearTickets: () => void;
  addLexiconEntry: (entry: {
    conceptId: string;
    language: Language;
    term: string;
    verified: boolean;
    source: string;
  }) => void;
  toggleLexiconVerified: (id: string) => void;
  removeLexiconEntry: (id: string) => void;
  importLexiconEntries: (entries: RegionalLexiconEntry[]) => void;
  seedDemoTickets: () => void;
}

export function profileToSettings(
  profile: AccessibilityProfile
): AccessibilitySettings {
  return {
    profile,
    largeText: profile !== "Umum",
    speechRate:
      profile === "Umum"
        ? 0.88
        : profile === "Netra / low vision"
          ? 0.7
          : 0.75,
    muteTts: profile === "Tuli / sulit mendengar",
    autoMic:
      profile === "Netra / low vision" || profile === "Disabilitas motorik",
  };
}

const DEFAULT_PERSISTED: PersistedPayload = {
  consentGiven: [false, false],
  consentAccepted: false,
  accessibility: profileToSettings("Lansia"),
  tickets: [],
  counters: { R: 0, P: 0, S: 0 },
  lexicon: INITIAL_REGIONAL_LEXICON,
  activeNurseMessage: null,
  lastCalledTicketId: null,
};

let bc: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) {
    return null;
  }
  if (!bc) {
    bc = new BroadcastChannel(CHANNEL_NAME);
  }
  return bc;
}

function saveAndBroadcast(state: PersistedPayload) {
  if (typeof window === "undefined") return;
  const payload: PersistedPayload = {
    consentGiven: state.consentGiven,
    consentAccepted: state.consentAccepted,
    accessibility: state.accessibility,
    tickets: state.tickets,
    counters: state.counters,
    lexicon: state.lexicon,
    activeNurseMessage: state.activeNurseMessage,
    lastCalledTicketId: state.lastCalledTicketId,
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
  try {
    getChannel()?.postMessage({ type: "SYNC_STATE", payload });
  } catch {
    // ignore channel errors
  }
}

export function sortTicketsByPriority(tickets: TriageTicket[]): TriageTicket[] {
  const priOrder: Record<Priority, number> = { S: 0, P: 1, R: 2 };
  return [...tickets].sort((a, b) => {
    const aCalled = a.status === "Dipanggil" ? 1 : 0;
    const bCalled = b.status === "Dipanggil" ? 1 : 0;
    if (aCalled !== bCalled) return aCalled - bCalled;
    if (priOrder[a.priority] !== priOrder[b.priority]) {
      return priOrder[a.priority] - priOrder[b.priority];
    }
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export const useSuaraDaftarStore = create<AppState>((set, get) => ({
  ...DEFAULT_PERSISTED,
  hydrated: false,

  hydrate: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedPayload>;
        const cg = parsed.consentGiven ?? DEFAULT_PERSISTED.consentGiven;
        set({
          consentGiven: cg,
          consentAccepted:
            typeof parsed.consentAccepted === "boolean"
              ? parsed.consentAccepted
              : Boolean(cg[0] && cg[1]),
          accessibility: parsed.accessibility ?? DEFAULT_PERSISTED.accessibility,
          tickets: parsed.tickets ?? [],
          counters: parsed.counters ?? { R: 0, P: 0, S: 0 },
          lexicon:
            parsed.lexicon && parsed.lexicon.length > 0
              ? [
                  ...parsed.lexicon,
                  ...INITIAL_REGIONAL_LEXICON.filter(
                    (seed) => !parsed.lexicon!.some((x) => x.id === seed.id)
                  ),
                ]
              : INITIAL_REGIONAL_LEXICON,
          activeNurseMessage: parsed.activeNurseMessage ?? null,
          lastCalledTicketId: parsed.lastCalledTicketId ?? null,
          hydrated: true,
        });
      } else {
        set({ hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }

    const ch = getChannel();
    if (ch) {
      ch.onmessage = (event) => {
        if (event.data?.type === "SYNC_STATE" && event.data.payload) {
          set({ ...event.data.payload, hydrated: true });
        }
      };
    }
  },

  setConsentItem: (index, val) => {
    const next: [boolean, boolean] = [...get().consentGiven] as [
      boolean,
      boolean,
    ];
    next[index] = val;
    set({
      consentGiven: next,
      consentAccepted: next[0] && next[1] ? get().consentAccepted : false,
    });
    saveAndBroadcast(get());
  },

  acceptConsent: () => {
    const cg = get().consentGiven;
    if (cg[0] && cg[1]) {
      set({ consentAccepted: true });
      saveAndBroadcast(get());
    }
  },

  setProfile: (profile) => {
    set({ accessibility: profileToSettings(profile) });
    saveAndBroadcast(get());
  },

  toggleLargeText: () => {
    const acc = get().accessibility;
    set({ accessibility: { ...acc, largeText: !acc.largeText } });
    saveAndBroadcast(get());
  },

  toggleSpeechRate: () => {
    const acc = get().accessibility;
    const nextRate = acc.speechRate > 0.65 ? 0.6 : 0.85;
    set({ accessibility: { ...acc, speechRate: nextRate } });
    saveAndBroadcast(get());
  },

  addTicket: (ticketData) => {
    const counters = { ...get().counters };
    counters[ticketData.priority] = (counters[ticketData.priority] || 0) + 1;
    const code = `${ticketData.priority}-${String(counters[ticketData.priority]).padStart(2, "0")}`;
    const now = new Date();
    const ticket: TriageTicket = {
      ...ticketData,
      id: `tk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code,
      createdAt: now.toISOString(),
      timeLabel: now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    };
    const tickets = [...get().tickets, ticket];
    set({ tickets, counters });
    saveAndBroadcast(get());
    return ticket;
  },

  verifyTicket: (id) => {
    const tickets = get().tickets.map((t) =>
      t.id === id
        ? { ...t, status: "Diverifikasi perawat" as TicketStatus }
        : t
    );
    set({ tickets });
    saveAndBroadcast(get());
  },

  changeTicketPoli: (id, poli) => {
    const tickets = get().tickets.map((t) =>
      t.id === id
        ? {
            ...t,
            poli,
            nurseOverride: poli !== t.suggestedPoli,
            status: "Poli diubah perawat" as TicketStatus,
          }
        : t
    );
    set({ tickets });
    saveAndBroadcast(get());
  },

  escalateTicket: (id) => {
    const tickets = get().tickets.map((t) =>
      t.id === id
        ? {
            ...t,
            priority: "S" as Priority,
            poli: "IGD / Ruang Triase Darurat",
            nurseOverride:
              t.suggestedPriority !== "S" ||
              t.suggestedPoli !== "IGD / Ruang Triase Darurat",
            status: "Prioritas dinaikkan" as TicketStatus,
          }
        : t
    );
    set({ tickets });
    saveAndBroadcast(get());
  },

  callTicket: (id) => {
    let called: TriageTicket | null = null;
    const tickets = get().tickets.map((t) => {
      if (t.id === id) {
        called = { ...t, status: "Dipanggil" as TicketStatus };
        return called;
      }
      return t;
    });
    if (called) {
      const c = called as TriageTicket;
      set({
        tickets,
        lastCalledTicketId: c.id,
        activeNurseMessage: {
          ticketCode: c.code,
          text: `${c.patientInitials} ${c.code}, silakan menuju ${c.poli}.`,
          at: new Date().toLocaleTimeString("id-ID"),
        },
      });
      saveAndBroadcast(get());
    }
    return called;
  },

  sendNurseMessage: (ticketCode, text) => {
    set({
      activeNurseMessage: {
        ticketCode,
        text,
        at: new Date().toLocaleTimeString("id-ID"),
      },
    });
    saveAndBroadcast(get());
  },

  clearNurseMessage: () => {
    set({ activeNurseMessage: null });
    saveAndBroadcast(get());
  },

  clearTickets: () => {
    set({
      tickets: [],
      counters: { R: 0, P: 0, S: 0 },
      activeNurseMessage: null,
      lastCalledTicketId: null,
    });
    saveAndBroadcast(get());
  },

  addLexiconEntry: ({ conceptId, language, term, verified, source }) => {
    const entry: RegionalLexiconEntry = {
      id: `lex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      conceptId,
      language,
      term: term.trim(),
      verified,
      source: source.trim() || "-",
    };
    set({ lexicon: [entry, ...get().lexicon] });
    saveAndBroadcast(get());
  },

  toggleLexiconVerified: (id) => {
    const lexicon = get().lexicon.map((x) =>
      x.id === id ? { ...x, verified: !x.verified } : x
    );
    set({ lexicon });
    saveAndBroadcast(get());
  },

  removeLexiconEntry: (id) => {
    set({ lexicon: get().lexicon.filter((x) => x.id !== id) });
    saveAndBroadcast(get());
  },

  importLexiconEntries: (entries) => {
    set({ lexicon: entries });
    saveAndBroadcast(get());
  },

  seedDemoTickets: () => {
    const now = new Date();
    const mkTime = (minsAgo: number) => {
      const d = new Date(now.getTime() - minsAgo * 60000);
      return {
        iso: d.toISOString(),
        label: d.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
    };

    const t1 = mkTime(8);
    const t2 = mkTime(6);
    const t3 = mkTime(4);
    const t4 = mkTime(2);

    const demoTickets: TriageTicket[] = [
      {
        id: "demo-1",
        code: "S-01",
        patientInitials: "S.A.",
        patientName: "Hj. Sitti (fiktif)",
        cardCode: "KIS-DEMO-0001",
        cardVerified: true,
        patientAge: 68,
        profile: "Lansia",
        transcript: "Dada terasa ditindih dan menjalar ke lengan",
        keywords: ["TANDA BAHAYA: nyeri dada"],
        matchedTokens: [
          {
            conceptId: "r-dada",
            conceptLabel: "TANDA BAHAYA: nyeri dada",
            matchedTerm: "ditindih",
            language: "Indonesia",
            score: 1,
            isRedFlag: true,
          },
          {
            conceptId: "r-dada",
            conceptLabel: "TANDA BAHAYA: nyeri dada",
            matchedTerm: "menjalar ke lengan",
            language: "Indonesia",
            score: 1,
            isRedFlag: true,
          },
        ],
        suggestedPoli: "IGD / Ruang Triase Darurat",
        poli: "IGD / Ruang Triase Darurat",
        suggestedPriority: "S",
        priority: "S",
        confidence: 1,
        ruleReasons: [
          "Tanda bahaya terdeteksi (ditindih, menjalar ke lengan): prioritas SEGERA",
        ],
        detectedLanguages: ["Indonesia"],
        durationSec: 18,
        retryCount: 0,
        mode: "red_flag",
        status: "Menunggu verifikasi",
        nurseOverride: false,
        createdAt: t1.iso,
        timeLabel: t1.label,
      },
      {
        id: "demo-2",
        code: "P-01",
        patientInitials: "L.P.",
        patientName: "La Pute (fiktif)",
        cardCode: "KIS-DEMO-0002",
        cardVerified: true,
        patientAge: 72,
        profile: "Lansia",
        transcript:
          "Malasa ka' nak, peddi ulu ku' sejak kemarin baru malemma sekali badanku",
        keywords: ["Sakit kepala", "Badan lemas / merasa sakit"],
        matchedTokens: [
          {
            conceptId: "kepala",
            conceptLabel: "Sakit kepala",
            matchedTerm: "peddi ulu",
            language: "Bugis",
            score: 1,
            isRedFlag: false,
          },
          {
            conceptId: "umum",
            conceptLabel: "Badan lemas / merasa sakit",
            matchedTerm: "malasa",
            language: "Bugis",
            score: 1,
            isRedFlag: false,
          },
          {
            conceptId: "umum",
            conceptLabel: "Badan lemas / merasa sakit",
            matchedTerm: "malemma",
            language: "Bugis",
            score: 1,
            isRedFlag: false,
          },
        ],
        suggestedPoli: "Poli Lansia",
        poli: "Poli Lansia",
        suggestedPriority: "P",
        priority: "P",
        confidence: 1,
        ruleReasons: [
          "Lansia (>=60 th) dengan sakit kepala: skrining tensi",
        ],
        detectedLanguages: ["Bugis"],
        durationSec: 26,
        retryCount: 0,
        mode: "ok",
        status: "Menunggu verifikasi",
        nurseOverride: false,
        createdAt: t2.iso,
        timeLabel: t2.label,
      },
      {
        id: "demo-3",
        code: "P-02",
        patientInitials: "D.N.",
        patientName: "Dg. Naba (fiktif)",
        cardCode: "KIS-DEMO-0004",
        cardVerified: true,
        patientAge: 64,
        profile: "Netra / low vision",
        transcript: "Kepalaka pusing dari kemarin dan tengkuk berat",
        keywords: ["Sakit kepala"],
        matchedTokens: [
          {
            conceptId: "kepala",
            conceptLabel: "Sakit kepala",
            matchedTerm: "pusing",
            language: "Indonesia",
            score: 1,
            isRedFlag: false,
          },
        ],
        suggestedPoli: "Poli Lansia",
        poli: "Poli Lansia",
        suggestedPriority: "P",
        priority: "P",
        confidence: 1,
        ruleReasons: [
          "Lansia (>=60 th) dengan sakit kepala: skrining tensi",
        ],
        detectedLanguages: ["Indonesia"],
        durationSec: 22,
        retryCount: 0,
        mode: "ok",
        status: "Diverifikasi perawat",
        nurseOverride: false,
        createdAt: t3.iso,
        timeLabel: t3.label,
      },
      {
        id: "demo-4",
        code: "R-01",
        patientInitials: "A.R.",
        patientName: "Rizal (fiktif)",
        cardCode: "KIS-DEMO-0003",
        cardVerified: true,
        patientAge: 45,
        profile: "Umum",
        transcript: "Perut melilit dan mencret terus sejak subuh",
        keywords: ["Nyeri perut", "Diare"],
        matchedTokens: [
          {
            conceptId: "perut",
            conceptLabel: "Nyeri perut",
            matchedTerm: "perut melilit",
            language: "Indonesia",
            score: 1,
            isRedFlag: false,
          },
          {
            conceptId: "diare",
            conceptLabel: "Diare",
            matchedTerm: "mencret",
            language: "Indonesia",
            score: 1,
            isRedFlag: false,
          },
        ],
        suggestedPoli: "Poli Umum",
        poli: "Poli Umum",
        suggestedPriority: "R",
        priority: "R",
        confidence: 1,
        ruleReasons: [],
        detectedLanguages: ["Indonesia"],
        durationSec: 19,
        retryCount: 0,
        mode: "ok",
        status: "Menunggu verifikasi",
        nurseOverride: false,
        createdAt: t4.iso,
        timeLabel: t4.label,
      },
    ];

    set({
      tickets: demoTickets,
      counters: { S: 1, P: 2, R: 1 },
    });
    saveAndBroadcast(get());
  },
}));
