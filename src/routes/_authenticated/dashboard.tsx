import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";

import { PageHeader, Panel, RouteError, RouteNotFound, ScoreRing } from "@/components/app-bits";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  interviewsQuery,
  matchesQuery,
  profileQuery,
  resumesQuery,
  roadmapsQuery,
} from "@/lib/queries";
import { computeProgress } from "@/lib/scoring";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — SkillBridge" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(resumesQuery),
      queryClient.ensureQueryData(matchesQuery),
      queryClient.ensureQueryData(roadmapsQuery),
      queryClient.ensureQueryData(interviewsQuery),
    ]),
  component: Dashboard,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Dashboard() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: resumes } = useSuspenseQuery(resumesQuery);
  const { data: matches } = useSuspenseQuery(matchesQuery);
  const { data: roadmaps } = useSuspenseQuery(roadmapsQuery);
  const { data: interviews } = useSuspenseQuery(interviewsQuery);

  const match = matches[0];
  const roadmap = roadmaps[0];
  const missing = match ? match.result.skills.filter((s) => !s.matched) : [];
  const totalTasks = roadmap ? roadmap.plan.weeks.reduce((n, w) => n + w.tasks.length, 0) : 0;
  const progress = roadmap ? computeProgress(totalTasks, roadmap.completed_tasks.length) : 0;
  const questions = interviews.flatMap((i) => i.items);
  const answered = questions.filter((i) => i.feedback);
  const interviewProgress = computeProgress(questions.length, answered.length);
  const average =
    answered.length > 0
      ? (answered.reduce((n, i) => n + (i.feedback?.score ?? 0), 0) / answered.length).toFixed(1)
      : null;

  const steps = [
    { to: "/resume", label: "Upload and analyze your resume", done: resumes.length > 0 },
    { to: "/match", label: "Match it against a job description", done: matches.length > 0 },
    { to: "/gaps", label: "Review your skill gaps", done: matches.length > 0 },
    { to: "/roadmap", label: "Generate a learning roadmap", done: roadmaps.length > 0 },
    { to: "/interview", label: "Practise a mock interview", done: answered.length > 0 },
  ] as const;
  const next = steps.find((s) => !s.done);
  const name = profile?.display_name.trim();

  return (
    <>
      <PageHeader
        step="Dashboard"
        title={name ? `Welcome, ${name}` : "Welcome to SkillBridge"}
        text={
          profile?.target_role
            ? `Your target role: ${profile.target_role}. Here is where you stand.`
            : "Five steps from your resume to interview-ready."
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Your path">
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li key={s.to}>
                <Link
                  to={s.to}
                  className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-accent"
                >
                  <span
                    className={
                      s.done
                        ? "grid size-6 shrink-0 place-items-center rounded-full bg-success text-primary-foreground"
                        : "grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold text-muted-foreground"
                    }
                  >
                    {s.done ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <span className={s.done ? "text-muted-foreground line-through" : "font-medium"}>
                    {s.label}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          {next ? (
            <Button asChild className="mt-4">
              <Link to={next.to}>
                Next step <ArrowRight />
              </Link>
            </Button>
          ) : null}
        </Panel>

        <Panel title="Latest job match">
          {match ? (
            <div className="flex items-center gap-5">
              <ScoreRing score={match.score} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{match.job_title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {missing.length} missing {missing.length === 1 ? "skill" : "skills"} out of{" "}
                  {match.result.skills.length}
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to="/gaps" search={{ id: match.id }}>
                    See skill gaps
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No job matched yet. Your score will appear here.
            </p>
          )}
        </Panel>

        <Panel title="Learning progress">
          {roadmap ? (
            <>
              <p className="truncate text-sm font-medium">{roadmap.plan.title}</p>
              <Progress value={progress} className="mt-3" aria-label="Roadmap progress" />
              <p className="mt-2 text-sm text-muted-foreground">
                {roadmap.completed_tasks.length} of {totalTasks} tasks done · {progress}%
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No roadmap yet.</p>
          )}
        </Panel>

        <Panel title="Interview practice">
          {average ? (
            <>
              <p className="font-display text-4xl font-extrabold">
                {average}
                <span className="text-lg font-medium text-muted-foreground"> / 10</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">Average score of your evaluated answers</p>
              <Progress value={interviewProgress} className="mt-3" aria-label="Interview progress" />
              <p className="mt-2 text-sm text-muted-foreground">
                {answered.length} of {questions.length} questions answered · {interviewProgress}%
              </p>
            </>
          ) : questions.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              0 of {questions.length} questions answered. No answers evaluated yet.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">No interview started yet.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
