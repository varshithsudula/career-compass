import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { generateRoadmap } from "@/lib/career.functions";
import { idSearch, matchesQuery, roadmapsQuery, shortDate } from "@/lib/queries";
import { computeProgress } from "@/lib/scoring";

export const Route = createFileRoute("/_authenticated/roadmap")({
  validateSearch: idSearch,
  head: () => ({ meta: [{ title: "Learning roadmap — SkillBridge" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([queryClient.ensureQueryData(matchesQuery), queryClient.ensureQueryData(roadmapsQuery)]),
  component: RoadmapPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const KIND = { course: "Course", docs: "Docs", video: "Video", book: "Book", practice: "Practice" } as const;

function RoadmapPage() {
  const { data: matches } = useSuspenseQuery(matchesQuery);
  const { data: roadmaps } = useSuspenseQuery(roadmapsQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const generate = useServerFn(generateRoadmap);

  const [jobMatchId, setJobMatchId] = useState(matches[0]?.id ?? "");
  const [weeks, setWeeks] = useState(6);

  const create = useMutation({
    mutationFn: async () => {
      const result = await generate({ data: { jobMatchId, weeks } });
      if (!result.ok) throw new Error(result.error);
      return result.id;
    },
    onSuccess: async (newId) => {
      await queryClient.invalidateQueries({ queryKey: ["roadmaps"] });
      toast.success("Your roadmap is ready.");
      void navigate({ to: ".", search: { id: newId } });
    },
    onError: (error) => toast.error(error.message),
  });

  const selected = roadmaps.find((r) => r.id === id) ?? roadmaps[0];

  const toggle = useMutation({
    mutationFn: async (input: { roadmapId: string; completed: string[] }) => {
      const { error } = await supabase
        .from("roadmaps")
        .update({ completed_tasks: input.completed })
        .eq("id", input.roadmapId);
      if (error) throw error;
    },
    onError: () => toast.error("We couldn't save your progress. Please try again."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["roadmaps"] }),
  });

  const totalTasks = selected ? selected.plan.weeks.reduce((n, w) => n + w.tasks.length, 0) : 0;
  const done = selected ? selected.completed_tasks : [];
  const progress = computeProgress(totalTasks, done.length);

  return (
    <>
      <PageHeader
        step="Module 4"
        title="Learning roadmap"
        text="A week-by-week plan to close your skill gaps, with topics, a project and resources. Tick tasks off as you go."
      />

      {matches.length === 0 ? (
        <EmptyState title="Match a job first" text="Your roadmap is built from the skills a job asks for that you're missing.">
          <Button asChild>
            <Link to="/match">Go to job matching</Link>
          </Button>
        </EmptyState>
      ) : (
        <Panel title="Generate a roadmap" className="mb-6">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
            <div className="space-y-1.5">
              <Label htmlFor="job">For this job</Label>
              <select
                id="job"
                value={jobMatchId}
                onChange={(e) => setJobMatchId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                {matches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.job_title} · {shortDate(m.created_at)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="weeks">Length</Label>
              <select
                id="weeks"
                value={weeks}
                onChange={(e) => setWeeks(Number(e.target.value))}
                className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm"
              >
                {[4, 6, 8, 12].map((n) => (
                  <option key={n} value={n}>
                    {n} weeks
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => create.mutate()} disabled={create.isPending}>
              Generate roadmap
            </Button>
            {create.isPending ? <Working text="Planning your weeks — up to a minute." /> : null}
          </div>
        </Panel>
      )}

      {selected ? (
        <div className="space-y-4">
          <HistorySelect
            label="Roadmap"
            value={selected.id}
            options={roadmaps.map((r) => ({ id: r.id, label: `${r.plan.title} · ${shortDate(r.created_at)}` }))}
            onChange={(next) => void navigate({ to: ".", search: { id: next } })}
          />
          <Panel>
            <h2 className="text-2xl font-bold">{selected.plan.title}</h2>
            <Progress value={progress} className="mt-4" aria-label="Roadmap progress" />
            <p className="mt-2 text-sm text-muted-foreground">
              {done.length} of {totalTasks} tasks done · {progress}%
            </p>
          </Panel>

          {selected.plan.weeks.map((week) => (
            <Panel key={week.week}>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Week {week.week}</p>
              <h2 className="mt-1 text-xl font-bold">{week.focus}</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {week.topics.map((t) => (
                  <Chip key={t}>{t}</Chip>
                ))}
              </div>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-sm font-bold">Tasks</h3>
                  <ul className="space-y-2">
                    {week.tasks.map((task, i) => {
                      const key = `${week.week}-${i}`;
                      const checked = done.includes(key);
                      return (
                        <li key={key} className="flex items-start gap-2.5 text-sm">
                          <Checkbox
                            id={`${selected.id}-${key}`}
                            checked={checked}
                            disabled={toggle.isPending}
                            className="mt-0.5"
                            onCheckedChange={() =>
                              toggle.mutate({
                                roadmapId: selected.id,
                                completed: checked ? done.filter((k) => k !== key) : [...done, key],
                              })
                            }
                          />
                          <label
                            htmlFor={`${selected.id}-${key}`}
                            className={checked ? "text-muted-foreground line-through" : ""}
                          >
                            {task}
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                  <h3 className="mb-1 mt-5 text-sm font-bold">Project</h3>
                  <p className="text-sm text-muted-foreground">{week.project}</p>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-bold">Resources</h3>
                  <ul className="space-y-2">
                    {week.resources.map((r) => (
                      <li key={r.title} className="text-sm">
                        <a
                          href={`https://www.google.com/search?q=${encodeURIComponent(`${r.title} ${r.provider}`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-start gap-1.5 font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="mt-0.5 size-3.5 shrink-0" />
                          {r.title}
                        </a>
                        <p className="pl-5 text-xs text-muted-foreground">
                          {KIND[r.kind]} · {r.provider}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      ) : matches.length > 0 ? (
        <EmptyState title="No roadmap yet" text="Your weekly plan will appear here." />
      ) : null}
    </>
  );
}
