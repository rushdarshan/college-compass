import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const SearchSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  category: z.string().max(40).optional().default(""),
  state: z.string().max(40).optional().default(""),
  type: z.string().max(40).optional().default(""),
  feesMax: z.number().int().min(0).max(10_000_000).optional(),
  ratingMin: z.number().min(0).max(5).optional(),
  sort: z.enum(["rating", "fees_low", "fees_high", "ranking"]).optional().default("rating"),
  page: z.number().int().min(0).max(200).optional().default(0),
  pageSize: z.number().int().min(1).max(48).optional().default(12),
});

export const searchColleges = createServerFn({ method: "POST" })
  .inputValidator((d) => SearchSchema.parse(d))
  .handler(async ({ data }) => {
    let q = supabase
      .from("colleges")
      .select("id,slug,name,city,state,type,category,fees_min,fees_max,rating,rating_count,ranking,hero_image_url,avg_package", { count: "exact" });

    if (data.q) q = q.or(`name.ilike.%${data.q}%,city.ilike.%${data.q}%,state.ilike.%${data.q}%`);
    if (data.category) q = q.eq("category", data.category);
    if (data.state) q = q.eq("state", data.state);
    if (data.type) q = q.eq("type", data.type);
    if (data.feesMax) q = q.lte("fees_max", data.feesMax);
    if (data.ratingMin) q = q.gte("rating", data.ratingMin);

    const sortMap = {
      rating: { col: "rating", asc: false },
      fees_low: { col: "fees_max", asc: true },
      fees_high: { col: "fees_max", asc: false },
      ranking: { col: "ranking", asc: true },
    } as const;
    const s = sortMap[data.sort];
    q = q.order(s.col, { ascending: s.asc, nullsFirst: false });

    const from = data.page * data.pageSize;
    const to = from + data.pageSize - 1;
    q = q.range(from, to);

    const { data: rows, count, error } = await q;
    if (error) throw new Error(error.message);
    return { rows: rows ?? [], total: count ?? 0, page: data.page, pageSize: data.pageSize };
  });

export const getCollegeBySlug = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const { data: college, error } = await supabase
      .from("colleges").select("*").eq("slug", data.slug).maybeSingle();
    if (error) throw new Error(error.message);
    if (!college) return null;

    const [{ data: courses }, { data: cutoffs }, { data: reviews }] = await Promise.all([
      supabase.from("courses").select("*").eq("college_id", college.id),
      supabase.from("exam_cutoffs").select("*").eq("college_id", college.id).order("closing_rank"),
      supabase.from("reviews").select("id,rating,title,body,created_at,user_id").eq("college_id", college.id).order("created_at", { ascending: false }).limit(20),
    ]);
    return { college, courses: courses ?? [], cutoffs: cutoffs ?? [], reviews: reviews ?? [] };
  });

export const getCollegesByIds = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(4) }).parse(d))
  .handler(async ({ data }) => {
    const { data: rows, error } = await supabase.from("colleges").select("*").in("id", data.ids);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const getFilterOptions = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await supabase.from("colleges").select("state,category,type");
  const states = Array.from(new Set((data ?? []).map((r) => r.state))).sort();
  const categories = Array.from(new Set((data ?? []).map((r) => r.category))).sort();
  const types = Array.from(new Set((data ?? []).map((r) => r.type))).sort();
  return { states, categories, types };
});

export const predictColleges = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      exam: z.string().min(1).max(40),
      rank: z.number().int().min(1).max(10_000_000),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { data: rows, error } = await supabase
      .from("exam_cutoffs")
      .select("branch,closing_rank,year,colleges(id,slug,name,city,state,rating,fees_max,avg_package,ranking,hero_image_url)")
      .eq("exam", data.exam)
      .gte("closing_rank", data.rank)
      .order("closing_rank", { ascending: true })
      .limit(40);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });
