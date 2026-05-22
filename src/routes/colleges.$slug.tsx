import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getCollegeBySlug } from "@/lib/colleges.functions";
import { submitReview, listSavedCollegeIds, toggleSaveCollege } from "@/lib/user.functions";
import { useAuth } from "@/lib/auth-context";
import { formatINR, formatRange } from "@/lib/format";
import { Star, MapPin, Bookmark, BookmarkCheck, GraduationCap, Building2, Award } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/colleges/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — Quill` },
      { name: "description", content: "College overview, courses, placements, cutoffs and student reviews." },
    ],
  }),
  component: CollegeDetail,
});

function CollegeDetail() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const fetchFn = useServerFn(getCollegeBySlug);
  const savedFn = useServerFn(listSavedCollegeIds);
  const toggleFn = useServerFn(toggleSaveCollege);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["college", slug],
    queryFn: () => fetchFn({ data: { slug } }),
  });
  const { data: savedIds } = useQuery({
    queryKey: ["savedIds"],
    queryFn: () => savedFn(),
    enabled: !!user,
  });

  const [tab, setTab] = useState<"overview" | "courses" | "placements" | "reviews">("overview");

  const saveM = useMutation({
    mutationFn: () => toggleFn({ data: { collegeId: data!.college.id } }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["savedIds"] });
      toast.success(r.saved ? "Saved" : "Removed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="container-page py-20 text-muted-foreground">Loading…</div>;
  if (!data) throw notFound();

  const { college, courses, cutoffs, reviews } = data;
  const isSaved = savedIds?.includes(college.id);

  return (
    <article>
      <div className="aspect-[16/6] bg-surface-2 overflow-hidden">
        {college.hero_image_url && (
          <img src={college.hero_image_url} alt={college.name} className="w-full h-full object-cover" />
        )}
      </div>

      <div className="container-page py-10">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-ember">{college.category} · {college.type}</div>
            <h1 className="font-display text-4xl md:text-5xl mt-3 leading-tight">{college.name}</h1>
            <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1"><MapPin className="size-3.5" />{college.city}, {college.state}</span>
              <span className="flex items-center gap-1"><Star className="size-3.5 fill-ember text-ember" /><strong className="text-foreground">{college.rating}</strong> ({college.rating_count})</span>
              {college.ranking && <span className="flex items-center gap-1"><Award className="size-3.5" />NIRF #{college.ranking}</span>}
              {college.established && <span>Estd. {college.established}</span>}
              {college.accreditation && <span>{college.accreditation}</span>}
            </div>
          </div>
          {user && (
            <button
              onClick={() => saveM.mutate()}
              className="flex items-center gap-2 border border-border bg-card rounded-md px-4 py-2 text-sm hover:border-ember">
              {isSaved ? <BookmarkCheck className="size-4 text-ember" /> : <Bookmark className="size-4" />}
              {isSaved ? "Saved" : "Save"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8">
          <Stat label="Total fees" value={formatRange(college.fees_min, college.fees_max)} />
          <Stat label="Avg package" value={formatINR(college.avg_package)} />
          <Stat label="Highest package" value={formatINR(college.highest_package)} />
          <Stat label="Placement rate" value={college.placement_rate ? `${college.placement_rate}%` : "—"} />
        </div>

        <div className="mt-10 ink-rule pt-4">
          <div className="flex gap-6 text-sm border-b border-border">
            {(["overview", "courses", "placements", "reviews"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`pb-3 -mb-px border-b-2 capitalize ${tab === t ? "border-ember text-ember" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                {t}
              </button>
            ))}
          </div>

          <div className="py-8">
            {tab === "overview" && (
              <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 prose-quill">
                  <h2 className="font-display text-2xl mb-3">About</h2>
                  <p className="text-muted-foreground leading-relaxed">{college.description}</p>
                  {cutoffs.length > 0 && (
                    <>
                      <h3 className="font-display text-xl mt-8 mb-3">Cutoffs (Closing rank, 2024)</h3>
                      <table className="w-full text-sm border border-border rounded overflow-hidden">
                        <thead className="bg-surface text-xs uppercase tracking-wider">
                          <tr><th className="text-left p-3">Exam</th><th className="text-left p-3">Branch</th><th className="text-right p-3">Closing rank</th></tr>
                        </thead>
                        <tbody>
                          {cutoffs.map((c) => (
                            <tr key={c.id} className="border-t border-border">
                              <td className="p-3">{c.exam}</td>
                              <td className="p-3">{c.branch}</td>
                              <td className="p-3 text-right tabular-nums">{c.closing_rank.toLocaleString("en-IN")}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}
                </div>
                <aside className="space-y-3 text-sm">
                  <Detail icon={Building2} label="Type" value={college.type} />
                  <Detail icon={GraduationCap} label="Category" value={college.category} />
                  <Detail icon={Award} label="Accreditation" value={college.accreditation || "—"} />
                </aside>
              </div>
            )}

            {tab === "courses" && (
              <div className="grid sm:grid-cols-2 gap-4">
                {courses.map((c) => (
                  <div key={c.id} className="p-5 border border-border rounded-lg bg-card">
                    <h3 className="font-display text-xl">{c.name}</h3>
                    <div className="flex justify-between text-sm mt-3 text-muted-foreground">
                      <span>{c.duration}</span>
                      <span>{c.seats} seats</span>
                    </div>
                    <div className="mt-3 text-ember">{formatINR(c.fees)}</div>
                  </div>
                ))}
                {courses.length === 0 && <p className="text-muted-foreground">No course data yet.</p>}
              </div>
            )}

            {tab === "placements" && (
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <h2 className="font-display text-2xl mb-4">Placement summary</h2>
                  <dl className="space-y-3 text-sm">
                    <Row label="Average package" value={formatINR(college.avg_package)} />
                    <Row label="Highest package" value={formatINR(college.highest_package)} />
                    <Row label="Placement rate" value={college.placement_rate ? `${college.placement_rate}%` : "—"} />
                  </dl>
                </div>
                <div>
                  <h3 className="font-display text-xl mb-3">Top recruiters</h3>
                  <div className="flex flex-wrap gap-2">
                    {(college.top_recruiters ?? []).map((r: string) => (
                      <span key={r} className="text-xs border border-border bg-card rounded px-3 py-1.5">{r}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "reviews" && (
              <div className="grid md:grid-cols-[1fr_320px] gap-8">
                <div className="space-y-5">
                  {reviews.map((r) => (
                    <div key={r.id} className="border border-border rounded-lg p-5 bg-card">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="flex items-center gap-1"><Star className="size-3.5 fill-ember text-ember" /> {r.rating}</span>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground text-xs">{new Date(r.created_at).toLocaleDateString()}</span>
                      </div>
                      <h3 className="font-display text-lg mt-2">{r.title}</h3>
                      <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{r.body}</p>
                    </div>
                  ))}
                  {reviews.length === 0 && <p className="text-muted-foreground">No reviews yet — be the first.</p>}
                </div>
                <ReviewForm collegeId={college.id} onSubmitted={() => qc.invalidateQueries({ queryKey: ["college", slug] })} />
              </div>
            )}
          </div>
        </div>

        <div className="mt-12">
          <Link to="/colleges" className="ember-link text-sm">← Back to all colleges</Link>
        </div>
      </div>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-border rounded-lg p-4 bg-card">
      <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="font-display text-2xl mt-1">{value}</div>
    </div>
  );
}

function Detail({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 border-b border-border pb-3">
      <Icon className="size-4 mt-0.5 text-muted-foreground" />
      <div>
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</div>
        <div>{value}</div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-display text-lg">{value}</dd>
    </div>
  );
}

function ReviewForm({ collegeId, onSubmitted }: { collegeId: string; onSubmitted: () => void }) {
  const { user } = useAuth();
  const submit = useServerFn(submitReview);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const m = useMutation({
    mutationFn: () => submit({ data: { collegeId, rating, title, body } }),
    onSuccess: () => { setTitle(""); setBody(""); onSubmitted(); toast.success("Review posted"); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (!user)
    return (
      <div className="border border-border rounded-lg p-5 bg-card text-sm">
        <p className="text-muted-foreground">Want to share your experience?</p>
        <Link to="/login" className="ember-link mt-2 inline-block">Log in to write a review →</Link>
      </div>
    );
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); m.mutate(); }}
      className="border border-border rounded-lg p-5 bg-card space-y-3 h-fit sticky top-24">
      <h3 className="font-display text-xl">Write a review</h3>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)}>
            <Star className={`size-5 ${n <= rating ? "fill-ember text-ember" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title"
        className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm" required minLength={3} maxLength={120} />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Share your experience…" rows={4}
        className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm resize-none" required minLength={10} maxLength={2000} />
      <button disabled={m.isPending} className="w-full bg-foreground text-primary-foreground rounded-md py-2 text-sm hover:bg-ember transition-colors">
        {m.isPending ? "Posting…" : "Post review"}
      </button>
    </form>
  );
}
