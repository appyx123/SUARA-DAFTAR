import type {
  AccessibilityProfile,
  NurseStandardMessage,
  PatientCard,
  Priority,
  RegionalLexiconEntry,
  SymptomConcept,
  YesNoVocabulary,
} from "./types";

export const ACCESSIBILITY_PROFILES: AccessibilityProfile[] = [
  "Lansia",
  "Netra / low vision",
  "Tuli / sulit mendengar",
  "Disabilitas motorik",
  "Umum",
];

export const POLI_OPTIONS: string[] = [
  "Poli Umum",
  "Poli Lansia",
  "Poli Gigi",
  "IGD / Ruang Triase Darurat",
  "Poli Umum (verifikasi perawat)",
];

export const PRIORITY_META: Record<
  Priority,
  { label: string; shortLabel: string; badgeClass: string; borderClass: string }
> = {
  S: {
    label: "SEGERA",
    shortLabel: "PRIORITAS SEGERA",
    badgeClass: "bg-red-100 text-red-800 border-red-300",
    borderClass: "border-l-red-600",
  },
  P: {
    label: "Perlu perhatian",
    shortLabel: "PERLU PERHATIAN",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
    borderClass: "border-l-amber-500",
  },
  R: {
    label: "Reguler",
    shortLabel: "REGULER",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
    borderClass: "border-l-emerald-600",
  },
};

export const DEMO_PATIENTS: PatientCard[] = [
  {
    cardCode: "KIS-DEMO-0001",
    displayName: "Hj. Sitti (fiktif)",
    initials: "S.A.",
    age: 68,
    defaultProfile: "Lansia",
  },
  {
    cardCode: "KIS-DEMO-0002",
    displayName: "La Pute (fiktif)",
    initials: "L.P.",
    age: 72,
    defaultProfile: "Lansia",
  },
  {
    cardCode: "KIS-DEMO-0003",
    displayName: "Rizal (fiktif)",
    initials: "A.R.",
    age: 45,
    defaultProfile: "Umum",
  },
  {
    cardCode: "KIS-DEMO-0004",
    displayName: "Dg. Naba (fiktif)",
    initials: "D.N.",
    age: 64,
    defaultProfile: "Netra / low vision",
  },
];

export const SYMPTOM_CONCEPTS: SymptomConcept[] = [
  {
    id: "kepala",
    label: "Sakit kepala",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: [
      "sakit kepala",
      "kepala sakit",
      "pusing",
      "nyeri kepala",
      "kepala berat",
      "tengkuk berat",
    ],
  },
  {
    id: "demam",
    label: "Demam",
    poliCode: "U",
    basePriority: "P",
    indonesianKeywords: ["demam", "panas", "menggigil", "badan panas"],
  },
  {
    id: "batuk",
    label: "Batuk",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: ["batuk", "dahak", "berdahak"],
  },
  {
    id: "perut",
    label: "Nyeri perut",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: [
      "sakit perut",
      "perut sakit",
      "perut melilit",
      "nyeri perut",
      "mules",
    ],
  },
  {
    id: "diare",
    label: "Diare",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: [
      "diare",
      "mencret",
      "buang air terus",
      "buang air besar terus",
    ],
  },
  {
    id: "mual",
    label: "Mual/muntah",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: ["mual", "muntah", "mau muntah"],
  },
  {
    id: "gigi",
    label: "Keluhan gigi",
    poliCode: "G",
    basePriority: "R",
    indonesianKeywords: ["gigi", "gusi", "berdenyut"],
  },
  {
    id: "sendi",
    label: "Nyeri sendi/pinggang",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: [
      "nyeri sendi",
      "sendi sakit",
      "lutut sakit",
      "sakit lutut",
      "sakit pinggang",
      "pinggang sakit",
    ],
  },
  {
    id: "tensi",
    label: "Tekanan darah/gula",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: [
      "cek tensi",
      "darah tinggi",
      "hipertensi",
      "kencing manis",
      "gula darah",
      "diabetes",
      "sering haus",
    ],
  },
  {
    id: "kulit",
    label: "Keluhan kulit",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: ["gatal", "ruam", "bisul", "kulit merah"],
  },
  {
    id: "mata",
    label: "Keluhan mata",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: [
      "mata kabur",
      "mata merah",
      "mata perih",
      "penglihatan kabur",
    ],
  },
  {
    id: "sesak",
    label: "Sesak napas",
    poliCode: "U",
    basePriority: "P",
    indonesianKeywords: ["sesak", "sesak napas"],
  },
  {
    id: "r-dada",
    label: "TANDA BAHAYA: nyeri dada",
    poliCode: "E",
    basePriority: "S",
    indonesianKeywords: [
      "nyeri dada",
      "sakit dada",
      "dada sakit",
      "dada sesak",
      "dada berat",
      "ditindih",
      "menjalar ke lengan",
    ],
  },
  {
    id: "r-napas",
    label: "TANDA BAHAYA: sesak berat",
    poliCode: "E",
    basePriority: "S",
    indonesianKeywords: [
      "sesak berat",
      "sesak sekali",
      "tidak bisa bernapas",
      "sulit bernapas",
      "susah bernapas",
    ],
  },
  {
    id: "r-sadar",
    label: "TANDA BAHAYA: penurunan kesadaran",
    poliCode: "E",
    basePriority: "S",
    indonesianKeywords: [
      "pingsan",
      "tidak sadar",
      "kesadaran menurun",
      "tidak sadarkan diri",
    ],
  },
  {
    id: "r-darah",
    label: "TANDA BAHAYA: perdarahan",
    poliCode: "E",
    basePriority: "S",
    indonesianKeywords: [
      "perdarahan",
      "darah banyak",
      "muntah darah",
      "batuk darah",
      "berdarah",
    ],
  },
  {
    id: "r-kejang",
    label: "TANDA BAHAYA: kejang",
    poliCode: "E",
    basePriority: "S",
    indonesianKeywords: ["kejang"],
  },
  {
    id: "r-stroke",
    label: "TANDA BAHAYA: tanda stroke",
    poliCode: "E",
    basePriority: "S",
    indonesianKeywords: [
      "bicara pelo",
      "mulut mencong",
      "lumpuh",
      "lemah sebelah",
      "separuh badan lemah",
    ],
  },
  {
    id: "umum",
    label: "Badan lemas / merasa sakit",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: [
      "tidak enak badan",
      "badan sakit",
      "merasa sakit",
      "badan lemas",
    ],
  },
  {
    id: "telinga",
    label: "Sakit telinga",
    poliCode: "U",
    basePriority: "R",
    indonesianKeywords: ["sakit telinga", "telinga sakit", "telinga berdenging"],
  },
];

const BUGIS_SEED_MAP: Record<string, string[]> = {
  kepala: ["peddi ulu", "pedi ulu", "peti ulu", "mattulili", "matulili"],
  demam: ["mapella", "mapela", "macekke", "maceke"],
  batuk: ["more", "mebbong", "mebong"],
  perut: ["peddi babua", "pedi babua"],
  mual: ["talluwa", "taluwa"],
  diare: ["massu massu"],
  gigi: ["peddi isi", "pedi isi", "peti isi"],
  sendi: ["peddi bokong", "pedi bokong", "peddi aje", "pedi aje"],
  umum: ["malasa", "malasaka", "malemma", "malema"],
  kulit: ["makkatala", "makatala"],
  mata: ["peddi mata", "pedi mata"],
  telinga: ["peddi talinga", "pedi talinga"],
  "r-dada": ["peddi aro", "pedi aro"],
  "r-napas": ["sesse nappase", "sesek napase", "sesse napas"],
};

/**
 * Entri dasar bahasa Makassar (daftar awal, BELUM diverifikasi penutur asli).
 * Kata dasar: demam = bambang/bangbang, perut = battang, sakit = pakrisik,
 * kepala = ulu. Frasa "pakrisik ulu" dan "pakrisik battang" disusun dari kata
 * dasar tersebut (pola contoh kamus: "Pakrisiki battanna" = dia sakit perut).
 */
const MAKASSAR_SEED_MAP: Record<string, string[]> = {
  kepala: ["pakrisik ulu"],
  demam: ["bambang", "bangbang"],
  perut: ["pakrisik battang"],
};

const MAKASSAR_SOURCE =
  "kamus Makassar-Indonesia (blog idholontara; Wiktionary untuk 'ulu'), belum diverifikasi penutur asli";

export const INITIAL_REGIONAL_LEXICON: RegionalLexiconEntry[] = [
  ...Object.entries(BUGIS_SEED_MAP).flatMap(([conceptId, terms]) =>
    terms.map((term, idx) => ({
      id: `seed-bugis-${conceptId}-${idx}`,
      conceptId,
      language: "Bugis" as const,
      term,
      verified: false,
      source: "daftar awal dari pengguna, belum diverifikasi penutur asli",
    }))
  ),
  ...Object.entries(MAKASSAR_SEED_MAP).flatMap(([conceptId, terms]) =>
    terms.map((term, idx) => ({
      id: `seed-makassar-${conceptId}-${idx}`,
      conceptId,
      language: "Makassar" as const,
      term,
      verified: false,
      source: MAKASSAR_SOURCE,
    }))
  ),
];

export const YES_NO_VOCAB: YesNoVocabulary = {
  yes: ["ya", "iya", "benar", "betul", "iye", "iyo"],
  no: ["tidak", "bukan", "salah", "enggak", "nggak", "de", "dek", "tania"],
};

export const NURSE_STANDARD_MESSAGES: NurseStandardMessage[] = [
  {
    id: "masuk",
    label: "Silakan masuk",
    text: "Giliran Anda. Silakan menuju ruang periksa.",
  },
  {
    id: "tunggu",
    label: "Tunggu sebentar",
    text: "Mohon tunggu sebentar. Petugas sedang menyiapkan.",
  },
  {
    id: "pindah",
    label: "Pindah poli",
    text: "Anda akan diperiksa di poli lain. Petugas akan mengantar.",
  },
  {
    id: "duduk",
    label: "Tetap di tempat",
    text: "Mohon tetap duduk. Petugas segera datang.",
  },
  {
    id: "ulangi",
    label: "Ulangi keluhan",
    text: "Mohon ceritakan keluhan sekali lagi dengan pelan.",
  },
  {
    id: "kartu",
    label: "Siapkan kartu",
    text: "Mohon siapkan kartu berobat Anda.",
  },
];

export const EXAMPLE_UTTERANCES: string[] = [
  "Kepalaka pusing dari kemarin dan tengkuk berat",
  "Badanku panas menggigil, batuk berdahak sudah dua minggu",
  "Perut melilit dan mencret terus sejak subuh",
  "Gigi belakang bengkak dan berdenyut",
  "Dada terasa ditindih dan menjalar ke lengan",
  "Mulutnya mencong dan tangan kiri lemah sebelah",
  "Anu rasanya tidak enak sekali",
  "Malasa ka' nak, peddi ulu ku' sejak kemarin baru malemma sekali badanku",
  "Sudah tiga hari mapella badanku baru more terus ka' kalau malam",
  "Dari subuh tadi peddi babua ku' baru talluwa ka' dua kali",
  "Tolong nak, peddi aro sebelah kiri baru sesse' nappase' ku'",
];
