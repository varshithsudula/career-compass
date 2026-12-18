export type Importance = "critical" | "important" | "nice_to_have";

export const IMPORTANCE_WEIGHT: Record<Importance, number> = {
  critical: 3,
  important: 2,
  nice_to_have: 1,
};

/**
 * Match score, 0-100: the weighted share of the job's skills found in the resume.
 * A critical skill counts 3, an important one 2, a nice-to-have 1.
 */
export function computeMatchScore(skills: { importance: Importance; matched: boolean }[]): number {
  let total = 0;
  let matched = 0;
  for (const skill of skills) {
    const weight = IMPORTANCE_WEIGHT[skill.importance];
    total += weight;
    if (skill.matched) matched += weight;
  }
  if (total === 0) return 0;
  return Math.round((matched / total) * 100);
}

/** Per-importance breakdown behind the match score, for showing how it was calculated. */
export function matchBreakdown(skills: { importance: Importance; matched: boolean }[]) {
  const levels = (["critical", "important", "nice_to_have"] as const).map((importance) => {
    const group = skills.filter((s) => s.importance === importance);
    const matched = group.filter((s) => s.matched).length;
    const weight = IMPORTANCE_WEIGHT[importance];
    return {
      importance,
      weight,
      matched,
      total: group.length,
      points: matched * weight,
      maxPoints: group.length * weight,
    };
  });
  return {
    levels,
    points: levels.reduce((n, l) => n + l.points, 0),
    maxPoints: levels.reduce((n, l) => n + l.maxPoints, 0),
  };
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
