import { z } from "zod";

export const ResumeAnalysis = z.object({
  candidate_name: z.string(),
  headline: z.string(),
  summary: z.string(),
  experience_level: z.enum(["student", "entry", "mid", "senior"]),
  years_experience: z.number(),
  programming_languages: z.array(z.string()),
  technical_skills: z.array(z.object({ name: z.string(), category: z.string() })),
  soft_skills: z.array(z.string()),
  projects: z.array(
    z.object({ name: z.string(), description: z.string(), technologies: z.array(z.string()) }),
  ),
  experience: z.array(
    z.object({
      title: z.string(),
      company: z.string(),
      duration: z.string(),
      highlights: z.array(z.string()),
    }),
  ),
  education: z.array(z.string()),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
});
export type ResumeAnalysis = z.infer<typeof ResumeAnalysis>;

export const RequirementEnum = z.enum(["required", "preferred", "learnable"]);
export const EvidenceEnum = z.enum(["demonstrated", "project", "coursework", "not_found"]);

export const AreaEnum = z.enum(["technical", "fundamentals", "practical", "professional"]);

const MatchSkill = z.object({
  name: z.string(),
  competency: z.string(),
  area: AreaEnum,
  requirement: RequirementEnum,
  evidence_level: EvidenceEnum,
  resume_section: z.string(),
  evidence: z.string(),
  advice: z.string(),
});

/** What the AI returns for a job match. The score is computed in code from `skills`. */
export const JobMatchAI = z.object({
  summary: z.string(),
  skills: z.array(MatchSkill),
  improvement_areas: z.array(z.object({ area: z.string(), why: z.string() })),
  learn_first: z.array(z.string()),
});

/**
 * Maps earlier saved matches forward. Version 1 used `importance` and `matched`; versions 1 and 2
 * had no competencies, so each skill becomes a competency of its own and keeps its saved score.
 */
function upgradeLegacyMatch(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  const result = value as Record<string, unknown>;
  const skills = result["skills"];
  if (!Array.isArray(skills)) return value;
  return {
    ...result,
    skills: skills.map((skill: unknown) => {
      if (typeof skill !== "object" || skill === null) return skill;
      let s = skill as Record<string, unknown>;
      if (!("evidence_level" in s)) {
        const importance = s["importance"];
        s = {
          ...s,
          requirement:
            importance === "critical" ? "required" : importance === "important" ? "preferred" : "learnable",
          evidence_level: s["matched"] === true ? "demonstrated" : "not_found",
          resume_section: "",
        };
      }
      if (!("competency" in s)) {
        s = { ...s, competency: s["name"], area: s["kind"] === "soft" ? "professional" : "technical" };
      }
      return s;
    }),
  };
}

/** A saved job match. `version` 1 = found / not found, 2 = evidence levels, 3 = competencies and areas. */
export const JobMatchStored = z.preprocess(
  upgradeLegacyMatch,
  JobMatchAI.extend({ version: z.number().default(1) }),
);
export type JobMatchResult = z.infer<typeof JobMatchStored>;
export const MATCH_VERSION = 3;

export const RoadmapPlan = z.object({
  title: z.string(),
  weeks: z.array(
    z.object({
      week: z.number(),
      focus: z.string(),
      topics: z.array(z.string()),
      project: z.string(),
      tasks: z.array(z.string()),
      resources: z.array(
        z.object({
          title: z.string(),
          provider: z.string(),
          kind: z.enum(["course", "docs", "video", "book", "practice"]),
        }),
      ),
    }),
  ),
});
export type RoadmapPlan = z.infer<typeof RoadmapPlan>;

export const InterviewQuestions = z.object({
  questions: z.array(
    z.object({ question: z.string(), kind: z.enum(["technical", "behavioral", "situational"]) }),
  ),
});

export const RUBRIC = [
  { key: "correctness", label: "Correctness" },
  { key: "explanation", label: "Explanation" },
  { key: "problem_solving", label: "Problem-solving approach" },
  { key: "communication", label: "Communication" },
] as const;

const Criterion = z.object({ score: z.number(), comment: z.string() });
export const Rubric = z.object({
  correctness: Criterion,
  explanation: Criterion,
  problem_solving: Criterion,
  communication: Criterion,
});
export type Rubric = z.infer<typeof Rubric>;

/** What the AI returns for one answer. The overall score is computed in code from the rubric. */
export const InterviewFeedbackAI = z.object({
  rubric: Rubric,
  verdict: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  suggestions: z.array(z.string()),
  better_answer: z.string(),
});

/** Saved feedback. Answers evaluated before the rubric existed have no rubric and use `improvements`. */
export const InterviewFeedback = z.object({
  score: z.number(),
  verdict: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([]),
  improvements: z.array(z.string()).default([]),
  better_answer: z.string(),
  rubric: Rubric.nullable().default(null),
});
export type InterviewFeedback = z.infer<typeof InterviewFeedback>;

export const InterviewItems = z.array(
  z.object({
    question: z.string(),
    kind: z.enum(["technical", "behavioral", "situational"]),
    answer: z.string().nullable(),
    feedback: InterviewFeedback.nullable(),
  }),
);
export type InterviewItem = z.infer<typeof InterviewItems>[number];

export const REQUIREMENT_LABEL = {
  required: "Required",
  preferred: "Preferred",
  learnable: "Can be learned on the job",
} as const;

export const EVIDENCE_LABEL = {
  demonstrated: "Explicitly demonstrated",
  project: "Supported by project evidence",
  coursework: "Coursework or theory",
  not_found: "Not found in resume",
} as const;

export const AREA_LABEL = {
  technical: "Technical skills",
  fundamentals: "Computer science fundamentals",
  practical: "Practical experience",
  professional: "Professional skills",
} as const;
