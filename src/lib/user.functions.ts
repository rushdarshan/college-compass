import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listSavedColleges = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("saved_colleges")
      .select("created_at, colleges(*)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const toggleSaveCollege = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ collegeId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: existing } = await context.supabase
      .from("saved_colleges").select("college_id").eq("user_id", context.userId).eq("college_id", data.collegeId).maybeSingle();
    if (existing) {
      const { error } = await context.supabase.from("saved_colleges").delete().eq("user_id", context.userId).eq("college_id", data.collegeId);
      if (error) throw new Error(error.message);
      return { saved: false };
    }
    const { error } = await context.supabase.from("saved_colleges").insert({ user_id: context.userId, college_id: data.collegeId });
    if (error) throw new Error(error.message);
    return { saved: true };
  });

export const listSavedCollegeIds = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("saved_colleges").select("college_id");
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => r.college_id);
  });

export const saveComparison = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      label: z.string().trim().min(1).max(80),
      collegeIds: z.array(z.string().uuid()).min(2).max(4),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("saved_comparisons")
      .insert({ user_id: context.userId, label: data.label, college_ids: data.collegeIds });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const listComparisons = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("saved_comparisons").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const submitReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      collegeId: z.string().uuid(),
      rating: z.number().int().min(1).max(5),
      title: z.string().trim().min(3).max(120),
      body: z.string().trim().min(10).max(2000),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("reviews").insert({
      college_id: data.collegeId, user_id: context.userId, rating: data.rating, title: data.title, body: data.body,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
