import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { aiErrorMessage, askJson } from "./ai.server";
import { MATCH_INSTRUCTIONS } from "./match-prompt.server";
import {
  InterviewFeedbackAI,
  InterviewItems,
  InterviewQuestions,
  JobMatchAI,
  JobMatchStored,
  MATCH_VERSION,
  ResumeAnalysis,
  RoadmapPlan,
} from "./schemas";
import { cleanMatchSkills, computeInterviewScore, computeMatchScore } from "./scoring";

export type SaveResult = { ok: true; id: string } | { ok: false; error: string };

const fail = (error: unknown): SaveResult => ({ ok: false, error: aiErrorMessage(error) });
const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max) : text);

export const analyzeResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        fileName: z.string().trim().min(1).max(200),
        text: z.string().trim().min(80, "The resume text is too short.").max(60000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<SaveResult> => {
    try {
      const analysis = await askJson({
        name: "resume_analysis",
        schema: ResumeAnalysis,
        instructions:
          "You are a career coach reading a resume. Extract the candidate's details. List every programming language. Group technical skills into categories such as Languages, Frameworks, Databases, Cloud & DevOps, Tools, Data & AI, Other. List soft skills shown by the resume. Describe each project and role. Give 3-5 strengths and 3-5 concrete improvements for the resume itself. If something is missing from the resume, use an empty string, 0 or an empty list.",
        input: clip(data.text, 24000),
      });
      const { data: row, error } = await context.supabase
        .from("resumes")
        .insert({ file_name: data.fileName, raw_text: data.text, analysis })
        .select("id")
        .single();
      if (error) throw error;
      return { ok: true, id: row.id };
    } catch (error) {
      return fail(error);
    }
  });

async function runMatch(jobTitle: string, jobDescription: string, resumeText: string) {
  const result = await askJson({
    name: "job_match",
    schema: JobMatchAI,
    instructions: MATCH_INSTRUCTIONS,
    input: `JOB TITLE: ${jobTitle}\n\nJOB DESCRIPTION:\n${clip(jobDescription, 12000)}\n\nRESUME:\n${clip(resumeText, 20000)}`,
  });
  // One entry per skill and one area per competency; "not_found" skills carry no evidence.
  const skills = cleanMatchSkills(result.skills).map((s) =>
    s.evidence_level === "not_found" ? { ...s, resume_section: "", evidence: "" } : s,
  );
  return {
    score: computeMatchScore(skills),
    result: { ...result, skills, version: MATCH_VERSION },
  };
}

export const matchJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        resumeId: z.string().uuid(),
        jobTitle: z.string().trim().min(2).max(150),
        jobDescription: z
          .string()
          .trim()
          .min(80, "The job description is too short.")
          .max(20000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<SaveResult> => {
    try {
      const { data: resume, error: readError } = await context.supabase
        .from("resumes")
        .select("raw_text")
        .eq("id", data.resumeId)
        .single();
      if (readError) throw readError;
      const { score, result } = await runMatch(data.jobTitle, data.jobDescription, resume.raw_text);
      const { data: row, error } = await context.supabase
        .from("job_matches")
        .insert({
          resume_id: data.resumeId,
          job_title: data.jobTitle,
          job_description: data.jobDescription,
          score,
          result,
        })
        .select("id")
        .single();
      if (error) throw error;
      return { ok: true, id: row.id };
    } catch (error) {
      return fail(error);
    }
  });

/** Runs the analysis again for a saved match, with the same resume and job description. */
export const reanalyzeMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ matchId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<SaveResult> => {
    try {
      const { data: match, error: readError } = await context.supabase
        .from("job_matches")
        .select("resume_id, job_title, job_description")
        .eq("id", data.matchId)
        .single();
      if (readError) throw readError;
      const { data: resume, error: resumeError } = await context.supabase
        .from("resumes")
        .select("raw_text")
        .eq("id", match.resume_id)
        .single();
      if (resumeError) throw resumeError;
      const { score, result } = await runMatch(match.job_title, match.job_description, resume.raw_text);
      const { error } = await context.supabase
        .from("job_matches")
        .update({ score, result })
        .eq("id", data.matchId);
      if (error) throw error;
      return { ok: true, id: data.matchId };
    } catch (error) {
      return fail(error);
    }
  });

export const generateRoadmap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ jobMatchId: z.string().uuid(), weeks: z.number().int().min(2).max(12) }).parse(d),
  )
  .handler(async ({ data, context }): Promise<SaveResult> => {
    try {
      const { data: match, error: readError } = await context.supabase
        .from("job_matches")
        .select("job_title, result")
        .eq("id", data.jobMatchId)
        .single();
      if (readError) throw readError;
      const result = JobMatchStored.parse(match.result);
      const missing = result.skills
        .filter((s) => s.evidence_level === "not_found")
        .map((s) => `${s.name} (${s.requirement})`);
      const theory = result.skills.filter((s) => s.evidence_level === "coursework").map((s) => s.name);
      const have = result.skills
        .filter((s) => s.evidence_level === "demonstrated" || s.evidence_level === "project")
        .map((s) => s.name);
      const plan = await askJson({
        name: "learning_roadmap",
        schema: RoadmapPlan,
        instructions: `You build a learning roadmap of exactly ${data.weeks} weeks, numbered from 1, that closes the candidate's skill gaps for the target job. Start with the most important gaps. Each week has one focus, 3-5 topics, one small hands-on project, 3-5 concrete tasks the learner can tick off, and 2-4 well-known resources. For each resource give its real title and provider (for example "freeCodeCamp", "MDN", "Coursera", the official docs); do not write web addresses.`,
        input: `TARGET JOB: ${match.job_title}\nSKILLS TO LEARN: ${missing.join(", ") || "none listed; deepen the existing skills"}\nKNOWN ONLY FROM COURSEWORK, NEEDS HANDS-ON PRACTICE: ${theory.join(", ") || "none"}\nLEARN FIRST: ${result.learn_first.join(", ")}\nALREADY HAS: ${have.join(", ")}`,
      });
      const { data: row, error } = await context.supabase
        .from("roadmaps")
        .insert({ job_match_id: data.jobMatchId, plan })
        .select("id")
        .single();
      if (error) throw error;
      return { ok: true, id: row.id };
    } catch (error) {
      return fail(error);
    }
  });

export const startInterview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        role: z.string().trim().min(2).max(150),
        jobMatchId: z.string().uuid().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<SaveResult> => {
    try {
      let jobContext = "";
      if (data.jobMatchId) {
        const { data: match, error: readError } = await context.supabase
          .from("job_matches")
          .select("job_description")
          .eq("id", data.jobMatchId)
          .single();
        if (readError) throw readError;
        jobContext = `\n\nJOB DESCRIPTION:\n${clip(match.job_description, 8000)}`;
      }
      const generated = await askJson({
        name: "interview_questions",
        schema: InterviewQuestions,
        instructions:
          "You are an interviewer. Write exactly 6 interview questions for the role: 3 technical, 2 behavioral and 1 situational, ordered from easier to harder. Each question must be answerable in writing in a few paragraphs.",
        input: `ROLE: ${data.role}${jobContext}`,
      });
      const items = generated.questions.map((q) => ({ ...q, answer: null, feedback: null }));
      const { data: row, error } = await context.supabase
        .from("interviews")
        .insert({ role: data.role, items })
        .select("id")
        .single();
      if (error) throw error;
      return { ok: true, id: row.id };
    } catch (error) {
      return fail(error);
    }
  });

export const submitAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        interviewId: z.string().uuid(),
        index: z.number().int().min(0).max(50),
        answer: z.string().trim().min(10, "Write a longer answer first.").max(6000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<SaveResult> => {
    try {
      const { data: interview, error: readError } = await context.supabase
        .from("interviews")
        .select("role, items")
        .eq("id", data.interviewId)
        .single();
      if (readError) throw readError;
      const items = InterviewItems.parse(interview.items);
      const item = items[data.index];
      if (!item) return { ok: false, error: "That question no longer exists." };
      const feedback = await askJson({
        name: "answer_feedback",
        schema: InterviewFeedbackAI,
        instructions:
          "You are an interviewer evaluating a candidate's written answer against a rubric. Score each criterion from 0 to 10 with a one-sentence comment that refers to what the candidate actually wrote: correctness (is it accurate and does it answer the question), explanation (depth and reasoning), problem_solving (the approach: structure, trade-offs, steps, examples), communication (clarity, organisation, concision). For a behavioral question, judge correctness as relevance and truthfulness to the question. Score an empty, off-topic or nonsense answer 0-2 on every criterion and say so. Then give a one-sentence verdict, 1-3 strengths (an empty list if there are none), 1-4 weaknesses, 2-4 concrete suggestions for the next attempt, and a short model answer (4-7 sentences).",
        input: `ROLE: ${interview.role}\nQUESTION (${item.kind}): ${item.question}\n\nCANDIDATE ANSWER:\n${data.answer}`,
      });
      items[data.index] = {
        ...item,
        answer: data.answer,
        feedback: { ...feedback, improvements: [], score: computeInterviewScore(feedback.rubric) },
      };
      const { error } = await context.supabase
        .from("interviews")
        .update({ items })
        .eq("id", data.interviewId);
      if (error) throw error;
      return { ok: true, id: data.interviewId };
    } catch (error) {
      return fail(error);
    }
  });
