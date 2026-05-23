import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getCollegesByIds } from "@/lib/colleges.functions";
import { saveComparison } from "@/lib/user.functions";
import { useAuth } from "@/lib/auth-context";
import { formatINR, formatRange } from "@/lib/format";
import { Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/compare")({
  validateSearch: (s) => z.object({ ids: z.string().optional() }).parse(s),
  head: () => ({ meta: [{ title: "Compare Colleges — Quill" }, { name: "description", content: "Side-by-side comparison of fees, placements, ratings, and location." }] }),
  component: ComparePage,
});

function ComparePage() {
  const { ids } = Route.useSearch();
  const { user } = useAuth();
  const idArr = (ids ?? "").split(",").filter(Boolean);
  const fetchFn = useServerFn(getCollegesByIds);
  const saveFn = useServerFn(saveComparison);

  const { data, isLoading } = useQuery({
    queryKey: ["compare", idArr],
    queryFn: () => fetchFn({ data: { ids: idArr } }),
    enabled: idArr.length >= 2,
  });
  const [label, setLabel] = useState("My comparison");
  const m = useMutation({
    mutationFn: () => saveFn({ data: { label, collegeIds: idArr } }),
    onSuccess: () => toast.success("Saved"),
    onError: (e: Error) => toast.error(e.message),
  });

  if (idArr.length < 2)
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-display text-4xl">Compare colleges</h1>
        <p className="text-muted-foreground mt-3 max-w-md mx-auto">
          Pick 2–4 colleges from the listings page using the "Compare" button on each card.
        </p>
        <Link to="/colleges" className="ember-link mt-6 inline-block">Browse colleges →</Link>
      </div>
    );

  if (isLoading) return <div className="container-page py-20 text-muted-foreground">Loading…</div>;
  if (!data) return null;

  type Row = NonNullable<typeof data>[number];
  const compareColleges = data as Array<Row & {
    ranking?: number | null;
    placement_rate?: number | null;
    fees_max?: number | null;
    highest_package?: number | null;
  }>;

  const rows: Array<{
    label: string;
    render: (c: Row) => React.ReactNode;
    winner?: {
      mode: "min" | "max";
      score: (c: Row) => number | null | undefined;
    };
  }> = [
    { label: "Location", render: (c) => `${c.city}, ${c.state}` },
    { label: "Type", render: (c) => c.type },
    { label: "Category", render: (c) => c.category },
    { label: "NIRF rank", render: (c) => (c.ranking ? `#${c.ranking}` : "—"), winner: { mode: "min", score: (c) => c.ranking } },
    {
      label: "Rating",
      render: (c) => (
        <span className="inline-flex items-center gap-1">
          <Star className="size-3.5 fill-ember text-ember" /> {c.rating} <span className="text-muted-foreground text-xs">({c.rating_count})</span>
        </span>
      ),
    },
    { label: "Total fees", render: (c) => formatRange(c.fees_min, c.fees_max), winner: { mode: "min", score: (c) => c.fees_max } },
    { label: "Avg package", render: (c) => formatINR(c.avg_package), winner: { mode: "max", score: (c) => c.avg_package } },
    { label: "Highest package", render: (c) => formatINR(c.highest_package), winner: { mode: "max", score: (c) => c.highest_package } },
    { label: "Placement rate", render: (c) => (c.placement_rate ? `${c.placement_rate}%` : "—"), winner: { mode: "max", score: (c) => c.placement_rate } },
    { label: "Top recruiters", render: (c) => (c.top_recruiters ?? []).slice(0, 3).join(", ") || "—" },
  ];
  const summary = buildCompareSummary(compareColleges);

  return (
    <div className="container-page py-10">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-ember">Side-by-side</span>
          <h1 className="font-display text-4xl md:text-5xl mt-2">Compare</h1>
        </div>
        {user && (
          <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="flex gap-2">
            <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80}
              className="px-3 py-2 rounded-md border border-border bg-card text-sm" />
            <button disabled={m.isPending} className="bg-foreground text-primary-foreground rounded-md px-4 py-2 text-sm hover:bg-ember">
              {m.isPending ? "Saving…" : "Save comparison"}
            </button>
          </form>
        )}
      </div>

      {summary.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-3">
          {summary.map((item) => (
            <div key={item.label} className="rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground shadow-xs">
              <span className="text-muted-foreground">{item.label}:</span> <span className="font-medium">{item.value}</span>
            </div>
          ))}
        </div>
      )}

      <div className="overflow-x-auto mt-8 border border-border rounded-lg">
        <table className="w-full min-w-[56rem] table-fixed text-sm">
          <thead>
            <tr className="bg-surface">
              <th className="p-4 text-left text-xs uppercase tracking-widest text-muted-foreground w-44">Attribute</th>
              {compareColleges.map((c) => (
                <th key={c.id} className="p-4 text-left align-top w-[18rem]">
                  <div className="aspect-[16/9] w-full bg-surface-2 rounded mb-3 overflow-hidden">
                    {c.hero_image_url && <img src={c.hero_image_url} alt={c.name} className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link to="/colleges/$slug" params={{ slug: c.slug }} className="font-display text-xl hover:text-ember">{c.name}</Link>
                    {summary.some((item) => item.value === c.name) && (
                      <span className="rounded-full bg-ember/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-ember">
                        Leader
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const bestIndex = r.winner ? getWinnerIndex(compareColleges, r.winner.mode, r.winner.score) : -1;

              return (
                <tr key={r.label} className="border-t border-border">
                  <td className="p-4 text-xs uppercase tracking-widest text-muted-foreground">{r.label}</td>
                  {compareColleges.map((c, index) => (
                    <td key={c.id} className="p-4 align-top">
                      {bestIndex === index ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-ember/10 px-3 py-1 font-medium text-ember">
                          <span className="text-[10px] uppercase tracking-widest">Best</span>
                          <span>{r.render(c)}</span>
                        </span>
                      ) : (
                        r.render(c)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type CompareSummaryItem = {
  label: string;
  value: string;
};

function buildCompareSummary(colleges: Array<{ name: string; ranking?: number | null; placement_rate?: number | null; fees_max?: number | null; highest_package?: number | null }>) {
  const summary: CompareSummaryItem[] = [];

  const topRanked = pickWinner(colleges, "min", (college) => college.ranking);
  const bestPlacements = pickWinner(colleges, "max", (college) => college.placement_rate);
  const lowestFee = pickWinner(colleges, "min", (college) => college.fees_max);
  const highestPackage = pickWinner(colleges, "max", (college) => college.highest_package);

  if (topRanked) summary.push({ label: "Top ranked", value: topRanked.name });
  if (bestPlacements) summary.push({ label: "Best placements", value: bestPlacements.name });
  if (lowestFee) summary.push({ label: "Lowest fee", value: lowestFee.name });
  if (highestPackage) summary.push({ label: "Highest package", value: highestPackage.name });

  return summary;
}

function getWinnerIndex<T>(items: T[], mode: "min" | "max", score: (item: T) => number | null | undefined) {
  let bestIndex = -1;
  let bestScore: number | undefined;

  items.forEach((item, index) => {
    const current = score(item);
    if (current === null || current === undefined) return;
    if (bestIndex === -1) {
      bestIndex = index;
      bestScore = current;
      return;
    }

    if (mode === "min" ? current < (bestScore ?? current) : current > (bestScore ?? current)) {
      bestIndex = index;
      bestScore = current;
    }
  });

  return bestIndex;
}

function pickWinner<T extends { name: string }>(
  items: T[],
  mode: "min" | "max",
  score: (item: T) => number | null | undefined,
) {
  const winnerIndex = getWinnerIndex(items, mode, score);
  return winnerIndex >= 0 ? items[winnerIndex] : null;
}
