import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up — Quill" }] }),
  component: Signup,
});

function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: {
          data: { display_name: name },
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Account created"); navigate({ to: "/" }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const google = useMutation({
    mutationFn: async () => {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
      if (result.error) throw new Error(result.error.message ?? "Google sign-in failed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="container-page py-20 max-w-md">
      <span className="text-xs uppercase tracking-[0.2em] text-ember">Create account</span>
      <h1 className="font-display text-4xl mt-2">Join Quill</h1>

      <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-3 mt-8">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" maxLength={80}
          className="w-full px-3 py-2.5 rounded-md border border-border bg-card text-sm" />
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
          className="w-full px-3 py-2.5 rounded-md border border-border bg-card text-sm" />
        <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (6+ characters)"
          className="w-full px-3 py-2.5 rounded-md border border-border bg-card text-sm" />
        <button disabled={m.isPending} className="w-full bg-foreground text-primary-foreground rounded-md py-2.5 text-sm hover:bg-ember">
          {m.isPending ? "Creating…" : "Sign up"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
        <div className="flex-1 h-px bg-border" /> or <div className="flex-1 h-px bg-border" />
      </div>

      <button onClick={() => google.mutate()} disabled={google.isPending}
        className="w-full border border-border rounded-md py-2.5 text-sm hover:border-foreground bg-card">
        Continue with Google
      </button>

      <p className="text-sm text-muted-foreground mt-8">
        Already have an account? <Link to="/login" className="ember-link">Log in →</Link>
      </p>
    </div>
  );
}
