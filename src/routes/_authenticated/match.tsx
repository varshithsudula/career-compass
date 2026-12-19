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
import { matchJob, reanalyzeMatch } from "@/lib/career.functions";
import { extractFileText } from "@/lib/pdf-text";
import { idSearch, matchesQuery, resumesQuery, shortDate } from "@/lib/queries";
import { AREA_LABEL, EVIDENCE_LABEL, MATCH_VERSION, REQUIREMENT_LABEL } from "@/lib/schemas";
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
  const reanalyze = useServerFn(reanalyzeMatch);

  const redo = useMutation({
    mutationFn: async (matchId: string) => {
      const result = await reanalyze({ data: { matchId } });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["matches"] });
      toast.success("The match was analyzed again and the score recalculated.");
    },
    onError: (error) => toast.error(error.message),
  });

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
                {breakdown && breakdown.coverage.required.total > 0 ? (
                  <p className="mt-2 text-sm font-semibold">
                    Required skills coverage: {breakdown.coverage.required.percent}% ·{" "}
                    {breakdown.coverage.required.found} of {breakdown.coverage.required.total} found in your resume
                  </p>
                ) : null}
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
                  <Button variant="outline" onClick={() => redo.mutate(selected.id)} disabled={redo.isPending}>
                    Re-analyze
                  </Button>
                </div>
                {redo.isPending ? (
                  <div className="mt-3">
                    <Working text="Analyzing again — up to a minute." />
                  </div>
                ) : null}
              </div>
            </div>
          </Panel>
          {selected.result.version < MATCH_VERSION ? (
            <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm">
              This match was analyzed with an earlier method, so each skill is counted on its own. Choose Re-analyze to
              group related skills into competencies, count overlapping requirements once and recalculate the score.
            </p>
          ) : null}
          {breakdown ? (
            <Panel title="Coverage and evidence quality">
              <dl className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border bg-muted/50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Overall match score
                  </dt>
                  <dd className="mt-1 font-display text-3xl font-extrabold">{selected.score}%</dd>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    {breakdown.points} of {breakdown.maxPoints} points across {breakdown.competencies.length}{" "}
                    competencies
                  </dd>
                </div>
                <div className="rounded-xl border bg-muted/50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Required skills coverage
                  </dt>
                  <dd className="mt-1 font-display text-3xl font-extrabold">
                    {breakdown.coverage.required.total > 0 ? `${breakdown.coverage.required.percent}%` : "—"}
                  </dd>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    {breakdown.coverage.required.total > 0
                      ? `${breakdown.coverage.required.found} of ${breakdown.coverage.required.total} required skills found in your resume`
                      : "This job lists no required skills"}
                  </dd>
                </div>
                <div className="rounded-xl border bg-muted/50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Evidence quality
                  </dt>
                  <dd className="mt-1 font-display text-3xl font-extrabold">
                    {breakdown.quality.found > 0 ? `${breakdown.quality.percent}%` : "—"}
                  </dd>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    Of {breakdown.quality.found} skills found: {breakdown.quality.demonstrated} explicitly
                    demonstrated, {breakdown.quality.project} with project evidence, {breakdown.quality.coursework}{" "}
                    coursework or theory
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-sm text-muted-foreground">
                Coverage counts whether a skill appears in your resume at all ({breakdown.coverage.all.found} of{" "}
                {breakdown.coverage.all.total} skills overall). Evidence quality rates how strong that proof is, for
                the skills that were found. The match score combines both. It describes how well your resume shows
                what this job asks for; it is not a prediction or a guarantee of being hired or selected.
              </p>
            </Panel>
          ) : null}
          {breakdown ? (
            <Panel title="How this score is calculated">
              <p className="text-sm text-muted-foreground">
                We list every skill the job description asks for, look for it in every section of your resume, and
                group related skills into competencies so overlapping requirements are counted once. A required
                competency is worth 3 points, a preferred one 2, and one that can be learned on the job 1. Each skill
                your resume explicitly demonstrates earns 100%, one supported by project evidence 80%, one mentioned
                only as coursework or theory 50%, and one not found in the resume 0%. A competency earns the average
                of its skills, rounded to one decimal. Your score is the points earned divided by the points
                available.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-2 pr-3 font-semibold">Category</th>
                      <th className="py-2 pr-3 font-semibold">Points each</th>
                      <th className="py-2 pr-3 font-semibold">Competencies</th>
                      <th className="py-2 pr-3 font-semibold">Skills found</th>
                      <th className="py-2 font-semibold">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.levels.map((l) => (
                      <tr key={l.requirement} className="border-b last:border-0">
                        <td className="py-2 pr-3 font-medium">{REQUIREMENT_LABEL[l.requirement]}</td>
                        <td className="py-2 pr-3">{l.weight}</td>
                        <td className="py-2 pr-3">{l.competencies}</td>
                        <td className="py-2 pr-3">
                          {l.found} of {l.skills}
                        </td>
                        <td className="py-2 whitespace-nowrap">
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
              <h3 className="mt-6 text-sm font-bold">The same points by area</h3>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-2 pr-3 font-semibold">Area</th>
                      <th className="py-2 pr-3 font-semibold">Competencies</th>
                      <th className="py-2 pr-3 font-semibold">Skills found</th>
                      <th className="py-2 font-semibold">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdown.areas.map((a) => (
                      <tr key={a.area} className="border-b last:border-0">
                        <td className="py-2 pr-3 font-medium">{AREA_LABEL[a.area]}</td>
                        <td className="py-2 pr-3">{a.competencies}</td>
                        <td className="py-2 pr-3">
                          {a.found} of {a.skills}
                        </td>
                        <td className="py-2 whitespace-nowrap">
                          {a.points} of {a.maxPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}
          {(["required", "preferred", "learnable"] as const).map((requirement) => {
            const level = breakdown?.levels.find((l) => l.requirement === requirement);
            const competencies = breakdown?.competencies.filter((c) => c.requirement === requirement) ?? [];
            if (!level || competencies.length === 0) return null;
            const title =
              requirement === "required"
                ? "Required skills"
                : requirement === "preferred"
                  ? "Preferred skills"
                  : "Skills that can be learned on the job";
            return (
              <Panel key={requirement} title={`${title} · ${level.found} of ${level.skills} found in your resume`}>
                <div className="space-y-5">
                  {competencies.map((c) => (
                    <section key={c.key} aria-label={c.name}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h3 className="min-w-0 font-bold">{c.name}</h3>
                        <Chip>{AREA_LABEL[c.area]}</Chip>
                        <span className="ml-auto whitespace-nowrap text-sm text-muted-foreground">
                          {c.points} of {c.maxPoints} points
                        </span>
                      </div>
                      <ul className="mt-3 space-y-3 border-l-2 pl-4">
                        {[
                          ...c.skills.filter((s) => s.evidence_level !== "not_found"),
                          ...c.skills.filter((s) => s.evidence_level === "not_found"),
                        ].map((s) => (
                          <li key={s.name} className="flex flex-wrap items-start gap-2 text-sm sm:flex-nowrap">
                            {s.evidence_level === "not_found" ? (
                              <X className="mt-0.5 size-4 shrink-0 text-destructive" />
                            ) : (
                              <Check className="mt-0.5 size-4 shrink-0 text-success" />
                            )}
                            <span className="min-w-0 flex-1 basis-40">
                              <span className="font-semibold">{s.name}</span>
                              {s.evidence_level === "not_found" ? null : (
                                <span className="block text-muted-foreground">
                                  {s.resume_section ? <span className="font-medium">{s.resume_section}: </span> : null}
                                  {s.evidence}
                                </span>
                              )}
                            </span>
                            <span className="shrink-0">
                              <Chip
                                tone={
                                  s.evidence_level === "demonstrated"
                                    ? "good"
                                    : s.evidence_level === "project"
                                      ? "default"
                                      : s.evidence_level === "coursework"
                                        ? "warn"
                                        : "bad"
                                }
                              >
                                {EVIDENCE_LABEL[s.evidence_level]}
                              </Chip>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </Panel>
            );
          })}
          <p className="text-sm text-muted-foreground">
            “Not found in resume” means your resume doesn’t mention the skill — not that you don’t have it. If you do,
            add it to your resume, analyze the resume again and run a new match.
          </p>
        </div>
      ) : resumes.length > 0 ? (
        <EmptyState title="No match yet" text="Your score and the evidence for each skill will appear here." />
      ) : null}
    </>
  );
}
