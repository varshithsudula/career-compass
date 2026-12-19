export type Requirement = "required" | "preferred" | "learnable";
export type EvidenceLevel = "demonstrated" | "project" | "coursework" | "not_found";
export type Area = "technical" | "fundamentals" | "practical" | "professional";

/** Points a competency is worth: required 3, preferred 2, can be learned on the job 1. */
export const REQUIREMENT_WEIGHT: Record<Requirement, number> = {
  required: 3,
  preferred: 2,
  learnable: 1,
};

/**
 * Share of the points a skill earns, in tenths: explicitly demonstrated 100%,
 * supported by project evidence 80%, coursework or theory 50%, not found 0%.
 */
export const EVIDENCE_CREDIT_TENTHS: Record<EvidenceLevel, number> = {
  demonstrated: 10,
  project: 8,
  coursework: 5,
  not_found: 0,
};

export type ScoredSkill = {
  requirement: Requirement;
  evidence_level: EvidenceLevel;
  competency: string;
  area: Area;
};

const REQUIREMENTS = ["required", "preferred", "learnable"] as const;
const AREAS = ["technical", "fundamentals", "practical", "professional"] as const;

const isFound = (s: ScoredSkill) => s.evidence_level !== "not_found";
const percent = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100));
const competencyKey = (s: ScoredSkill) => `${s.requirement}:${s.competency.trim().toLowerCase()}`;

/**
 * Removes a skill listed twice under the same name, and gives every skill of a
 * competency the same area, so no requirement is counted twice or in two areas.
 */
export function cleanMatchSkills<T extends ScoredSkill & { name: string }>(skills: T[]): T[] {
  const seen = new Set<string>();
  const areas = new Map<string, Area>();
  return skills.flatMap((skill) => {
    const name = skill.name.trim().toLowerCase();
    if (seen.has(name)) return [];
    seen.add(name);
    const cleaned = { ...skill, competency: skill.competency.trim() || skill.name.trim() };
    const key = competencyKey(cleaned);
    const area = areas.get(key) ?? cleaned.area;
    areas.set(key, area);
    return [{ ...cleaned, area }];
  });
}

/**
 * Groups skills into competencies. A competency is scored once: its points are its
 * weight times the average evidence credit of its skills, rounded to one decimal.
 */
export function groupCompetencies<T extends ScoredSkill>(skills: T[]) {
  const groups = new Map<string, T[]>();
  for (const skill of skills) {
    const key = competencyKey(skill);
    groups.set(key, [...(groups.get(key) ?? []), skill]);
  }
  return [...groups.entries()].flatMap(([key, group]) => {
    const first = group[0];
    if (!first) return [];
    const weight = REQUIREMENT_WEIGHT[first.requirement];
    const credit = group.reduce((n, s) => n + EVIDENCE_CREDIT_TENTHS[s.evidence_level], 0);
    const pointsTenths = Math.round((weight * credit) / group.length);
    return [
      {
        key,
        name: first.competency.trim(),
        area: first.area,
        requirement: first.requirement,
        weight,
        skills: group,
        found: group.filter(isFound).length,
        pointsTenths,
        points: pointsTenths / 10,
        maxPoints: weight,
      },
    ];
  });
}

/** Everything the match page shows, from one calculation: points, coverage and evidence quality. */
export function matchBreakdown<T extends ScoredSkill>(skills: T[]) {
  const competencies = groupCompetencies(skills);
  type Competency = (typeof competencies)[number];
  const tally = (list: Competency[]) => ({
    competencies: list.length,
    skills: list.reduce((n, c) => n + c.skills.length, 0),
    found: list.reduce((n, c) => n + c.found, 0),
    points: list.reduce((n, c) => n + c.pointsTenths, 0) / 10,
    maxPoints: list.reduce((n, c) => n + c.maxPoints, 0),
  });
  const levels = REQUIREMENTS.map((requirement) => {
    const list = competencies.filter((c) => c.requirement === requirement);
    const group = list.flatMap((c) => c.skills);
    const count = (level: EvidenceLevel) => group.filter((s) => s.evidence_level === level).length;
    return {
      requirement,
      weight: REQUIREMENT_WEIGHT[requirement],
      ...tally(list),
      demonstrated: count("demonstrated"),
      project: count("project"),
      coursework: count("coursework"),
      notFound: count("not_found"),
    };
  });
  const areas = AREAS.map((area) => ({ area, ...tally(competencies.filter((c) => c.area === area)) }));
  const total = tally(competencies);
  const found = skills.filter(isFound);
  const required = skills.filter((s) => s.requirement === "required");
  const requiredFound = required.filter(isFound).length;
  const credit = found.reduce((n, s) => n + EVIDENCE_CREDIT_TENTHS[s.evidence_level], 0);
  return {
    competencies,
    levels,
    areas,
    points: total.points,
    maxPoints: total.maxPoints,
    /** Coverage: is the skill in the resume at all, whatever the strength of the evidence. */
    coverage: {
      required: { found: requiredFound, total: required.length, percent: percent(requiredFound, required.length) },
      all: { found: found.length, total: skills.length, percent: percent(found.length, skills.length) },
    },
    /** Evidence quality: how strong the evidence is, among the skills that were found. */
    quality: {
      found: found.length,
      demonstrated: found.filter((s) => s.evidence_level === "demonstrated").length,
      project: found.filter((s) => s.evidence_level === "project").length,
      coursework: found.filter((s) => s.evidence_level === "coursework").length,
      percent: percent(credit, found.length * 10),
    },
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
