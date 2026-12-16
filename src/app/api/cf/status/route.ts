import { NextRequest, NextResponse } from "next/server";
import type { ImportedProblem } from "@/lib/cf";

export const runtime = "nodejs";

type CfSubmission = {
  id: number;
  contestId?: number;
  creationTimeSeconds: number;
  verdict?: string;
  problem: {
    contestId?: number;
    index?: string;
    name: string;
    rating?: number;
    tags?: string[];
  };
};

/**
 * GET /api/cf/status?handle=tourist&count=500
 * Принятые (OK) решения пользователя с Codeforces, без дублей
 * (по задаче — первое AC), уже отсортированы от старых к новым.
 */
export async function GET(req: NextRequest) {
  const handle = (req.nextUrl.searchParams.get("handle") ?? "").trim();
  const count = Math.min(
    2000,
    Math.max(50, Number(req.nextUrl.searchParams.get("count") ?? 500) || 500)
  );
  if (!handle) {
    return NextResponse.json({ error: "Укажи хэндл" }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://codeforces.com/api/user.status?handle=${encodeURIComponent(
        handle
      )}&from=1&count=${count}`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) throw new Error(`Codeforces API: HTTP ${res.status}`);
    const data = (await res.json()) as {
      status: "OK" | "FAILED";
      comment?: string;
      result?: CfSubmission[];
    };
    if (data.status !== "OK") {
      return NextResponse.json(
        { error: `Codeforces: ${data.comment ?? "ошибка"}` },
        { status: 404 }
      );
    }

    const subs = (data.result ?? [])
      .filter((s) => s.verdict === "OK" && s.problem?.index)
      .sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds);

    const seen = new Set<string>();
    const problems: ImportedProblem[] = [];
    for (const s of subs) {
      const contestId = s.problem.contestId ?? s.contestId;
      if (!contestId) continue;
      const key = `${contestId}/${s.problem.index}`;
      if (seen.has(key)) continue;
      seen.add(key);
      problems.push({
        contestId,
        index: s.problem.index!,
        name: s.problem.name,
        rating: s.problem.rating ?? null,
        tags: s.problem.tags ?? [],
        url: `https://codeforces.com/problemset/problem/${contestId}/${s.problem.index}`,
        solvedAt: new Date(s.creationTimeSeconds * 1000)
          .toISOString()
          .slice(0, 10),
      });
    }

    // Новые сверху для удобства.
    problems.reverse();
    return NextResponse.json({ handle, problems });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ошибка Codeforces API";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
