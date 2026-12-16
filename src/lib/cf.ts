/**
 * Разбор ссылок и коротких записей Codeforces + запросы к CF API.
 * Все запросы идут через сервер (/api/cf/*), чтобы обходить CORS.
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

export function cfProblemUrl(ref: CfProblemRef): string {
  return `https://codeforces.com/problemset/problem/${ref.contestId}/${ref.index}`;
}

type CfApiResult<T> = {
  status: "OK" | "FAILED";
  comment?: string;
  result?: T;
};

type CfProblem = {
  contestId: number;
  problemsetName?: string;
  index: string;
  name: string;
  type: string;
  rating?: number;
  tags?: string[];
};

/** Память инстанса: problemset.problems тяжёлый (~2 МБ), держим 10 минут. */
let problemsetCache: { at: number; problems: Map<string, CfProblem> } | null = null;
const PROBLEMSET_TTL_MS = 10 * 60 * 1000;

async function fetchProblemset(): Promise<Map<string, CfProblem>> {
  if (problemsetCache && Date.now() - problemsetCache.at < PROBLEMSET_TTL_MS) {
    return problemsetCache.problems;
  }
  const res = await fetch("https://codeforces.com/api/problemset.problems", {
    next: { revalidate: 600 },
  });
  if (!res.ok) throw new Error(`Codeforces API: HTTP ${res.status}`);
  const data = (await res.json()) as CfApiResult<{ problems: CfProblem[] }>;
  if (data.status !== "OK" || !data.result) {
    throw new Error(`Codeforces API: ${data.comment ?? "unknown error"}`);
  }
  const map = new Map<string, CfProblem>();
  for (const p of data.result.problems) {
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
  const res = await fetch(
    `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) throw new Error(`Codeforces API: HTTP ${res.status}`);
  const data = (await res.json()) as CfApiResult<
    Array<{
      handle: string;
      rating?: number;
      maxRating?: number;
      rank?: string;
      maxRank?: string;
      contribution?: number;
    }>
  >;
  if (data.status !== "OK" || !data.result?.[0]) {
    throw new Error(data.comment ?? "Пользователь не найден");
  }
  const u = data.result[0];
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
  const res = await fetch(
    `https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`,
    { next: { revalidate: 600 } }
  );
  if (!res.ok) throw new Error(`Codeforces API: HTTP ${res.status}`);
  const data = (await res.json()) as CfApiResult<
    Array<{ time: number; oldRating: number; newRating: number }>
  >;
  if (data.status !== "OK") {
    // У пользователя ещё нет рейтинга — это не ошибка.
    return [];
  }
  return (data.result ?? []).map((r) => ({
    time: r.time * 1000,
    oldRating: r.oldRating,
    newRating: r.newRating,
  }));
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
