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
  const rows: { label: string; render: (c: Row) => React.ReactNode }[] = [
    { label: "Location", render: (c) => `${c.city}, ${c.state}` },
    { label: "Type", render: (c) => c.type },
    { label: "Category", render: (c) => c.category },
    { label: "NIRF rank", render: (c) => c.ranking ? `#${c.ranking}` : "—" },
    {
      label: "Rating",
      render: (c) => (
        <span className="inline-flex items-center gap-1">
          <Star className="size-3.5 fill-ember text-ember" /> {c.rating} <span className="text-muted-foreground text-xs">({c.rating_count})</span>
        </span>
      ),
    },
    { label: "Total fees", render: (c) => formatRange(c.fees_min, c.fees_max) },
    { label: "Avg package", render: (c) => formatINR(c.avg_package) },
    { label: "Highest package", render: (c) => formatINR(c.highest_package) },
    { label: "Placement rate", render: (c) => c.placement_rate ? `${c.placement_rate}%` : "—" },
    { label: "Top recruiters", render: (c) => (c.top_recruiters ?? []).slice(0, 3).join(", ") || "—" },
  ];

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

      <div className="overflow-x-auto mt-8 border border-border rounded-lg">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface">
              <th className="p-4 text-left text-xs uppercase tracking-widest text-muted-foreground w-44">Attribute</th>
              {data.map((c) => (
                <th key={c.id} className="p-4 text-left align-top">
                  <div className="aspect-[16/9] bg-surface-2 rounded mb-3 overflow-hidden">
                    {c.hero_image_url && <img src={c.hero_image_url} alt={c.name} className="w-full h-full object-cover" />}
                  </div>
                  <Link to="/colleges/$slug" params={{ slug: c.slug }} className="font-display text-xl hover:text-ember">{c.name}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-border">
                <td className="p-4 text-xs uppercase tracking-widest text-muted-foreground">{r.label}</td>
                {data.map((c) => <td key={c.id} className="p-4">{r.render(c)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
