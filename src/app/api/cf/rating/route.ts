import { NextRequest, NextResponse } from "next/server";
import { fetchCfRatingHistory } from "@/lib/cf";

export const runtime = "nodejs";

/** GET /api/cf/rating?handle=... — история рейтинга для графика. */
export async function GET(req: NextRequest) {
  const handle = (req.nextUrl.searchParams.get("handle") ?? "").trim();
  if (!handle) {
    return NextResponse.json({ error: "Укажи handle" }, { status: 400 });
  }
  try {
    const history = await fetchCfRatingHistory(handle);
    return NextResponse.json({ history });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ошибка Codeforces API";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
