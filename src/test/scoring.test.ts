import { describe, expect, it } from "vitest";

import {
  computeInterviewScore,
  computeMatchScore,
  computeProgress,
  matchBreakdown,
  type EvidenceLevel,
  type Requirement,
} from "@/lib/scoring";

const skill = (requirement: Requirement, evidence_level: EvidenceLevel) => ({ requirement, evidence_level });

describe("match score", () => {
  it("is 100 when every skill is explicitly demonstrated", () => {
    expect(computeMatchScore([skill("required", "demonstrated"), skill("learnable", "demonstrated")])).toBe(100);
  });

  it("is 0 when nothing is found or the job lists no skills", () => {
    expect(computeMatchScore([skill("required", "not_found")])).toBe(0);
    expect(computeMatchScore([])).toBe(0);
  });

  it("weighs required 3, preferred 2 and learn-on-the-job 1", () => {
    // 3 of 6 points
    expect(
      computeMatchScore([
        skill("required", "demonstrated"),
        skill("preferred", "not_found"),
        skill("learnable", "not_found"),
      ]),
    ).toBe(50);
    // 1 of 6 points
    expect(
      computeMatchScore([
        skill("required", "not_found"),
        skill("preferred", "not_found"),
        skill("learnable", "demonstrated"),
      ]),
    ).toBe(17);
  });

  it("gives project evidence 80% and coursework 50% of a skill's points", () => {
    expect(computeMatchScore([skill("required", "project")])).toBe(80);
    expect(computeMatchScore([skill("required", "coursework")])).toBe(50);
  });

  it("does not score a coursework-only skill as not found", () => {
    // DBMS listed as a core subject still earns credit
    expect(computeMatchScore([skill("required", "coursework"), skill("required", "not_found")])).toBe(25);
  });
});

describe("roadmap progress", () => {
  it("is the share of tasks ticked off", () => {
    expect(computeProgress(8, 2)).toBe(25);
    expect(computeProgress(0, 0)).toBe(0);
    expect(computeProgress(4, 9)).toBe(100);
  });
});

describe("match score breakdown", () => {
  it("adds up to the same points and skill counts the score uses", () => {
    const skills = [
      skill("required", "demonstrated"), // 3
      skill("required", "project"), // 2.4
      skill("required", "not_found"), // 0
      skill("preferred", "coursework"), // 1
      skill("learnable", "not_found"), // 0
    ];
    const b = matchBreakdown(skills);
    expect(b.points).toBe(6.4);
    expect(b.maxPoints).toBe(12);
    expect(b.levels.reduce((n, l) => n + l.points, 0)).toBeCloseTo(b.points, 5);
    expect(b.levels.reduce((n, l) => n + l.demonstrated + l.project + l.coursework + l.notFound, 0)).toBe(
      skills.length,
    );
    expect(computeMatchScore(skills)).toBe(53);
  });
});

describe("interview answer score", () => {
  const r = (a: number, b: number, c: number, d: number) => ({
    correctness: { score: a },
    explanation: { score: b },
    problem_solving: { score: c },
    communication: { score: d },
  });
  it("is the average of the four rubric criteria", () => {
    expect(computeInterviewScore(r(8, 6, 7, 5))).toBe(6.5);
    expect(computeInterviewScore(r(10, 10, 10, 10))).toBe(10);
    expect(computeInterviewScore(r(0, 0, 0, 0))).toBe(0);
  });
  it("keeps each criterion within 0-10", () => {
    expect(computeInterviewScore(r(14, 10, 10, -3))).toBe(7.5);
  });
});
