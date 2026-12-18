import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Upload } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { analyzeResume } from "@/lib/career.functions";
import { extractFileText } from "@/lib/pdf-text";
import { idSearch, resumesQuery, shortDate } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/resume")({
  validateSearch: idSearch,
  head: () => ({ meta: [{ title: "Resume analyzer — SkillBridge" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(resumesQuery),
  component: ResumePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const LEVEL = { student: "Student", entry: "Entry level", mid: "Mid level", senior: "Senior" } as const;

function ResumePage() {
  const { data: resumes } = useSuspenseQuery(resumesQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const analyze = useServerFn(analyzeResume);

  const [file, setFile] = useState<File | null>(null);
  const [pasted, setPasted] = useState("");
  const [usePaste, setUsePaste] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      let text = pasted.trim();
      let fileName = "Pasted resume";
      if (!usePaste) {
        if (!file) throw new Error("Choose your resume file first.");
        if (file.size > 10 * 1024 * 1024) throw new Error("That file is larger than 10 MB.");
        fileName = file.name;
        text = await extractFileText(file);
        if (text.length < 80)
          throw new Error(
            "We couldn't read text from that file. It may be a scanned image — paste the text instead.",
          );
      } else if (text.length < 80) {
        throw new Error("Paste the full text of your resume first.");
      }
      const result = await analyze({ data: { fileName, text: text.slice(0, 60000) } });
      if (!result.ok) throw new Error(result.error);
      return result.id;
    },
    onSuccess: async (newId) => {
      await queryClient.invalidateQueries({ queryKey: ["resumes"] });
      setFile(null);
      setPasted("");
      toast.success("Your resume report is ready.");
      void navigate({ to: ".", search: { id: newId } });
    },
    onError: (error) => toast.error(error.message),
  });

  const selected = resumes.find((r) => r.id === id) ?? resumes[0];
  const a = selected?.analysis;
  const categories = a ? [...new Set(a.technical_skills.map((s) => s.category))] : [];

  return (
    <>
      <PageHeader
        step="Module 1"
        title="Resume analyzer"
        text="Upload your resume as a PDF. We read it, pick out your skills, projects and experience, and write a report."
      />

      <Panel title="Analyze a resume" className="mb-6">
        {usePaste ? (
          <Textarea
            aria-label="Resume text"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="Paste the full text of your resume here"
            rows={8}
          />
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-muted/40 px-4 py-8 text-center hover:border-primary">
            <Upload className="size-6 text-primary" />
            <span className="font-medium">{file ? file.name : "Choose a PDF or text file"}</span>
            <span className="text-xs text-muted-foreground">PDF or .txt, up to 10 MB</span>
            <input
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            Analyze resume
          </Button>
          <Button variant="ghost" onClick={() => setUsePaste((v) => !v)} disabled={mutation.isPending}>
            {usePaste ? "Upload a file instead" : "Paste text instead"}
          </Button>
          {mutation.isPending ? <Working text="Reading your resume — this takes up to a minute." /> : null}
        </div>
      </Panel>

      {!selected || !a ? (
        <EmptyState
          title="No report yet"
          text="Your resume analysis report will appear here once you analyze a resume."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <HistorySelect
              label="Report for"
              value={selected.id}
              options={resumes.map((r) => ({ id: r.id, label: `${r.file_name} · ${shortDate(r.created_at)}` }))}
              onChange={(next) => void navigate({ to: ".", search: { id: next } })}
            />
            <Button asChild>
              <Link to="/match">
                Match against a job <ArrowRight />
              </Link>
            </Button>
          </div>

          <Panel>
            <h2 className="text-2xl font-bold">{a.candidate_name || selected.file_name}</h2>
            {a.headline ? <p className="text-muted-foreground">{a.headline}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip>{LEVEL[a.experience_level]}</Chip>
              {a.years_experience > 0 ? <Chip>{a.years_experience} yrs experience</Chip> : null}
            </div>
            <p className="mt-4 text-sm leading-relaxed">{a.summary}</p>
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Technical skills">
              {a.programming_languages.length > 0 ? (
                <div className="mb-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Programming languages
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {a.programming_languages.map((l) => (
                      <Chip key={l}>{l}</Chip>
                    ))}
                  </div>
                </div>
              ) : null}
              {categories.map((category) => (
                <div key={category} className="mb-4 last:mb-0">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {category}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {a.technical_skills
                      .filter((s) => s.category === category)
                      .map((s) => (
                        <Chip key={s.name}>{s.name}</Chip>
                      ))}
                  </div>
                </div>
              ))}
            </Panel>
            <Panel title="Soft skills">
              <div className="flex flex-wrap gap-1.5">
                {a.soft_skills.map((s) => (
                  <Chip key={s} tone="warn">
                    {s}
                  </Chip>
                ))}
              </div>
              {a.education.length > 0 ? (
                <>
                  <h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Education
                  </h3>
                  <ul className="space-y-1 text-sm">
                    {a.education.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </Panel>
          </div>

          {a.experience.length > 0 ? (
            <Panel title="Experience">
              <ul className="space-y-5">
                {a.experience.map((e, i) => (
                  <li key={i}>
                    <p className="font-semibold">
                      {e.title}
                      {e.company ? <span className="font-normal text-muted-foreground"> · {e.company}</span> : null}
                    </p>
                    {e.duration ? <p className="text-xs text-muted-foreground">{e.duration}</p> : null}
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                      {e.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          {a.projects.length > 0 ? (
            <Panel title="Projects">
              <ul className="grid gap-4 md:grid-cols-2">
                {a.projects.map((p, i) => (
                  <li key={i} className="rounded-xl border p-4">
                    <p className="font-semibold">{p.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.technologies.map((t) => (
                        <Chip key={t}>{t}</Chip>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Strengths">
              <ul className="list-disc space-y-2 pl-5 text-sm">
                {a.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Panel>
            <Panel title="How to improve this resume">
              <ul className="list-disc space-y-2 pl-5 text-sm">
                {a.improvements.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
