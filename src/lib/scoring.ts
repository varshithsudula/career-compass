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

/** Share of roadmap tasks ticked off, 0-100. */
export function computeProgress(totalTasks: number, completedTasks: number): number {
  if (totalTasks <= 0) return 0;
  return Math.round((Math.min(completedTasks, totalTasks) / totalTasks) * 100);
}
