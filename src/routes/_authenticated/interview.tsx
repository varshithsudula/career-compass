import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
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
  Working,
} from "@/components/app-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { startInterview, submitAnswer } from "@/lib/career.functions";
import { idSearch, interviewsQuery, matchesQuery, profileQuery, shortDate } from "@/lib/queries";
import { RUBRIC, type InterviewItem } from "@/lib/schemas";

export const Route = createFileRoute("/_authenticated/interview")({
  validateSearch: idSearch,
  head: () => ({ meta: [{ title: "Mock interview — SkillBridge" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(interviewsQuery),
      queryClient.ensureQueryData(matchesQuery),
      queryClient.ensureQueryData(profileQuery),
    ]),
  component: InterviewPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const KIND = { technical: "Technical", behavioral: "Behavioral", situational: "Situational" } as const;

function InterviewPage() {
  const { data: interviews } = useSuspenseQuery(interviewsQuery);
  const { data: matches } = useSuspenseQuery(matchesQuery);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const start = useServerFn(startInterview);

  const [role, setRole] = useState(profile?.target_role || matches[0]?.job_title || "");
  const [jobMatchId, setJobMatchId] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (role.trim().length < 2) throw new Error("Enter the role you're interviewing for.");
      const result = await start({ data: { role, jobMatchId: jobMatchId || null } });
      if (!result.ok) throw new Error(result.error);
      return result.id;
    },
    onSuccess: async (newId) => {
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
      void navigate({ to: ".", search: { id: newId } });
    },
    onError: (error) => toast.error(error.message),
  });

  const selected = interviews.find((i) => i.id === id) ?? interviews[0];

  return (
    <>
      <PageHeader
        step="Module 5"
        title="Mock interview"
        text="Get questions written for your role, type your answers, and receive a score with feedback on each one. Each answer is scored on correctness, explanation, problem-solving approach and communication."
      />

      <Panel title="Start a new interview" className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="role">Role</Label>
            <Input
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Data Analyst"
              maxLength={150}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="context">Base it on a job description</Label>
            <select
              id="context"
              value={jobMatchId}
              onChange={(e) => setJobMatchId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
            >
              <option value="">None — general questions for the role</option>
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.job_title} · {shortDate(m.created_at)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={() => create.mutate()} disabled={create.isPending}>
            Generate questions
          </Button>
          {create.isPending ? <Working text="Writing your questions…" /> : null}
        </div>
      </Panel>

      {selected ? (
        <div className="space-y-4">
          <HistorySelect
            label="Interview"
            value={selected.id}
            options={interviews.map((i) => ({ id: i.id, label: `${i.role} · ${shortDate(i.created_at)}` }))}
            onChange={(next) => void navigate({ to: ".", search: { id: next } })}
          />
          <p className="text-sm text-muted-foreground">
            {selected.items.filter((i) => i.feedback).length} of {selected.items.length} questions answered and
            evaluated.
          </p>
          {selected.items.map((item, index) => (
            <QuestionCard key={`${selected.id}-${index}`} interviewId={selected.id} index={index} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState title="No interview yet" text="Your questions and feedback will appear here." />
      )}
    </>
  );
}

function FeedbackList({ title, tone, items }: { title: string; tone: string; items: string[] }) {
  return (
    <div>
      <h3 className={`mb-1 text-sm font-bold ${tone}`}>{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None noted.</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {items.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuestionCard({ interviewId, index, item }: { interviewId: string; index: number; item: InterviewItem }) {
  const queryClient = useQueryClient();
  const submit = useServerFn(submitAnswer);
  const [answer, setAnswer] = useState(item.answer ?? "");
  const [editing, setEditing] = useState(item.feedback === null);

  const evaluate = useMutation({
    mutationFn: async () => {
      if (answer.trim().length < 10) throw new Error("Write a longer answer first.");
      const result = await submit({ data: { interviewId, index, answer } });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
      setEditing(false);
    },
    onError: (error) => toast.error(error.message),
  });

  const f = item.feedback;

  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">Question {index + 1}</span>
        <Chip>{KIND[item.kind]}</Chip>
      </div>
      <h2 className="mt-2 text-lg font-bold">{item.question}</h2>

      {editing ? (
        <>
          <Textarea
            aria-label={`Your answer to question ${index + 1}`}
            className="mt-4"
            rows={6}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Type your answer"
            maxLength={6000}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={() => evaluate.mutate()} disabled={evaluate.isPending}>
              Get feedback
            </Button>
            {evaluate.isPending ? <Working text="Evaluating your answer…" /> : null}
          </div>
        </>
      ) : (
        <p className="mt-4 whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm">{item.answer}</p>
      )}

      {f && !editing ? (
        <div className="mt-5 space-y-4 border-t pt-5">
          <div className="flex items-center gap-4">
            <p className="shrink-0 whitespace-nowrap font-display text-4xl font-extrabold">
              {f.score}
              <span className="text-base font-medium text-muted-foreground"> / 10</span>
            </p>
            <p className="text-sm">{f.verdict}</p>
          </div>
          {f.rubric ? (
            <div>
              <h3 className="mb-2 text-sm font-bold">Rubric</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {RUBRIC.map(({ key, label }) => {
                  const c = f.rubric?.[key];
                  if (!c) return null;
                  const value = Math.max(0, Math.min(10, c.score));
                  return (
                    <li key={key} className="rounded-xl border p-3">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold">{label}</span>
                        <span className="font-display font-bold">{value} / 10</span>
                      </div>
                      <Progress value={value * 10} className="mt-2 h-1.5" aria-label={`${label} score`} />
                      <p className="mt-2 text-xs text-muted-foreground">{c.comment}</p>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                The overall score is the average of these four.
              </p>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              This answer was evaluated before the four-part rubric was added. Choose Try again to get a rubric score.
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            <FeedbackList title="Strengths" tone="text-success" items={f.strengths} />
            <FeedbackList title="Weaknesses" tone="text-destructive" items={f.weaknesses} />
            <FeedbackList
              title="Suggestions"
              tone="text-warning"
              items={f.suggestions.length > 0 ? f.suggestions : f.improvements}
            />
          </div>
          <div>
            <h3 className="mb-1 text-sm font-bold">A stronger answer</h3>
            <p className="text-sm text-muted-foreground">{f.better_answer}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            Try again
          </Button>
        </div>
      ) : null}
    </Panel>
  );
}
