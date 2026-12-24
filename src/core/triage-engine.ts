import {
  INITIAL_REGIONAL_LEXICON,
  SYMPTOM_CONCEPTS,
  YES_NO_VOCAB,
} from "./lexicon-data";
import type {
  Language,
  MatchedToken,
  PoliCode,
  Priority,
  RegionalLexiconEntry,
  SymptomConcept,
  TriageAnalysis,
} from "./types";

const DIALECT_SUFFIXES = ["ka", "ki", "mi", "ji", "mo", "ko", "pa"] as const;
const LONG_COUGH_REGEX =
  /\b(2|dua|3|tiga|4|empat|lama|berminggu|sebulan|minggu|bulan)\b/i;

export function buildVocabSet(
  regionalLexicon: RegionalLexiconEntry[] = INITIAL_REGIONAL_LEXICON,
  concepts: SymptomConcept[] = SYMPTOM_CONCEPTS
): Set<string> {
  const vocab = new Set<string>();
  for (const c of concepts) {
    for (const kw of c.indonesianKeywords) {
      for (const token of kw.toLowerCase().split(/\s+/)) {
        if (token) vocab.add(token);
      }
    }
  }
  for (const entry of regionalLexicon) {
    for (const token of entry.term.toLowerCase().split(/\s+/)) {
      if (token) vocab.add(token);
    }
  }
  return vocab;
}

export function normalizeTokens(text: string, vocab: Set<string>): string[] {
  const cleaned = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

  return cleaned.map((word) => {
    if (vocab.has(word)) return word;
    for (const suffix of DIALECT_SUFFIXES) {
      if (word.endsWith(suffix)) {
        const stem = word.slice(0, -suffix.length);
        if (stem && vocab.has(stem)) return stem;
      }
    }
    return word;
  });
}

export function levenshtein(a: string, b: string): number {
  const m: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      m[i][j] = Math.min(
        m[i - 1][j] + 1,
        m[i][j - 1] + 1,
        m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return m[a.length][b.length];
}

export interface AnalyzeOptions {
  regionalLexicon?: RegionalLexiconEntry[];
  patientAge?: number | null;
  asrConfidence?: number;
}

export function analyzeComplaint(
  text: string,
  options: AnalyzeOptions = {}
): TriageAnalysis | null {
  const regionalLexicon = options.regionalLexicon ?? INITIAL_REGIONAL_LEXICON;
  const patientAge = options.patientAge ?? null;
  const asrConfidence = options.asrConfidence ?? 1;

  const vocab = buildVocabSet(regionalLexicon);
  const tokens = normalizeTokens(text, vocab);
  if (tokens.length === 0) return null;

  const joined = ` ${tokens.join(" ")} `;
  const hits: { concept: SymptomConcept; token: MatchedToken }[] = [];

  for (const concept of SYMPTOM_CONCEPTS) {
    const candidates: { term: string; language: Language }[] = [
      ...concept.indonesianKeywords.map((term) => ({
        term,
        language: "Indonesia" as const,
      })),
      ...regionalLexicon
        .filter((x) => x.conceptId === concept.id)
        .map((x) => ({ term: x.term, language: x.language })),
    ];

    let bestScore = 0;
    let bestTerm = "";
    let bestLang: Language = "Indonesia";

    for (const cand of candidates) {
      const kTokens = normalizeTokens(cand.term, vocab);
      const ks = kTokens.join(" ");
      if (!ks) continue;

      let score = 0;
      if (joined.includes(` ${ks} `)) {
        score = 1;
      } else if (ks.length >= 4) {
        for (let i = 0; i + kTokens.length <= tokens.length; i++) {
          const perToken = kTokens.map((kt, j) => {
            const tt = tokens[i + j];
            if (tt === kt) return 1;
            if (kt.length < 4) return 0;
            if (
              (tt.startsWith(kt) || kt.startsWith(tt)) &&
              Math.abs(tt.length - kt.length) <= 3 &&
              Math.min(tt.length, kt.length) >= 4
            ) {
              return 0.85;
            }
            if (kt.length >= 6) {
              const ratio =
                1 - levenshtein(tt, kt) / Math.max(tt.length, kt.length);
              return ratio >= 0.8 ? ratio : 0;
            }
            return 0;
          });
          if (perToken.every((s) => s > 0)) {
            const avg =
              perToken.reduce((acc, v) => acc + v, 0) / perToken.length;
            score = Math.max(score, avg);
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestTerm = cand.term;
        bestLang = cand.language;
      }
    }

    if (bestScore > 0) {
      hits.push({
        concept,
        token: {
          conceptId: concept.id,
          conceptLabel: concept.label,
          matchedTerm: bestTerm,
          language: bestLang,
          score: bestScore,
          isRedFlag: concept.basePriority === "S",
        },
      });
    }
  }

  if (hits.length === 0) return null;

  const redFlags = hits.filter((h) => h.concept.basePriority === "S");
  const topHit =
    redFlags[0] ??
    hits.find((h) => h.concept.basePriority === "P") ??
    hits[0];

  let priority: Priority =
    redFlags.length > 0
      ? "S"
      : hits.some((h) => h.concept.basePriority === "P")
        ? "P"
        : "R";

  const ruleReasons: string[] = [];

  if (redFlags.length > 0) {
    ruleReasons.push(
      `Tanda bahaya terdeteksi (${redFlags.map((r) => r.token.matchedTerm).join(", ")}): prioritas SEGERA`
    );
  }

  if (
    hits.some((h) => h.concept.id === "batuk") &&
    LONG_COUGH_REGEX.test(text)
  ) {
    priority = priority === "S" ? "S" : "P";
    ruleReasons.push("Batuk lama: jalur tunggu terpisah");
  }

  if (
    priority === "R" &&
    hits.some((h) => h.concept.id === "kepala") &&
    patientAge !== null &&
    patientAge >= 60
  ) {
    priority = "P";
    ruleReasons.push("Lansia (>=60 th) dengan sakit kepala: skrining tensi");
  }

  let poliCode: PoliCode = topHit.concept.poliCode;
  let poli: string;
  if (poliCode === "E") {
    poli = "IGD / Ruang Triase Darurat";
  } else if (poliCode === "G") {
    poli = "Poli Gigi";
  } else {
    poli =
      patientAge !== null && patientAge >= 60 ? "Poli Lansia" : "Poli Umum";
  }

  const confidence =
    (hits.reduce((sum, h) => sum + h.token.score, 0) / hits.length) *
    asrConfidence;

  const regionalLangs = new Set<Language>();
  for (const h of hits) {
    if (h.token.language !== "Indonesia") {
      regionalLangs.add(h.token.language);
    }
  }
  const detectedLanguages: Language[] =
    regionalLangs.size > 0 ? Array.from(regionalLangs) : ["Indonesia"];

  return {
    keywords: hits.map((h) => h.concept.label),
    matchedTokens: hits.map((h) => h.token),
    poli,
    poliCode,
    priority,
    confidence,
    ruleReasons,
    detectedLanguages,
    isRedFlag: priority === "S",
  };
}

export function parseYesNoVoice(
  text: string,
  regionalLexicon: RegionalLexiconEntry[] = INITIAL_REGIONAL_LEXICON
): "yes" | "no" | null {
  const vocab = buildVocabSet(regionalLexicon);
  const joined = ` ${normalizeTokens(text, vocab).join(" ")} `;
  const hasAny = (words: string[]) =>
    words.some((w) => joined.includes(` ${w} `));

  if (hasAny(YES_NO_VOCAB.no)) return "no";
  if (hasAny(YES_NO_VOCAB.yes)) return "yes";
  return null;
}

export function poliToCode(poli: string): PoliCode {
  if (/IGD/i.test(poli)) return "E";
  if (/Gigi/i.test(poli)) return "G";
  return "U";
}
