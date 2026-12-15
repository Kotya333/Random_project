import { NextRequest, NextResponse } from "next/server";
import { fetchCfUser } from "@/lib/cf";

export const runtime = "nodejs";

/** GET /api/cf/user?handle=... — профиль хэндла на Codeforces. */
export async function GET(req: NextRequest) {
  const handle = (req.nextUrl.searchParams.get("handle") ?? "").trim();
  if (!handle) {
    return NextResponse.json({ error: "Укажи handle" }, { status: 400 });
  }
  try {
    const user = await fetchCfUser(handle);
    return NextResponse.json(user);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Ошибка Codeforces API";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
