import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Chip,
  EmptyState,
  HistorySelect,
  PageHeader,
  Panel,
  RouteError,
  RouteNotFound,
  ScoreRing,
  Working,
} from "@/components/app-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { matchJob } from "@/lib/career.functions";
import { extractFileText } from "@/lib/pdf-text";
import { idSearch, matchesQuery, resumesQuery, shortDate } from "@/lib/queries";
import { IMPORTANCE_LABEL } from "@/lib/schemas";
import { matchBreakdown } from "@/lib/scoring";

export const Route = createFileRoute("/_authenticated/match")({
  validateSearch: idSearch,
  head: () => ({ meta: [{ title: "Job matching — SkillBridge" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([queryClient.ensureQueryData(resumesQuery), queryClient.ensureQueryData(matchesQuery)]),
  component: MatchPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function MatchPage() {
  const { data: resumes } = useSuspenseQuery(resumesQuery);
  const { data: matches } = useSuspenseQuery(matchesQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const match = useServerFn(matchJob);

  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? "");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [reading, setReading] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      if (jobTitle.trim().length < 2) throw new Error("Enter the job title.");
      if (jobDescription.trim().length < 80) throw new Error("Paste or upload the full job description.");
      const result = await match({ data: { resumeId, jobTitle, jobDescription: jobDescription.slice(0, 20000) } });
      if (!result.ok) throw new Error(result.error);
      return result.id;
    },
    onSuccess: async (newId) => {
      await queryClient.invalidateQueries({ queryKey: ["matches"] });
      toast.success("Your match score is ready.");
      void navigate({ to: ".", search: { id: newId } });
    },
    onError: (error) => toast.error(error.message),
  });

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    try {
      const text = await extractFileText(file);
      if (text.length < 80) toast.error("We couldn't read text from that file. Paste the description instead.");
      else setJobDescription(text);
    } catch {
      toast.error("We couldn't read that file. Paste the description instead.");
    } finally {
      setReading(false);
    }
  }

  const selected = matches.find((m) => m.id === id) ?? matches[0];
  const breakdown = selected ? matchBreakdown(selected.result.skills) : null;
  const usedResume = selected ? resumes.find((r) => r.id === selected.resume_id) : undefined;

  return (
    <>
      <PageHeader
        step="Module 2"
        title="Job matching"
        text="Paste or upload a job description. We compare it with your resume and score how well you fit."
      />

      {resumes.length === 0 ? (
        <EmptyState title="Analyze a resume first" text="We need your resume before we can match it to a job.">
          <Button asChild>
            <Link to="/resume">Go to resume analyzer</Link>
          </Button>
        </EmptyState>
      ) : (
        <Panel title="Match a job" className="mb-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="resume">Resume</Label>
              <select
                id="resume"
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.file_name} · {shortDate(r.created_at)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="title">Job title</Label>
              <Input
                id="title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Junior Backend Developer"
                maxLength={150}
              />
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            <Label htmlFor="jd">Job description</Label>
            <Textarea
              id="jd"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full job description here"
              rows={8}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || reading}>
              Calculate match
            </Button>
            <Button asChild variant="outline">
              <label className="cursor-pointer">
                Upload description
                <input
                  type="file"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  className="sr-only"
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                />
              </label>
            </Button>
            {mutation.isPending ? <Working text="Comparing your resume with the job — up to a minute." /> : null}
            {reading ? <Working text="Reading the file…" /> : null}
          </div>
        </Panel>
      )}

      {selected ? (
        <div className="space-y-4">
          <HistorySelect
            label="Showing"
            value={selected.id}
            options={matches.map((m) => ({ id: m.id, label: `${m.job_title} · ${m.score}% · ${shortDate(m.created_at)}` }))}
            onChange={(next) => void navigate({ to: ".", search: { id: next } })}
          />
          <Panel>
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <ScoreRing score={selected.score} />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Match score</p>
                <h2 className="text-2xl font-bold">{selected.job_title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Calculated from your resume{usedResume ? ` “${usedResume.file_name}”` : ""} and the job description
                  you entered on {shortDate(selected.created_at)}.
                </p>
                <p className="mt-2 text-sm leading-relaxed">{selected.result.summary}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild>
                    <Link to="/gaps" search={{ id: selected.id }}>
                      See skill gaps
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/roadmap">Build a roadmap</Link>
                  </Button>
                </div>
              </div>
            </div>
          </Panel>
          {breakdown ? (
            <Panel title="How this score is calculated">
              <p className="text-sm text-muted-foreground">
                We list every skill the job description asks for and check your resume for each one. A critical skill
                is worth 3 points, an important one 2 and a nice-to-have 1. Your score is the points for the skills
                your resume shows, divided by the points available.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-2 pr-3 font-semibold">Importance</th>
                      <th className="py-2 pr-3 font-semibold">Points each</th>
                      <th className="py-2 pr-3 font-semibold">Skills matched</th>
                      <th className="py-2 font-semibold">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.levels.map((l) => (
                      <tr key={l.importance} className="border-b last:border-0">
                        <td className="py-2 pr-3 font-medium">{IMPORTANCE_LABEL[l.importance]}</td>
                        <td className="py-2 pr-3">{l.weight}</td>
                        <td className="py-2 pr-3">
                          {l.matched} of {l.total}
                        </td>
                        <td className="py-2">
                          {l.points} of {l.maxPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-sm font-semibold">
                {breakdown.points} ÷ {breakdown.maxPoints} points = {selected.score}%
              </p>
            </Panel>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title={`Matching skills (${selected.result.skills.filter((s) => s.matched).length})`}>
              <ul className="space-y-3">
                {selected.result.skills
                  .filter((s) => s.matched)
                  .map((s) => (
                    <li key={s.name} className="flex gap-2 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      <span>
                        <span className="font-semibold">{s.name}</span>{" "}
                        <span className="text-muted-foreground">— {s.evidence}</span>
                      </span>
                    </li>
                  ))}
              </ul>
            </Panel>
            <Panel title={`Missing skills (${selected.result.skills.filter((s) => !s.matched).length})`}>
              <ul className="space-y-3">
                {selected.result.skills
                  .filter((s) => !s.matched)
                  .map((s) => (
                    <li key={s.name} className="flex items-start gap-2 text-sm">
                      <X className="mt-0.5 size-4 shrink-0 text-destructive" />
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold">{s.name}</span>{" "}
                        <span className="text-muted-foreground">— not found in your resume</span>
                      </span>
                      <Chip tone={s.importance === "critical" ? "bad" : s.importance === "important" ? "warn" : "default"}>
                        {IMPORTANCE_LABEL[s.importance]}
                      </Chip>
                    </li>
                  ))}
              </ul>
            </Panel>
          </div>
        </div>
      ) : resumes.length > 0 ? (
        <EmptyState title="No match yet" text="Your score, matching skills and missing skills will appear here." />
      ) : null}
    </>
  );
}
