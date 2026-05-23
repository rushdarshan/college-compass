import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { mockColleges, mockCourses, mockCutoffs, mockReviews } from "@/lib/mock-colleges";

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
    // Filter from mock data
    let rows = mockColleges.filter((c) => {
      if (data.q) {
        const q = data.q.toLowerCase();
        if (!c.name.toLowerCase().includes(q) && !c.city.toLowerCase().includes(q) && !c.state.toLowerCase().includes(q)) return false;
      }
      if (data.category && c.category !== data.category) return false;
      if (data.state && c.state !== data.state) return false;
      if (data.type && c.type !== data.type) return false;
      if (data.feesMax && c.fees_max > data.feesMax) return false;
      if (data.ratingMin && c.rating < data.ratingMin) return false;
      return true;
    });

    // Sort
    const sortMap = {
      rating: (a: any, b: any) => b.rating - a.rating,
      fees_low: (a: any, b: any) => a.fees_max - b.fees_max,
      fees_high: (a: any, b: any) => b.fees_max - a.fees_max,
      ranking: (a: any, b: any) => (a.ranking || 999) - (b.ranking || 999),
    } as const;
    rows = rows.sort(sortMap[data.sort]);

    // Paginate
    const from = data.page * data.pageSize;
    const to = from + data.pageSize;
    const paginated = rows.slice(from, to);

    return { rows: paginated, total: rows.length, page: data.page, pageSize: data.pageSize };
  });


export const getCollegeBySlug = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const college = mockColleges.find((c) => c.slug === data.slug);
    if (!college) return null;

    const courses = mockCourses[college.id] ?? [];
    const cutoffs = mockCutoffs[college.id] ?? [];
    const reviews = mockReviews[college.id] ?? [];

    return { college, courses, cutoffs, reviews };
  });



export const getCollegesByIds = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(4) }).parse(d))
  .handler(async ({ data }) => {
    return mockColleges.filter((c) => data.ids.includes(c.id));
  });

export const getFilterOptions = createServerFn({ method: "GET" }).handler(async () => {
  const states = Array.from(new Set(mockColleges.map((c) => c.state))).sort();
  const categories = Array.from(new Set(mockColleges.map((c) => c.category))).sort();
  const types = Array.from(new Set(mockColleges.map((c) => c.type))).sort();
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
    const matches: any[] = [];
    
    for (const college of mockColleges) {
      const cutoffs = mockCutoffs[college.id] ?? [];
      const relevantCutoffs = cutoffs.filter((c) => c.exam === data.exam && c.closing_rank >= data.rank);
      
      for (const cutoff of relevantCutoffs) {
        matches.push({
          branch: cutoff.branch,
          closing_rank: cutoff.closing_rank,
          year: cutoff.year,
          colleges: {
            id: college.id,
            slug: college.slug,
            name: college.name,
            city: college.city,
            state: college.state,
            rating: college.rating,
            fees_max: college.fees_max,
            avg_package: college.avg_package,
            ranking: college.ranking,
            hero_image_url: college.hero_image_url,
          },
        });
      }
    }
    
    return matches.sort((a, b) => a.closing_rank - b.closing_rank).slice(0, 40);
  });

