import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, GitCompareArrows, Sparkles, MessageSquare } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quill — Find your college" },
      { name: "description", content: "Search 100+ colleges, compare side-by-side, predict admits, and read student reviews." },
      { property: "og:title", content: "Quill — Find your college" },
      { property: "og:description", content: "College discovery without the noise." },
    ],
  }),
  component: Home,
});

function Home() {
  const [q, setQ] = useState("");
  const navigate = Route.useNavigate();
  return (
    <>
      <section className="border-b border-border">
        <div className="container-page py-20 md:py-28 grid md:grid-cols-12 gap-10 items-end">
          <div className="md:col-span-7">
            <span className="text-xs uppercase tracking-[0.25em] text-ember">Vol. 01 · Edition 2026</span>
            <h1 className="font-display text-5xl md:text-7xl leading-[1.02] mt-6">
              Choose where<br /> you grow.
            </h1>
            <p className="mt-6 max-w-lg text-muted-foreground leading-relaxed">
              An editorial-style guide to colleges across India — search by name or city, filter
              by fees and rating, compare placements side by side, and predict your admits.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate({ to: "/colleges", search: { q } });
              }}
              className="mt-8 flex gap-2 max-w-md">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search IIT, AIIMS, Bangalore…"
                  className="w-full pl-9 pr-3 h-11 rounded-md bg-card border border-border focus:border-foreground outline-none text-sm" />
              </div>
              <button className="h-11 px-5 bg-foreground text-primary-foreground rounded-md text-sm hover:bg-ember transition-colors">
                Search
              </button>
            </form>
          </div>
          <div className="md:col-span-5 hidden md:block">
            <div className="border-l-2 border-ember pl-6">
              <p className="font-display text-2xl italic leading-snug">
                "The best decisions come from the right information,<br />not the loudest brochure."
              </p>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mt-4">— The Quill Editorial</p>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16 grid md:grid-cols-4 gap-6">
        {[
          { to: "/colleges", icon: Search, title: "Discover", body: "Browse colleges with rich filters and full-text search." },
          { to: "/compare", icon: GitCompareArrows, title: "Compare", body: "Pit colleges against each other, side-by-side." },
          { to: "/predictor", icon: Sparkles, title: "Predict", body: "Enter your exam rank, see realistic admits." },
          { to: "/discussions", icon: MessageSquare, title: "Discuss", body: "Ask seniors, get answers from real students." },
        ].map((c) => (
          <Link key={c.to} to={c.to} className="group p-6 border border-border rounded-lg bg-card hover:border-ember transition-colors">
            <c.icon className="size-5 text-ember" />
            <h3 className="font-display text-2xl mt-3">{c.title}</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{c.body}</p>
            <span className="ember-link text-xs mt-4 inline-block">Open →</span>
          </Link>
        ))}
      </section>
    </>
  );
}
