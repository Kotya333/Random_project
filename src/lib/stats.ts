import type { EventRow, ProblemRow } from "./types";

/** Дни подряд, в которые решена хотя бы одна задача (сегодня или со вчера). */
export function calcStreak(solvedDates: string[]): number {
  const days = new Set(solvedDates);
  if (days.size === 0) return 0;

  const dayMs = 86_400_000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const key = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  // Стрик живёт, если была активность сегодня или вчера.
  let cursor = new Date(today);
  if (!days.has(key(cursor))) {
    cursor = new Date(today.getTime() - dayMs);
    if (!days.has(key(cursor))) return 0;
  }

  let streak = 0;
  while (days.has(key(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - dayMs);
  }
  return streak;
}

export function solvedThisWeek(problems: ProblemRow[]): number {
  const weekAgo = new Date();
  weekAgo.setHours(0, 0, 0, 0);
  weekAgo.setDate(weekAgo.getDate() - 6);
  return problems.filter((p) => new Date(p.solved_at + "T00:00:00") >= weekAgo).length;
}

/** Распределение по рейтингам: ведро на каждые 100 от 800 до 3500 + «без рейтинга». */
export function ratingDistribution(problems: ProblemRow[]): { label: string; count: number }[] {
  const buckets = new Map<number, number>();
  for (let r = 800; r <= 3500; r += 100) buckets.set(r, 0);
  let unrated = 0;
  for (const p of problems) {
    if (p.rating && buckets.has(p.rating)) buckets.set(p.rating, buckets.get(p.rating)! + 1);
    else unrated += 1;
  }
  const out = [...buckets.entries()].map(([r, count]) => ({ label: String(r), count }));
  if (unrated > 0) out.push({ label: "—", count: unrated });
  return out;
}

export function tagTop(problems: ProblemRow[], limit = 8): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of problems) {
    for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/** Сколько задач решено в каждом из последних `weeks` недель (по понедельникам). */
export function weeklyActivity(
  problems: ProblemRow[],
  weeks = 12
): { label: string; count: number }[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));

  const buckets: { start: Date; count: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(monday);
    start.setDate(monday.getDate() - i * 7);
    buckets.push({ start, count: 0 });
  }

  for (const p of problems) {
    const d = new Date(p.solved_at + "T00:00:00");
    for (const b of buckets) {
      const end = new Date(b.start);
      end.setDate(b.start.getDate() + 7);
      if (d >= b.start && d < end) {
        b.count++;
        break;
      }
    }
  }

  return buckets.map((b) => ({
    label: b.start.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" }),
    count: b.count,
  }));
}

export function verdictSplit(problems: ProblemRow[]): { verdict: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of problems) counts.set(p.verdict, (counts.get(p.verdict) ?? 0) + 1);
  return [...counts.entries()]
    .map(([verdict, count]) => ({ verdict, count }))
    .sort((a, b) => b.count - a.count);
}

export function averageRating(problems: ProblemRow[]): number | null {
  const rated = problems.filter((p): p is ProblemRow & { rating: number } => p.rating != null);
  if (rated.length === 0) return null;
  return Math.round(rated.reduce((s, p) => s + p.rating, 0) / rated.length);
}

export function maxRatingOf(problems: ProblemRow[]): number | null {
  const ratings = problems.map((p) => p.rating).filter((r): r is number => r != null);
  return ratings.length ? Math.max(...ratings) : null;
}

/** Идёт ли сейчас активный 5-часовой тур. */
export function activeTour(events: EventRow[]): EventRow | null {
  const now = Date.now();
  return (
    events.find(
      (e) =>
        e.is_active &&
        e.kind === "vsh5" &&
        (!e.ends_at || new Date(e.ends_at).getTime() > now)
    ) ?? null
  );
}

export function formatTimeLeft(endsAt: string): string {
  const ms = new Date(endsAt).getTime() - Date.now();
  if (ms <= 0) return "0:00:00";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
