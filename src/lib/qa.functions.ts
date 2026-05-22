import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listQuestions = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ q: z.string().max(120).optional().default("") }).parse(d))
  .handler(async ({ data }) => {
    let q = supabase
      .from("questions")
      .select("id,title,body,created_at,college_id,colleges(name,slug),answers(count)")
      .order("created_at", { ascending: false })
      .limit(50);
    if (data.q) q = q.or(`title.ilike.%${data.q}%,body.ilike.%${data.q}%`);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const getQuestion = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { data: question, error } = await supabase
      .from("questions").select("*, colleges(name,slug)").eq("id", data.id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!question) return null;
    const { data: answers } = await supabase
      .from("answers").select("*").eq("question_id", data.id).order("created_at", { ascending: true });
    return { question, answers: answers ?? [] };
  });

export const askQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      title: z.string().trim().min(8).max(160),
      body: z.string().trim().min(10).max(4000),
      collegeId: z.string().uuid().nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("questions")
      .insert({ user_id: context.userId, title: data.title, body: data.body, college_id: data.collegeId ?? null })
      .select("id").single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const postAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      questionId: z.string().uuid(),
      body: z.string().trim().min(5).max(4000),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("answers")
      .insert({ question_id: data.questionId, user_id: context.userId, body: data.body });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
