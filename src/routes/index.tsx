import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, FileText, Map, MessagesSquare, Target, TrendingUp, X } from "lucide-react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { sessionQuery } from "@/lib/queries";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkillBridge — From your resume to interview-ready" },
      {
        name: "description",
        content:
          "Upload your resume, match it against any job, see the skills you're missing, get a weekly learning roadmap and practise mock interviews with AI.",
      },
      { property: "og:title", content: "SkillBridge — From your resume to interview-ready" },
      {
        property: "og:description",
        content: "Resume analysis, job matching, skill gaps, learning roadmaps and mock interviews in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const MODULES = [
  { icon: FileText, title: "Resume analyzer", text: "Upload a PDF. We pull out your languages, projects, experience and soft skills, and write a report." },
  { icon: Target, title: "Job matching", text: "Paste a job description and get a match score with the skills you have and the ones you don't." },
  { icon: TrendingUp, title: "Skill gap analyzer", text: "Missing skills ranked by how much the job cares, with what to learn first." },
  { icon: Map, title: "Learning roadmap", text: "A week-by-week plan with topics, projects and resources. Tick tasks off as you go." },
  { icon: MessagesSquare, title: "Mock interview", text: "Role-specific questions, typed answers, and a score with feedback on every one." },
] as const;

function Landing() {
  const { data: session } = useQuery(sessionQuery);
  const cta = session ? { to: "/dashboard", label: "Open dashboard" } as const : { to: "/auth", label: "Get started free" } as const;

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-8">
        <Brand />
        <Button asChild variant={session ? "default" : "outline"}>
          <Link to={session ? "/dashboard" : "/auth"}>{session ? "Dashboard" : "Sign in"}</Link>
        </Button>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:pt-20">
          <div>
            <p className="inline-flex rounded-full bg-highlight px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-highlight-foreground">
              AI career intelligence
            </p>
            <h1 className="mt-5 text-5xl font-extrabold leading-[1.02] sm:text-6xl lg:text-7xl">
              Know exactly what stands between you and <span className="text-primary">the job.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              SkillBridge reads your resume, compares it with the role you want, and turns the gaps into a weekly plan —
              whether it's your first job or your next one.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-7 text-base">
                <Link to={cta.to}>
                  {cta.label} <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost" className="h-12 text-base">
                <a href="#how">See how it works</a>
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl bg-ink p-6 text-ink-foreground shadow-[var(--shadow-elegant)] sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-[0.18em] opacity-60">Match score</p>
                <span className="rounded-full border border-ink-foreground/25 px-2 py-0.5 text-xs">
                  Example, not real data
                </span>
              </div>
              <p className="mt-1 font-display text-lg font-bold">Junior Backend Developer</p>
              <div className="mt-6 flex items-end gap-3">
                <span className="font-display text-8xl font-extrabold leading-none text-highlight">72</span>
                <span className="pb-2 text-xl opacity-60">/ 100</span>
              </div>
              <div className="mt-6 h-2 overflow-hidden rounded-full bg-ink-foreground/15">
                <div className="h-full w-[72%] rounded-full bg-highlight" />
              </div>
              <ul className="mt-6 space-y-2.5 text-sm">
                {[
                  ["Python", true],
                  ["REST APIs", true],
                  ["SQL", true],
                  ["Docker", false],
                  ["AWS", false],
                ].map(([skill, ok]) => (
                  <li key={String(skill)} className="flex items-center gap-2.5">
                    {ok ? <Check className="size-4 text-highlight" /> : <X className="size-4 opacity-50" />}
                    <span className={ok ? "" : "opacity-60"}>{skill}</span>
                    {ok ? null : <span className="ml-auto rounded-full border border-ink-foreground/25 px-2 py-0.5 text-xs">Learn next</span>}
                  </li>
                ))}
              </ul>
            </div>
            <div className="absolute -bottom-6 -left-4 hidden rounded-2xl border bg-card p-4 text-sm shadow-lg sm:block">
              <p className="text-xs text-muted-foreground">Example</p>
              <p className="font-semibold">Week 1 · Docker basics</p>
              <p className="text-muted-foreground">3 of 4 tasks done</p>
            </div>
          </div>
        </section>

        <section id="how" className="border-y bg-card">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
            <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Five steps, one continuous path.</h2>
            <ol className="mt-10 grid gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-2 lg:grid-cols-5">
              {MODULES.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="bg-card p-6">
                  <div className="flex items-center justify-between">
                    <Icon className="size-6 text-primary" />
                    <span className="font-display text-3xl font-extrabold text-muted-foreground/40">0{i + 1}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border bg-card p-8">
              <h2 className="text-2xl font-bold">Students and fresh graduates</h2>
              <p className="mt-3 text-muted-foreground">
                See how your projects and coursework read to a recruiter, find the skills entry-level roles expect, and
                practise interviews before placement season.
              </p>
            </div>
            <div className="rounded-3xl border bg-card p-8">
              <h2 className="text-2xl font-bold">Working professionals</h2>
              <p className="mt-3 text-muted-foreground">
                Switching roles or moving up? Measure your experience against the job you want and get a focused plan
                that fits around work.
              </p>
            </div>
          </div>
          <div className="mt-6 rounded-3xl bg-primary p-8 text-primary-foreground sm:p-12">
            <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">Start with the resume you already have.</h2>
            <Button asChild size="lg" variant="secondary" className="mt-6 h-12 px-7 text-base">
              <Link to={cta.to}>
                {cta.label} <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-8">
          <span>© SkillBridge</span>
          <span>AI feedback is guidance, not a hiring decision.</span>
        </div>
      </footer>
    </div>
  );
}
