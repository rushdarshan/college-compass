import { Outlet, createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listQuestions, askQuestion } from "@/lib/qa.functions";
import { useAuth } from "@/lib/auth-context";
import { MessageSquare, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/discussions")({
  head: () => ({ meta: [{ title: "Discussions — Quill" }, { name: "description", content: "Ask and answer college admission questions." }] }),
  component: Discussions,
});

function Discussions() {
  const { user } = useAuth();
  const fn = useServerFn(listQuestions);
  const askFn = useServerFn(askQuestion);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const { data, refetch } = useQuery({ queryKey: ["questions", q], queryFn: () => fn({ data: { q } }) });
  const m = useMutation({
    mutationFn: () => askFn({ data: { title, body, collegeId: null } }),
    onSuccess: ({ id }) => { toast.success("Posted"); navigate({ to: "/discussions/$id", params: { id } }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="container-page py-10">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-ember">Q&amp;A</span>
          <h1 className="font-display text-4xl md:text-5xl mt-2">Discussions</h1>
        </div>
        {user ? (
          <button onClick={() => setOpen((v) => !v)} className="bg-foreground text-primary-foreground rounded-md px-4 py-2 text-sm flex items-center gap-2 hover:bg-ember">
            <Plus className="size-4" /> Ask question
          </button>
        ) : (
          <Link to="/login" className="text-sm ember-link">Log in to ask →</Link>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); refetch(); }} className="mt-6 max-w-md">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions…"
          className="w-full px-3 py-2 rounded-md border border-border bg-card text-sm" />
      </form>

      {open && user && (
        <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }}
          className="mt-6 border border-border rounded-lg p-5 bg-card space-y-3 max-w-2xl">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Question title"
            className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm" required minLength={8} maxLength={160} />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add details…" rows={4}
            className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm resize-none" required minLength={10} maxLength={4000} />
          <button disabled={m.isPending} className="bg-foreground text-primary-foreground rounded-md px-4 py-2 text-sm hover:bg-ember">Post</button>
        </form>
      )}

      <div className="mt-8 border border-border rounded-lg overflow-hidden">
        {(data ?? []).map((q) => (
          <Link key={q.id} to="/discussions/$id" params={{ id: q.id }}
            className="flex justify-between items-start gap-4 p-5 border-b border-border last:border-0 hover:bg-surface transition-colors">
            <div className="min-w-0">
              <h3 className="font-display text-xl">{q.title}</h3>
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{q.body}</p>
              <div className="text-xs text-muted-foreground mt-2 flex gap-3">
                <span>{new Date(q.created_at).toLocaleDateString()}</span>
                {q.colleges && <span className="text-ember">{q.colleges.name}</span>}
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground shrink-0">
              <MessageSquare className="size-4" /> {q.answers?.[0]?.count ?? 0}
            </div>
          </Link>
        ))}
        {data?.length === 0 && <p className="p-10 text-center text-muted-foreground">No questions yet.</p>}
      </div>

      <Outlet />
    </div>
  );
}
