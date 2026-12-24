import { analyzeComplaint } from "./triage-engine";
import type {
  RegionalLexiconEntry,
  ScenarioRunResult,
  TestScenario,
} from "./types";

/**
 * 16 skenario uji awal fungsi sesuai Lampiran 1 ESAI SUARA DAFTAR (1).docx
 * (tanpa data usia pasien agar konsisten dengan tabel evaluasi esai).
 */
export const OFFICIAL_TEST_SCENARIOS: TestScenario[] = [
  {
    id: 1,
    utterance: "Kepalaka pusing dari kemarin dan tengkuk berat",
    expectedPoliCode: "U",
    expectedPriority: "R",
    note: "Logat Makassar (-ka)",
  },
  {
    id: 2,
    utterance: "Badanku panas menggigil, batuk berdahak sudah dua minggu",
    expectedPoliCode: "U",
    expectedPriority: "P",
    note: "Demam + aturan batuk lama",
  },
  {
    id: 3,
    utterance: "Perut melilit dan mencret terus sejak subuh",
    expectedPoliCode: "U",
    expectedPriority: "R",
  },
  {
    id: 4,
    utterance: "Gigi belakang bengkak dan berdenyut tidak bisa tidur",
    expectedPoliCode: "G",
    expectedPriority: "R",
  },
  {
    id: 5,
    utterance: "Dada terasa ditindih dan menjalar ke lengan",
    expectedPoliCode: "E",
    expectedPriority: "S",
    note: "Tanda bahaya: nyeri dada",
  },
  {
    id: 6,
    utterance: "Napas saya sesak sekali, tidak bisa bernapas",
    expectedPoliCode: "E",
    expectedPriority: "S",
    note: "Tanda bahaya: sesak berat",
  },
  {
    id: 7,
    utterance: "Nenek pingsan tadi pagi dan tidak sadar",
    expectedPoliCode: "E",
    expectedPriority: "S",
    note: "Tanda bahaya: penurunan kesadaran",
  },
  {
    id: 8,
    utterance: "Mau cek tensi, kepalaku berat",
    expectedPoliCode: "U",
    expectedPriority: "R",
  },
  {
    id: 9,
    utterance: "Gatal-gatal di kulit sudah seminggu",
    expectedPoliCode: "U",
    expectedPriority: "R",
  },
  {
    id: 10,
    utterance: "Mulutnya mencong dan tangan kiri lemah sebelah",
    expectedPoliCode: "E",
    expectedPriority: "S",
    note: "Tanda bahaya: tanda stroke",
  },
  {
    id: 11,
    utterance: "Muntah darah sejak tadi",
    expectedPoliCode: "E",
    expectedPriority: "S",
    note: "Tanda bahaya: perdarahan",
  },
  {
    id: 12,
    utterance: "Anu rasanya tidak enak sekali",
    expectedPoliCode: "",
    expectedPriority: "",
    note: "Fail-safe: tidak dikenali -> perawat",
  },
  {
    id: 13,
    utterance:
      "Malasa ka' nak, peddi ulu ku' sejak kemarin baru malemma sekali badanku",
    expectedPoliCode: "U",
    expectedPriority: "R",
    note: "Bahasa Bugis (daftar awal)",
  },
  {
    id: 14,
    utterance:
      "Sudah tiga hari mapella badanku baru more terus ka' kalau malam",
    expectedPoliCode: "U",
    expectedPriority: "P",
    note: "Bahasa Bugis: demam + batuk",
  },
  {
    id: 15,
    utterance: "Dari subuh tadi peddi babua ku' baru talluwa ka' dua kali",
    expectedPoliCode: "U",
    expectedPriority: "R",
    note: "Bahasa Bugis: nyeri perut + muntah",
  },
  {
    id: 16,
    utterance: "Tolong nak, peddi aro sebelah kiri baru sesse' nappase' ku'",
    expectedPoliCode: "E",
    expectedPriority: "S",
    note: "Bahasa Bugis: tanda bahaya dada + sesak",
  },
];

export interface SuiteSummary {
  total: number;
  passed: number;
  accuracyPct: number;
  redFlagDetected: number;
  redFlagTotal: number;
  falseAlarms: number;
  results: ScenarioRunResult[];
}

export function runTestSuite(
  regionalLexicon?: RegionalLexiconEntry[],
  scenarios: TestScenario[] = OFFICIAL_TEST_SCENARIOS
): SuiteSummary {
  let passed = 0;
  let redFlagDetected = 0;
  let redFlagTotal = 0;
  let falseAlarms = 0;

  const results: ScenarioRunResult[] = scenarios.map((scenario) => {
    const analysis = analyzeComplaint(scenario.utterance, {
      regionalLexicon,
      patientAge: scenario.patientAge ?? null,
      asrConfidence: 1,
    });

    const expectedCode = scenario.expectedPoliCode
      ? `${scenario.expectedPoliCode}/${scenario.expectedPriority}`
      : "-";
    const actualCode = analysis
      ? `${analysis.poliCode}/${analysis.priority}`
      : "-";
    const isPass = expectedCode === actualCode;
    if (isPass) passed++;

    const isRedFlagExpected = scenario.expectedPriority === "S";
    const isRedFlagActual = analysis?.priority === "S";

    if (isRedFlagExpected) {
      redFlagTotal++;
      if (isRedFlagActual) redFlagDetected++;
    } else if (isRedFlagActual) {
      falseAlarms++;
    }

    return {
      scenario,
      expectedCode,
      actualCode,
      passed: isPass,
      isRedFlagExpected,
      isRedFlagActual,
      analysis,
    };
  });

  return {
    total: scenarios.length,
    passed,
    accuracyPct: Math.round((passed / scenarios.length) * 100),
    redFlagDetected,
    redFlagTotal,
    falseAlarms,
    results,
  };
}
