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

export const ImportanceEnum = z.enum(["critical", "important", "nice_to_have"]);

export const JobMatchAI = z.object({
  summary: z.string(),
  skills: z.array(
    z.object({
      name: z.string(),
      kind: z.enum(["technical", "soft"]),
      importance: ImportanceEnum,
      matched: z.boolean(),
      evidence: z.string(),
      advice: z.string(),
    }),
  ),
  improvement_areas: z.array(z.object({ area: z.string(), why: z.string() })),
  learn_first: z.array(z.string()),
});
export type JobMatchResult = z.infer<typeof JobMatchAI>;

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

export const IMPORTANCE_LABEL = {
  critical: "Critical",
  important: "Important",
  nice_to_have: "Nice to have",
} as const;
