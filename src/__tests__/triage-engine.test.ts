import { describe, expect, it } from "vitest";
import {
  analyzeComplaint,
  parseYesNoVoice,
} from "@/core/triage-engine";
import { runTestSuite } from "@/core/test-scenarios";
import { INITIAL_REGIONAL_LEXICON } from "@/core/lexicon-data";

describe("SUARA-DAFTAR Rule-Based Triage Engine", () => {
  it("passes 100% of the 16 official Lampiran 1 scenarios with 0 false alarms", () => {
    const summary = runTestSuite(INITIAL_REGIONAL_LEXICON);
    expect(summary.total).toBe(16);
    expect(summary.passed).toBe(16);
    expect(summary.accuracyPct).toBe(100);
    expect(summary.redFlagTotal).toBe(6);
    expect(summary.redFlagDetected).toBe(6);
    expect(summary.falseAlarms).toBe(0);
  });

  it("applies elderly rule (>=60 yo + headache -> Poli Lansia, Perlu perhatian)", () => {
    const res = analyzeComplaint(
      "Kepalaka pusing dari kemarin dan tengkuk berat",
      { patientAge: 68 }
    );
    expect(res).not.toBeNull();
    expect(res?.poli).toBe("Poli Lansia");
    expect(res?.priority).toBe("P");
    expect(res?.ruleReasons.some((r) => /skrining tensi/i.test(r))).toBe(true);
  });

  it("applies elderly rule on Bugis utterance (68 yo + peddi ulu -> Poli Lansia, Perlu perhatian)", () => {
    const res = analyzeComplaint(
      "Malasa ka' nak, peddi ulu ku' sejak kemarin baru malemma sekali badanku",
      { patientAge: 68 }
    );
    expect(res).not.toBeNull();
    expect(res?.poli).toBe("Poli Lansia");
    expect(res?.priority).toBe("P");
    expect(res?.detectedLanguages).toContain("Bugis");
  });

  it("escalates long cough to Perlu perhatian with separated queue note", () => {
    const res = analyzeComplaint("Batuk berdahak sudah dua minggu", {
      patientAge: 40,
    });
    expect(res).not.toBeNull();
    expect(res?.priority).toBe("P");
    expect(res?.ruleReasons.some((r) => /jalur tunggu terpisah/i.test(r))).toBe(
      true
    );
  });

  it("parses Indonesian and Bugis yes/no confirmation responses", () => {
    expect(parseYesNoVoice("Iye benar nak")).toBe("yes");
    expect(parseYesNoVoice("Iyo")).toBe("yes");
    expect(parseYesNoVoice("De' bukan itu")).toBe("no");
    expect(parseYesNoVoice("Tania")).toBe("no");
    expect(parseYesNoVoice("mungkin nanti")).toBeNull();
  });
});
