import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listSavedColleges, listComparisons } from "@/lib/user.functions";
import { useAuth } from "@/lib/auth-context";
import { CollegeCard } from "@/components/CollegeCard";

export const Route = createFileRoute("/saved")({
  head: () => ({ meta: [{ title: "Saved — Quill" }] }),
  component: SavedPage,
});

function SavedPage() {
  const { user, loading } = useAuth();
  const collegesFn = useServerFn(listSavedColleges);
  const compsFn = useServerFn(listComparisons);

  const { data: colleges } = useQuery({
    queryKey: ["saved"], queryFn: () => collegesFn(), enabled: !!user,
  });
  const { data: comps } = useQuery({
    queryKey: ["savedComps"], queryFn: () => compsFn(), enabled: !!user,
  });

  if (loading) return <div className="container-page py-20 text-muted-foreground">Loading…</div>;
  if (!user)
    return (
      <div className="container-page py-20 max-w-md">
        <h1 className="font-display text-4xl">Saved items</h1>
        <p className="text-muted-foreground mt-3">Log in to save colleges and comparisons.</p>
        <Link to="/login" className="ember-link mt-4 inline-block">Log in →</Link>
      </div>
    );

  return (
    <div className="container-page py-10">
      <span className="text-xs uppercase tracking-[0.2em] text-ember">Your library</span>
      <h1 className="font-display text-4xl md:text-5xl mt-2">Saved</h1>

      <h2 className="font-display text-2xl mt-10">Colleges</h2>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 mt-4">
        {(colleges ?? []).map((row) => row.colleges && (
          <CollegeCard key={row.colleges.id} college={row.colleges} saved />
        ))}
      </div>
      {colleges?.length === 0 && <p className="text-muted-foreground text-sm mt-2">No saved colleges yet.</p>}

      <h2 className="font-display text-2xl mt-12">Comparisons</h2>
      <div className="space-y-3 mt-4">
        {(comps ?? []).map((c) => (
          <Link key={c.id} to="/compare" search={{ ids: c.college_ids.join(",") }}
            className="block border border-border rounded-lg p-4 bg-card hover:border-ember transition-colors">
            <div className="font-display text-xl">{c.label}</div>
            <div className="text-xs text-muted-foreground mt-1">{c.college_ids.length} colleges · {new Date(c.created_at).toLocaleDateString()}</div>
          </Link>
        ))}
        {comps?.length === 0 && <p className="text-muted-foreground text-sm">No saved comparisons yet.</p>}
      </div>
    </div>
  );
}
