import { describe, expect, it } from "vitest";

import {
  computeInterviewScore,
  computeMatchScore,
  computeProgress,
  cleanMatchSkills,
  matchBreakdown,
  type Area,
  type EvidenceLevel,
  type Requirement,
} from "@/lib/scoring";

let n = 0;
/** A skill in a competency of its own unless one is named. */
const skill = (
  requirement: Requirement,
  evidence_level: EvidenceLevel,
  competency = `competency ${++n}`,
  area: Area = "technical",
) => ({ requirement, evidence_level, competency, area });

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

describe("competencies", () => {
  it("counts related skills once, as one competency", () => {
    // Three database skills are one required competency (3 points), not three (9 points).
    const skills = [
      skill("required", "demonstrated", "Databases"),
      skill("required", "demonstrated", "Databases"),
      skill("required", "demonstrated", "Databases"),
      skill("required", "not_found", "Testing"),
    ];
    const b = matchBreakdown(skills);
    expect(b.competencies).toHaveLength(2);
    expect(b.maxPoints).toBe(6);
    expect(computeMatchScore(skills)).toBe(50);
  });

  it("earns the average evidence credit of its skills", () => {
    // (100% + 80% + 0%) / 3 of 3 points = 1.8
    const skills = [
      skill("required", "demonstrated", "Databases"),
      skill("required", "project", "Databases"),
      skill("required", "not_found", "Databases"),
    ];
    expect(matchBreakdown(skills).points).toBe(1.8);
    expect(computeMatchScore(skills)).toBe(60);
  });

  it("drops a skill listed twice and keeps one area per competency", () => {
    const cleaned = cleanMatchSkills([
      { ...skill("required", "demonstrated", "Databases", "technical"), name: "SQL" },
      { ...skill("required", "not_found", "Databases", "technical"), name: " sql " },
      { ...skill("required", "coursework", "databases", "fundamentals"), name: "DBMS" },
    ]);
    expect(cleaned.map((s) => s.name)).toEqual(["SQL", "DBMS"]);
    expect(cleaned.map((s) => s.area)).toEqual(["technical", "technical"]);
    expect(matchBreakdown(cleaned).competencies).toHaveLength(1);
  });

  it("keeps the category, area and competency points equal to the total", () => {
    const skills = [
      skill("required", "demonstrated", "Databases", "technical"),
      skill("required", "coursework", "Databases", "technical"),
      skill("required", "project", "Algorithms", "fundamentals"),
      skill("preferred", "not_found", "Deployment", "practical"),
      skill("preferred", "project", "Deployment", "practical"),
      skill("learnable", "demonstrated", "Teamwork", "professional"),
    ];
    const b = matchBreakdown(skills);
    const sum = (list: { points: number }[]) => Math.round(list.reduce((t, x) => t + x.points, 0) * 10) / 10;
    expect(b.points).toBe(6.5); // 2.3 + 2.4 + 0.8 + 1
    expect(b.maxPoints).toBe(9);
    expect(sum(b.competencies)).toBe(b.points);
    expect(sum(b.levels)).toBe(b.points);
    expect(sum(b.areas)).toBe(b.points);
    expect(b.areas.reduce((t, a) => t + a.skills, 0)).toBe(skills.length);
    expect(computeMatchScore(skills)).toBe(72);
  });
});

describe("coverage and evidence quality", () => {
  const skills = [
    skill("required", "demonstrated"),
    skill("required", "coursework"),
    skill("required", "not_found"),
    skill("required", "not_found"),
    skill("preferred", "project"),
  ];
  const b = matchBreakdown(skills);

  it("counts required skills found in the resume, whatever the evidence", () => {
    expect(b.coverage.required).toEqual({ found: 2, total: 4, percent: 50 });
    expect(b.coverage.all).toEqual({ found: 3, total: 5, percent: 60 });
  });

  it("rates evidence only among the skills that were found", () => {
    // (100% + 50% + 80%) / 3
    expect(b.quality).toEqual({ found: 3, demonstrated: 1, project: 1, coursework: 1, percent: 77 });
  });

  it("is 0 when nothing is found", () => {
    const none = matchBreakdown([skill("required", "not_found")]);
    expect(none.coverage.required.percent).toBe(0);
    expect(none.quality.percent).toBe(0);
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
