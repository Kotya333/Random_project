/**
 * Разбор ссылок и коротких записей Codeforces + запросы к CF API.
 * Все запросы идут через сервер (/api/cf/*), чтобы обходить CORS.
 * CF API может отвечать "failed: limit exceeded" — тогда один повтор
 * через ~2 секунды.
 */

export type CfProblemRef = {
  contestId: number;
  index: string;
};

export type CfProblemInfo = CfProblemRef & {
  name: string;
  rating: number | null;
  tags: string[];
  url: string;
};

/**
 * Принимает:
 *  - https://codeforces.com/problemset/problem/1921/F
 *  - https://codeforces.com/contest/1921/problem/F
 *  - https://codeforces.com/gym/105444/problem/A
 *  - короткую запись 1921F / 1921 F
 */
export function parseCfRef(input: string): CfProblemRef | null {
  const raw = input.trim();
  if (!raw) return null;

  const urlMatch = raw.match(
    /codeforces\.com\/(?:problemset\/problem|contest|gym)\/(\d+)\/(?:problem\/)?([A-Za-z]\d*)/i
  );
  if (urlMatch) {
    return { contestId: Number(urlMatch[1]), index: urlMatch[2].toUpperCase() };
  }

  const shortMatch = raw.match(/^(\d{4,6})\s*[-\s]?\s*([A-Za-z]\d*)$/);
  if (shortMatch) {
    return { contestId: Number(shortMatch[1]), index: shortMatch[2].toUpperCase() };
  }

  return null;
}

/**
 * Нормализация ввода в чистый хэндл: «tourist», «@tourist»,
 * «codeforces.com/profile/tourist» → «tourist».
 */
export function normalizeCfHandle(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  const url = s.match(/codeforces\.com\/(?:profile|user)\/([A-Za-z0-9_-]+)/i);
  if (url) return url[1];
  const plain = s.match(/^@?([A-Za-z0-9_-]{2,40})$/);
  return plain ? plain[1] : null;
}

export function cfProblemUrl(ref: CfProblemRef): string {
  return `https://codeforces.com/problemset/problem/${ref.contestId}/${ref.index}`;
}

type CfEnvelope<T> = {
  status: "OK" | "FAILED";
  comment?: string;
  result?: T;
};

/** Запрос к CF API с одним повтором при rate limit. */
export async function cfApi<T>(url: string, revalidate = 300): Promise<T> {
  let comment = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, { next: { revalidate } });
    if (!res.ok) throw new Error(`Codeforces API: HTTP ${res.status}`);
    const data = (await res.json()) as CfEnvelope<T>;
    if (data.status === "OK" && data.result !== undefined) return data.result;
    comment = String(data.comment ?? "unknown error");
    if (attempt === 0 && /limit/i.test(comment)) {
      await new Promise((r) => setTimeout(r, 2200));
      continue;
    }
    throw new Error(comment);
  }
  throw new Error(comment || "Codeforces API error");
}

/** Память инстанса: problemset.problems тяжёлый (~2 МБ), держим 10 минут. */
let problemsetCache: {
  at: number;
  problems: Map<
    string,
    { contestId: number; index: string; name: string; rating?: number; tags?: string[] }
  >;
} | null = null;
const PROBLEMSET_TTL_MS = 10 * 60 * 1000;

async function fetchProblemset() {
  if (problemsetCache && Date.now() - problemsetCache.at < PROBLEMSET_TTL_MS) {
    return problemsetCache.problems;
  }
  const result = await cfApi<{
    problems: {
      contestId: number;
      index: string;
      name: string;
      rating?: number;
      tags?: string[];
    }[];
  }>("https://codeforces.com/api/problemset.problems", 600);

  const map = new Map<string, { contestId: number; index: string; name: string; rating?: number; tags?: string[] }>();
  for (const p of result.problems) {
    map.set(`${p.contestId}/${p.index}`, p);
  }
  problemsetCache = { at: Date.now(), problems: map };
  return map;
}

export async function fetchCfProblem(ref: CfProblemRef): Promise<CfProblemInfo | null> {
  const problems = await fetchProblemset();
  const p = problems.get(`${ref.contestId}/${ref.index}`);
  if (!p) return null;
  return {
    contestId: p.contestId,
    index: p.index,
    name: p.name,
    rating: p.rating ?? null,
    tags: p.tags ?? [],
    url: cfProblemUrl(ref),
  };
}

export type CfUserInfo = {
  handle: string;
  rating: number | null;
  maxRating: number | null;
  rank: string | null;
  maxRank: string | null;
  contribution: number;
};

export type CfRatingPoint = {
  time: number;
  oldRating: number;
  newRating: number;
};

export async function fetchCfUser(handle: string): Promise<CfUserInfo> {
  const [u] = await cfApi<
    {
      handle: string;
      rating?: number;
      maxRating?: number;
      rank?: string;
      maxRank?: string;
      contribution?: number;
    }[]
  >(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`, 300);
  if (!u) throw new Error("Пользователь не найден");
  return {
    handle: u.handle,
    rating: u.rating ?? null,
    maxRating: u.maxRating ?? null,
    rank: u.rank ?? null,
    maxRank: u.maxRank ?? null,
    contribution: u.contribution ?? 0,
  };
}

export async function fetchCfRatingHistory(handle: string): Promise<CfRatingPoint[]> {
  try {
    const result = await cfApi<
      { time: number; oldRating: number; newRating: number }[]
    >(`https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`, 600);
    return result.map((r) => ({
      time: r.time * 1000,
      oldRating: r.oldRating,
      newRating: r.newRating,
    }));
  } catch (e) {
    // У пользователя ещё нет рейтинговых контестов — это не ошибка.
    if (e instanceof Error && /not found|no rated/i.test(e.message)) return [];
    throw e;
  }
}

/** Задача для импорта из посылок Codeforces (/api/cf/status). */
export type ImportedProblem = {
  contestId: number;
  index: string;
  name: string;
  rating: number | null;
  tags: string[];
  url: string;
  /** YYYY-MM-DD (UTC) */
  solvedAt: string;
};
