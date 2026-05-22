import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { searchColleges, getFilterOptions } from "@/lib/colleges.functions";
import { listSavedCollegeIds } from "@/lib/user.functions";
import { CollegeCard } from "@/components/CollegeCard";
import { useAuth } from "@/lib/auth-context";
import { Search, X } from "lucide-react";

const SearchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  state: z.string().optional(),
  type: z.string().optional(),
  sort: z.enum(["rating", "fees_low", "fees_high", "ranking"]).optional(),
  ratingMin: z.number().optional(),
  feesMax: z.number().optional(),
  page: z.number().optional(),
});

export const Route = createFileRoute("/colleges")({
  validateSearch: (s) => SearchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Browse Colleges — Quill" },
      { name: "description", content: "Search and filter colleges by category, location, fees, and rating." },
    ],
  }),
  component: CollegesPage,
});

function CollegesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();

  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => setQ(search.q ?? ""), [search.q]);

  const filters = useMemo(() => ({
    q: search.q ?? "",
    category: search.category ?? "",
    state: search.state ?? "",
    type: search.type ?? "",
    sort: search.sort ?? "rating",
    ratingMin: search.ratingMin,
    feesMax: search.feesMax,
    page: search.page ?? 0,
    pageSize: 12,
  }), [search]);

  const searchFn = useServerFn(searchColleges);
  const optsFn = useServerFn(getFilterOptions);
  const savedFn = useServerFn(listSavedCollegeIds);

  const { data: opts, error: optsError } = useQuery({ queryKey: ["filterOpts"], queryFn: () => optsFn(), retry: false });
  const { data, error: searchError, isLoading, isFetching } = useQuery({
    queryKey: ["colleges", filters],
    queryFn: () => searchFn({ data: filters }),
    retry: false,
  });
  const { data: savedIds } = useQuery({
    queryKey: ["savedIds"],
    queryFn: () => savedFn(),
    enabled: !!user,
    retry: false,
  });

  // Compare selection (persisted in localStorage)
  const [compare, setCompare] = useState<string[]>([]);
  useEffect(() => {
    const raw = typeof window !== "undefined" ? localStorage.getItem("compareIds") : null;
    if (raw) try { setCompare(JSON.parse(raw)); } catch {}
  }, []);
  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("compareIds", JSON.stringify(compare));
  }, [compare]);

  const update = (patch: Record<string, unknown>) => {
    navigate({
      to: "/colleges",
      search: (prev: Record<string, unknown>) => ({ ...prev, ...patch, page: patch.page ?? 0 }),
    });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / filters.pageSize)) : 1;

  return (
    <div className="container-page py-10">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-ember">Discover</span>
          <h1 className="font-display text-4xl md:text-5xl mt-2">All Colleges</h1>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); update({ q }); }}
          className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, city, state…"
            className="w-full pl-9 pr-3 h-11 rounded-md bg-card border border-border outline-none focus:border-foreground text-sm" />
        </form>
      </div>

      <div className="grid md:grid-cols-[260px_1fr] gap-8">
        <aside className="space-y-6">
          <FilterGroup
            label="Category"
            value={filters.category}
            options={opts?.categories ?? []}
            onChange={(v) => update({ category: v })} />
          <FilterGroup
            label="State"
            value={filters.state}
            options={opts?.states ?? []}
            onChange={(v) => update({ state: v })} />
          <FilterGroup
            label="Type"
            value={filters.type}
            options={opts?.types ?? []}
            onChange={(v) => update({ type: v })} />
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Min rating</div>
            <input type="range" min={0} max={5} step={0.5}
              value={filters.ratingMin ?? 0}
              onChange={(e) => update({ ratingMin: Number(e.target.value) || undefined })}
              className="w-full accent-[var(--ember)]" />
            <div className="text-xs">{filters.ratingMin ?? 0}★ +</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Max fees (₹)</div>
            <input type="range" min={50000} max={3000000} step={50000}
              value={filters.feesMax ?? 3000000}
              onChange={(e) => update({ feesMax: Number(e.target.value) })}
              className="w-full accent-[var(--ember)]" />
            <div className="text-xs">≤ ₹{((filters.feesMax ?? 3000000) / 100000).toFixed(1)}L</div>
          </div>
          {(filters.category || filters.state || filters.type || filters.ratingMin || filters.feesMax || filters.q) && (
            <button onClick={() => navigate({ to: "/colleges", search: {} })}
              className="text-xs ember-link flex items-center gap-1">
              <X className="size-3" /> Clear filters
            </button>
          )}
        </aside>

        <section>
          <div className="flex items-center justify-between mb-4 text-sm">
            <span className="text-muted-foreground">
              {isLoading ? "Loading…" : `${data?.total ?? 0} colleges`}
            </span>
            <select
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
              className="bg-card border border-border rounded px-2 py-1.5 text-xs">
              <option value="rating">Top rated</option>
              <option value="ranking">NIRF rank</option>
              <option value="fees_low">Fees: low to high</option>
              <option value="fees_high">Fees: high to low</option>
            </select>
          </div>

          {((searchError || optsError) && !isFetching) ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-900">
              <p className="font-semibold mb-2">Unable to load colleges.</p>
              <p>{(searchError ?? optsError)?.message ?? 'Something went wrong while fetching data.'}</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {(data?.rows ?? []).map((c) => (
                <CollegeCard
                  key={c.id}
                  college={c}
                  saved={savedIds?.includes(c.id)}
                  selectable
                  selected={compare.includes(c.id)}
                  onToggleSelect={() => {
                    setCompare((arr) => {
                      if (arr.includes(c.id)) return arr.filter((x) => x !== c.id);
                      if (arr.length >= 4) return arr;
                      return [...arr, c.id];
                    });
                  }}
                />
              ))}
            </div>
          )}

          {data && data.total === 0 && !isFetching && !searchError && !optsError && (
            <div className="text-center py-20 text-muted-foreground">
              <p className="font-display text-2xl">No matches</p>
              <p className="text-sm mt-2">Try clearing some filters.</p>
            </div>
          )}

          {data && data.total > filters.pageSize && (
            <div className="flex items-center justify-center gap-2 mt-10">
              <button disabled={filters.page === 0}
                onClick={() => update({ page: filters.page - 1 })}
                className="px-3 py-1.5 border border-border rounded text-sm disabled:opacity-40">Prev</button>
              <span className="text-sm">{filters.page + 1} / {totalPages}</span>
              <button disabled={filters.page + 1 >= totalPages}
                onClick={() => update({ page: filters.page + 1 })}
                className="px-3 py-1.5 border border-border rounded text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </section>
      </div>

      {compare.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-foreground text-primary-foreground px-5 py-3 rounded-full shadow-lg flex items-center gap-4 text-sm z-40">
          <span>{compare.length} selected for comparison</span>
          <Link to="/compare" search={{ ids: compare.join(",") }} className="bg-ember px-3 py-1 rounded-full text-xs">
            Compare →
          </Link>
          <button onClick={() => setCompare([])} className="text-xs opacity-70 hover:opacity-100">Clear</button>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-widest text-muted-foreground mb-2">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        <button onClick={() => onChange("")}
          className={`text-xs px-2.5 py-1 rounded border ${!value ? "bg-foreground text-primary-foreground border-foreground" : "border-border bg-card"}`}>
          All
        </button>
        {options.map((o) => (
          <button key={o} onClick={() => onChange(o)}
            className={`text-xs px-2.5 py-1 rounded border ${value === o ? "bg-foreground text-primary-foreground border-foreground" : "border-border bg-card hover:border-foreground/40"}`}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
