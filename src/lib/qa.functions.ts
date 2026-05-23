import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type MockQuestion = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  college_id: string | null;
  colleges?: { name: string; slug: string } | null;
  answers: { count: number }[];
};

const mockQuestions: MockQuestion[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "IIT Delhi or IIT Bombay for CS?",
    body: "I am targeting software roles and startups. Which campus gives the better mix of placements, peer group, and internship access?",
    created_at: "2026-05-19T10:30:00.000Z",
    college_id: "550e8400-e29b-41d4-a716-446655440001",
    colleges: { name: "IIT Delhi", slug: "iit-delhi" },
    answers: [{ count: 2 }],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    title: "Is IIT Madras strong for research-heavy engineering?",
    body: "I want a program where I can spend time in labs and research groups, not just placements. Does IIT Madras fit that kind of profile?",
    created_at: "2026-05-18T09:15:00.000Z",
    college_id: "550e8400-e29b-41d4-a716-446655440004",
    colleges: { name: "IIT Madras", slug: "iit-madras" },
    answers: [{ count: 3 }],
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    title: "BITS Pilani worth it over an older NIT?",
    body: "I keep hearing BITS has a strong peer culture and flexible academics. Is it worth paying the higher fees compared to a top NIT?",
    created_at: "2026-05-17T14:45:00.000Z",
    college_id: "550e8400-e29b-41d4-a716-446655440009",
    colleges: { name: "BITS Pilani", slug: "bits-pilani" },
    answers: [{ count: 1 }],
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    title: "How is VIT for students who want a lot of placement options?",
    body: "I am mainly looking for a large pool of recruiters and decent campus infrastructure. Is VIT a practical choice for that?",
    created_at: "2026-05-16T11:05:00.000Z",
    college_id: "550e8400-e29b-41d4-a716-446655440010",
    colleges: { name: "VIT Vellore", slug: "vit-vellore" },
    answers: [{ count: 2 }],
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    title: "What should I look at first when comparing colleges?",
    body: "I am new to the process and keep getting overwhelmed by fees, rankings, cutoffs, and placements. What matters most in the first pass?",
    created_at: "2026-05-15T08:00:00.000Z",
    college_id: null,
    colleges: null,
    answers: [{ count: 4 }],
  },
];

const mockAnswers: Record<string, { id: string; body: string; created_at: string }[]> = {
  "11111111-1111-4111-8111-111111111111": [
    {
      id: "a1111111-1111-4111-8111-111111111111",
      body: "If you want a slightly more startup-oriented crowd and a broad alumni network, IIT Bombay edges it for many students. If you are closer to Delhi and want strong recruiting with less relocation friction, IIT Delhi is also excellent.",
      created_at: "2026-05-19T12:00:00.000Z",
    },
    {
      id: "a1111111-1111-4111-8111-111111111112",
      body: "Either is a top-tier choice. I would weigh city preference, hostel life, and branch-specific interest more than tiny placement differences.",
      created_at: "2026-05-19T12:45:00.000Z",
    },
  ],
  "22222222-2222-4222-8222-222222222222": [
    {
      id: "a2222222-2222-4222-8222-222222222221",
      body: "Yes. IIT Madras is one of the stronger choices if you care about labs, research groups, and a serious academic environment.",
      created_at: "2026-05-18T10:20:00.000Z",
    },
    {
      id: "a2222222-2222-4222-8222-222222222222",
      body: "The campus also has a good reputation for interdisciplinary work, so it fits students who want more than a pure placement track.",
      created_at: "2026-05-18T10:35:00.000Z",
    },
    {
      id: "a2222222-2222-4222-8222-222222222223",
      body: "If research is the priority, IIT Madras should stay high on your list.",
      created_at: "2026-05-18T11:05:00.000Z",
    },
  ],
  "33333333-3333-4333-8333-333333333333": [
    {
      id: "a3333333-3333-4333-8333-333333333331",
      body: "For many engineering students, yes. The flexibility, culture, and brand value are the main reasons people stretch for BITS.",
      created_at: "2026-05-17T15:30:00.000Z",
    },
  ],
  "44444444-4444-4444-8444-444444444444": [
    {
      id: "a4444444-4444-4444-8444-444444444441",
      body: "If placement volume matters a lot, VIT is usually attractive because of its scale and recruiter diversity.",
      created_at: "2026-05-16T12:10:00.000Z",
    },
    {
      id: "a4444444-4444-4444-8444-444444444442",
      body: "The tradeoff is that you should compare branch strength and fee expectations carefully before deciding.",
      created_at: "2026-05-16T12:50:00.000Z",
    },
  ],
  "55555555-5555-4555-8555-555555555555": [
    {
      id: "a5555555-5555-4555-8555-555555555551",
      body: "Start with branch fit, placement outcomes, and total cost. Rankings help, but they should not be the only filter.",
      created_at: "2026-05-15T09:00:00.000Z",
    },
    {
      id: "a5555555-5555-4555-8555-555555555552",
      body: "Then check location, campus culture, and whether the college is actually a good match for your exam rank and goals.",
      created_at: "2026-05-15T09:30:00.000Z",
    },
    {
      id: "a5555555-5555-4555-8555-555555555553",
      body: "A quick shortlist based on branch and fees will save a lot of time.",
      created_at: "2026-05-15T10:05:00.000Z",
    },
    {
      id: "a5555555-5555-4555-8555-555555555554",
      body: "Use rankings only after you have ruled out poor branch or budget fits.",
      created_at: "2026-05-15T10:20:00.000Z",
    },
  ],
};

function searchMockQuestions(query: string) {
  const q = query.trim().toLowerCase();
  return mockQuestions.filter((row) => {
    if (!q) return true;
    const collegeName = row.colleges?.name?.toLowerCase() ?? "";
    return row.title.toLowerCase().includes(q) || row.body.toLowerCase().includes(q) || collegeName.includes(q);
  });
}

function getMockQuestion(id: string) {
  return mockQuestions.find((row) => row.id === id) ?? null;
}

function getMockQuestionWithAnswers(id: string) {
  const question = getMockQuestion(id);
  if (!question) return null;
  return { question, answers: mockAnswers[id] ?? [] };
}

export const listQuestions = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ q: z.string().max(120).optional().default("") }).parse(d))
  .handler(async ({ data }) => {
    try {
      let q = supabase
        .from("questions")
        .select("id,title,body,created_at,college_id,colleges(name,slug),answers(count)")
        .order("created_at", { ascending: false })
        .limit(50);
      if (data.q) q = q.or(`title.ilike.%${data.q}%,body.ilike.%${data.q}%`);
      const { data: rows, error } = await q;
      if (error) throw new Error(error.message);
      if (rows && rows.length > 0) return rows;
    } catch {
      // Fall through to mock content below.
    }

    return searchMockQuestions(data.q).map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      created_at: row.created_at,
      college_id: row.college_id,
      colleges: row.colleges,
      answers: row.answers,
    }));
  });

export const getQuestion = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    try {
      const { data: question, error } = await supabase
        .from("questions").select("*, colleges(name,slug)").eq("id", data.id).maybeSingle();
      if (error) throw new Error(error.message);
      if (question) {
        const { data: answers } = await supabase
          .from("answers").select("*").eq("question_id", data.id).order("created_at", { ascending: true });
        return { question, answers: answers ?? [] };
      }
    } catch {
      // Fall through to mock content below.
    }

    return getMockQuestionWithAnswers(data.id);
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
