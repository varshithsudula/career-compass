export type Requirement = "required" | "preferred" | "learnable";
export type EvidenceLevel = "demonstrated" | "project" | "coursework" | "not_found";

/** Points a job skill is worth: required 3, preferred 2, can be learned on the job 1. */
export const REQUIREMENT_WEIGHT: Record<Requirement, number> = {
  required: 3,
  preferred: 2,
  learnable: 1,
};

/**
 * Share of a skill's points earned, in tenths: explicitly demonstrated 100%,
 * supported by project evidence 80%, coursework or theory 50%, not found 0%.
 */
export const EVIDENCE_CREDIT_TENTHS: Record<EvidenceLevel, number> = {
  demonstrated: 10,
  project: 8,
  coursework: 5,
  not_found: 0,
};

type ScoredSkill = { requirement: Requirement; evidence_level: EvidenceLevel };

/** Per-category breakdown behind the match score. Points are exact to one decimal. */
export function matchBreakdown(skills: ScoredSkill[]) {
  const levels = (["required", "preferred", "learnable"] as const).map((requirement) => {
    const group = skills.filter((s) => s.requirement === requirement);
    const weight = REQUIREMENT_WEIGHT[requirement];
    const count = (level: EvidenceLevel) => group.filter((s) => s.evidence_level === level).length;
    const tenths = group.reduce((n, s) => n + weight * EVIDENCE_CREDIT_TENTHS[s.evidence_level], 0);
    return {
      requirement,
      weight,
      total: group.length,
      demonstrated: count("demonstrated"),
      project: count("project"),
      coursework: count("coursework"),
      notFound: count("not_found"),
      points: tenths / 10,
      maxPoints: group.length * weight,
    };
  });
  const tenths = levels.reduce((n, l) => n + Math.round(l.points * 10), 0);
  return {
    levels,
    points: tenths / 10,
    maxPoints: levels.reduce((n, l) => n + l.maxPoints, 0),
  };
}

/** Match score, 0-100: points earned divided by points available, from the same breakdown the page shows. */
export function computeMatchScore(skills: ScoredSkill[]): number {
  const { points, maxPoints } = matchBreakdown(skills);
  if (maxPoints === 0) return 0;
  return Math.round((points / maxPoints) * 100);
}

/**
 * Interview answer score, 0-10 with one decimal: the average of the four rubric
 * criteria (correctness, explanation, problem-solving approach, communication), each 0-10.
 */
export function computeInterviewScore(rubric: {
  correctness: { score: number };
  explanation: { score: number };
  problem_solving: { score: number };
  communication: { score: number };
}): number {
  const clamp = (n: number) => Math.max(0, Math.min(10, n));
  const sum =
    clamp(rubric.correctness.score) +
    clamp(rubric.explanation.score) +
    clamp(rubric.problem_solving.score) +
    clamp(rubric.communication.score);
  return Math.round((sum / 4) * 10) / 10;
}

/** Share of roadmap tasks ticked off, 0-100. */
export function computeProgress(totalTasks: number, completedTasks: number): number {
  if (totalTasks <= 0) return 0;
  return Math.round((Math.min(completedTasks, totalTasks) / totalTasks) * 100);
}
