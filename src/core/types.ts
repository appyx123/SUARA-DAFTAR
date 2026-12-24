export type Priority = "R" | "P" | "S"; // Reguler, Perlu perhatian, SEGERA
export type PoliCode = "U" | "G" | "E"; // Umum/Lansia, Gigi, IGD
export type Language = "Indonesia" | "Bugis" | "Makassar";

export type AccessibilityProfile =
  | "Lansia"
  | "Netra / low vision"
  | "Tuli / sulit mendengar"
  | "Disabilitas motorik"
  | "Umum";

export interface PatientCard {
  cardCode: string;
  displayName: string;
  initials: string;
  age: number;
  defaultProfile: AccessibilityProfile;
}

export interface SymptomConcept {
  id: string;
  label: string;
  poliCode: PoliCode;
  basePriority: Priority;
  indonesianKeywords: string[];
}

export interface RegionalLexiconEntry {
  id: string;
  conceptId: string;
  language: Language;
  term: string;
  verified: boolean;
  source: string;
}

export interface YesNoVocabulary {
  yes: string[];
  no: string[];
}

export interface MatchedToken {
  conceptId: string;
  conceptLabel: string;
  matchedTerm: string;
  language: Language;
  score: number;
  isRedFlag: boolean;
}

export interface TriageAnalysis {
  keywords: string[];
  matchedTokens: MatchedToken[];
  poli: string;
  poliCode: PoliCode;
  priority: Priority;
  confidence: number;
  ruleReasons: string[];
  detectedLanguages: Language[];
  isRedFlag: boolean;
}

export type TicketStatus =
  | "Menunggu verifikasi"
  | "Diverifikasi perawat"
  | "Poli diubah perawat"
  | "Prioritas dinaikkan"
  | "Dipanggil";

export type RegistrationMode = "ok" | "red_flag" | "fallback" | "help";

export interface TriageTicket {
  id: string;
  code: string;
  patientInitials: string;
  patientName: string;
  cardCode: string;
  cardVerified: boolean;
  patientAge: number;
  profile: AccessibilityProfile;
  transcript: string;
  keywords: string[];
  matchedTokens: MatchedToken[];
  suggestedPoli: string;
  poli: string;
  suggestedPriority: Priority;
  priority: Priority;
  confidence: number;
  ruleReasons: string[];
  detectedLanguages: Language[];
  durationSec: number;
  retryCount: number;
  mode: RegistrationMode;
  status: TicketStatus;
  nurseOverride: boolean;
  createdAt: string;
  timeLabel: string;
}

export interface NurseStandardMessage {
  id: string;
  label: string;
  text: string;
}

export interface TestScenario {
  id: number;
  utterance: string;
  expectedPoliCode: PoliCode | "";
  expectedPriority: Priority | "";
  patientAge?: number;
  note?: string;
}

export interface ScenarioRunResult {
  scenario: TestScenario;
  expectedCode: string;
  actualCode: string;
  passed: boolean;
  isRedFlagExpected: boolean;
  isRedFlagActual: boolean;
  analysis: TriageAnalysis | null;
}
