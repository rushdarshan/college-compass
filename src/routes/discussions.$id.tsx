import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getQuestion, postAnswer } from "@/lib/qa.functions";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export const Route = createFileRoute("/discussions/$id")({
  head: () => ({ meta: [{ title: "Discussion — Quill" }] }),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const fn = useServerFn(getQuestion);
  const ansFn = useServerFn(postAnswer);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ["question", id], queryFn: () => fn({ data: { id } }) });
  const [body, setBody] = useState("");
  const m = useMutation({
    mutationFn: () => ansFn({ data: { questionId: id, body } }),
    onSuccess: () => { setBody(""); toast.success("Answer posted"); qc.invalidateQueries({ queryKey: ["question", id] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="container-page py-20 text-muted-foreground">Loading…</div>;
  if (!data) throw notFound();
  const { question, answers } = data;

  return (
    <div className="container-page py-10 max-w-3xl">
      <Link to="/discussions" className="ember-link text-sm">← All discussions</Link>
      <h1 className="font-display text-3xl md:text-4xl mt-4 leading-tight">{question.title}</h1>
      <p className="text-muted-foreground mt-3 whitespace-pre-wrap leading-relaxed">{question.body}</p>
      <div className="text-xs text-muted-foreground mt-3">{new Date(question.created_at).toLocaleString()}</div>

      <h2 className="font-display text-2xl mt-12">{answers.length} answer{answers.length === 1 ? "" : "s"}</h2>
      <div className="space-y-4 mt-4">
        {answers.map((a) => (
          <div key={a.id} className="border border-border rounded-lg p-5 bg-card">
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{a.body}</p>
            <div className="text-xs text-muted-foreground mt-3">{new Date(a.created_at).toLocaleString()}</div>
          </div>
        ))}
        {answers.length === 0 && <p className="text-muted-foreground text-sm">Be the first to answer.</p>}
      </div>

      <div className="mt-10">
        {user ? (
          <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-3">
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Write an answer…"
              required minLength={5} maxLength={4000}
              className="w-full px-3 py-2 rounded-md border border-border bg-card text-sm resize-none" />
            <button disabled={m.isPending} className="bg-foreground text-primary-foreground rounded-md px-4 py-2 text-sm hover:bg-ember">Post answer</button>
          </form>
        ) : (
          <Link to="/login" className="ember-link text-sm">Log in to answer →</Link>
        )}
      </div>
    </div>
  );
}
