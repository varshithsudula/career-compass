import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import {
  Chip,
  EmptyState,
  HistorySelect,
  PageHeader,
  Panel,
  RouteError,
  RouteNotFound,
} from "@/components/app-bits";
import { Button } from "@/components/ui/button";
import { idSearch, matchesQuery, shortDate } from "@/lib/queries";
import { IMPORTANCE_LABEL } from "@/lib/schemas";

export const Route = createFileRoute("/_authenticated/gaps")({
  validateSearch: idSearch,
  head: () => ({ meta: [{ title: "Skill gap analyzer — SkillBridge" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(matchesQuery),
  component: GapsPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const ORDER = ["critical", "important", "nice_to_have"] as const;

function GapsPage() {
  const { data: matches } = useSuspenseQuery(matchesQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = matches.find((m) => m.id === id) ?? matches[0];

  return (
    <>
      <PageHeader
        step="Module 3"
        title="Skill gap analyzer"
        text="The skills this job wants that your resume doesn't show yet, sorted by how much they matter."
      />
      {!selected ? (
        <EmptyState title="Match a job first" text="Skill gaps come from comparing your resume with a job description.">
          <Button asChild>
            <Link to="/match">Go to job matching</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <HistorySelect
              label="Job"
              value={selected.id}
              options={matches.map((m) => ({ id: m.id, label: `${m.job_title} · ${shortDate(m.created_at)}` }))}
              onChange={(next) => void navigate({ to: ".", search: { id: next } })}
            />
            <Button asChild>
              <Link to="/roadmap">Turn this into a roadmap</Link>
            </Button>
          </div>

          <Panel title="Learn these first">
            {selected.result.learn_first.length === 0 ? (
              <p className="text-sm text-muted-foreground">No missing skills — you cover everything this job lists.</p>
            ) : (
              <ol className="space-y-2">
                {selected.result.learn_first.map((skill, i) => (
                  <li key={skill} className="flex items-center gap-3 text-sm">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-highlight font-display font-bold text-highlight-foreground">
                      {i + 1}
                    </span>
                    <span className="font-medium">{skill}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          {ORDER.map((level) => {
            const skills = selected.result.skills.filter((s) => !s.matched && s.importance === level);
            if (skills.length === 0) return null;
            return (
              <Panel key={level} title={`${IMPORTANCE_LABEL[level]} · ${skills.length} missing`}>
                <ul className="divide-y">
                  {skills.map((s) => (
                    <li key={s.name} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{s.name}</span>
                        <Chip tone={s.kind === "technical" ? "default" : "warn"}>
                          {s.kind === "technical" ? "Technical" : "Soft skill"}
                        </Chip>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{s.advice}</p>
                    </li>
                  ))}
                </ul>
              </Panel>
            );
          })}

          <Panel title="Areas requiring improvement">
            <ul className="space-y-3">
              {selected.result.improvement_areas.map((a) => (
                <li key={a.area} className="text-sm">
                  <p className="font-semibold">{a.area}</p>
                  <p className="text-muted-foreground">{a.why}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </>
  );
}
