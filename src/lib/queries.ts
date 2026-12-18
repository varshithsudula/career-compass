import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

import { InterviewItems, JobMatchStored, ResumeAnalysis, RoadmapPlan } from "./schemas";

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: async () => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    return user ? { id: user.id, email: user.email ?? "" } : null;
  },
  staleTime: Infinity,
});

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, display_name, target_role")
      .maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const resumesQuery = queryOptions({
  queryKey: ["resumes"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("resumes")
      .select("id, file_name, analysis, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return data.map((row) => ({ ...row, analysis: ResumeAnalysis.parse(row.analysis) }));
  },
});

export const matchesQuery = queryOptions({
  queryKey: ["matches"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("job_matches")
      .select("id, resume_id, job_title, score, result, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return data.map((row) => ({ ...row, result: JobMatchStored.parse(row.result) }));
  },
});

export const roadmapsQuery = queryOptions({
  queryKey: ["roadmaps"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("roadmaps")
      .select("id, job_match_id, plan, completed_tasks, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return data.map((row) => ({ ...row, plan: RoadmapPlan.parse(row.plan) }));
  },
});

export const interviewsQuery = queryOptions({
  queryKey: ["interviews"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("interviews")
      .select("id, role, items, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return data.map((row) => ({ ...row, items: InterviewItems.parse(row.items) }));
  },
});

export function idSearch(search: Record<string, unknown>): { id?: string } {
  const id = search["id"];
  return typeof id === "string" && id.length > 0 ? { id } : {};
}

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
