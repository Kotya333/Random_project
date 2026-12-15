import { NextRequest, NextResponse } from "next/server";
import { fetchCfProblem, parseCfRef } from "@/lib/cf";

export const runtime = "nodejs";

/** GET /api/cf/problem?url=<ссылка или 1921F> — название, рейтинг, теги задачи. */
export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get("url") ?? "";
  const ref = parseCfRef(input);
  if (!ref) {
    return NextResponse.json(
      { error: "Не похоже на ссылку Codeforces. Пример: codeforces.com/problemset/problem/1921/F" },
      { status: 400 }
    );
  }
  try {
    const problem = await fetchCfProblem(ref);
    if (!problem) {
      return NextResponse.json(
        { error: `Задача ${ref.contestId}${ref.index} не найдена в problemset Codeforces` },
        { status: 404 }
      );
    }
    return NextResponse.json(problem);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ошибка Codeforces API";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
