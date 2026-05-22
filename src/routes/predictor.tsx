import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { predictColleges } from "@/lib/colleges.functions";
import { Sparkles, Star } from "lucide-react";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/predictor")({
  head: () => ({ meta: [{ title: "Rank Predictor — Quill" }, { name: "description", content: "Enter exam and rank, get predicted college admits." }] }),
  component: PredictorPage,
});

const EXAMS = ["JEE Advanced", "JEE Main", "NEET UG", "CAT", "CLAT"];

function PredictorPage() {
  const [exam, setExam] = useState(EXAMS[0]);
  const [rank, setRank] = useState(5000);
  const fn = useServerFn(predictColleges);
  const m = useMutation({ mutationFn: () => fn({ data: { exam, rank } }) });

  return (
    <div className="container-page py-12">
      <div className="max-w-2xl">
        <span className="text-xs uppercase tracking-[0.2em] text-ember">Predictor</span>
        <h1 className="font-display text-4xl md:text-5xl mt-2">Where will I get in?</h1>
        <p className="text-muted-foreground mt-3">Pick your exam and enter your rank. We match against last year's closing ranks.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }}
        className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 mt-8 max-w-2xl">
        <select value={exam} onChange={(e) => setExam(e.target.value)}
          className="bg-card border border-border rounded-md px-3 py-3 text-sm">
          {EXAMS.map((e) => <option key={e}>{e}</option>)}
        </select>
        <input type="number" min={1} value={rank} onChange={(e) => setRank(Number(e.target.value))}
          placeholder="Your rank"
          className="bg-card border border-border rounded-md px-3 py-3 text-sm" />
        <button className="bg-foreground text-primary-foreground rounded-md px-5 py-3 text-sm hover:bg-ember transition-colors flex items-center gap-2">
          <Sparkles className="size-4" /> Predict
        </button>
      </form>

      {m.isPending && <div className="mt-10 text-muted-foreground">Crunching…</div>}

      {m.data && (
        <div className="mt-10">
          <h2 className="font-display text-2xl mb-5">{m.data.length} possible admits</h2>
          {m.data.length === 0 && <p className="text-muted-foreground">No matches at this rank — try a different exam or higher rank number.</p>}
          <div className="border border-border rounded-lg overflow-hidden">
            {m.data.map((row, i) => {
              const c = row.colleges as { id: string; slug: string; name: string; city: string; state: string; rating: number; fees_max: number; avg_package: number | null; ranking: number | null };
              if (!c) return null;
              return (
                <Link key={`${c.id}-${i}`} to="/colleges/$slug" params={{ slug: c.slug }}
                  className="flex items-center justify-between p-4 border-b border-border last:border-0 hover:bg-surface transition-colors">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-widest text-ember">{row.branch} · closes @ {row.closing_rank.toLocaleString("en-IN")}</div>
                    <div className="font-display text-xl mt-1 truncate">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.city}, {c.state}</div>
                  </div>
                  <div className="text-right text-sm">
                    <div className="flex items-center gap-1 justify-end"><Star className="size-3.5 fill-ember text-ember" />{c.rating}</div>
                    <div className="text-muted-foreground text-xs mt-1">avg {formatINR(c.avg_package)}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
