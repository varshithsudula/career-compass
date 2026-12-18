import { describe, expect, it } from "vitest";

import { computeMatchScore, computeProgress } from "@/lib/scoring";

describe("match score", () => {
  it("is 100 when every required skill is on the resume", () => {
    expect(
      computeMatchScore([
        { importance: "critical", matched: true },
        { importance: "nice_to_have", matched: true },
      ]),
    ).toBe(100);
  });

  it("is 0 when nothing matches or the job lists no skills", () => {
    expect(computeMatchScore([{ importance: "critical", matched: false }])).toBe(0);
    expect(computeMatchScore([])).toBe(0);
  });

  it("weighs a critical skill three times a nice-to-have", () => {
    // matched: critical (3) of critical 3 + important 2 + nice 1 = 3/6
    expect(
      computeMatchScore([
        { importance: "critical", matched: true },
        { importance: "important", matched: false },
        { importance: "nice_to_have", matched: false },
      ]),
    ).toBe(50);
    // matched: nice (1) of 6
    expect(
      computeMatchScore([
        { importance: "critical", matched: false },
        { importance: "important", matched: false },
        { importance: "nice_to_have", matched: true },
      ]),
    ).toBe(17);
  });
});

describe("roadmap progress", () => {
  it("is the share of tasks ticked off", () => {
    expect(computeProgress(8, 2)).toBe(25);
    expect(computeProgress(0, 0)).toBe(0);
    expect(computeProgress(4, 9)).toBe(100);
  });
});
