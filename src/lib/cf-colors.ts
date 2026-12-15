/** Классы цветов в стиле рейтингов Codeforces. */
export function ratingClass(rating: number | null | undefined): string {
  if (rating == null) return "text-neutral-500 dark:text-neutral-400";
  if (rating < 1200) return "text-neutral-500 dark:text-neutral-400";
  if (rating < 1400) return "text-emerald-600 dark:text-emerald-400";
  if (rating < 1600) return "text-cyan-600 dark:text-cyan-400";
  if (rating < 1900) return "text-blue-600 dark:text-blue-400";
  if (rating < 2100) return "text-violet-600 dark:text-violet-400";
  if (rating < 2400) return "text-orange-600 dark:text-orange-400";
  if (rating < 3000) return "text-rose-600 dark:text-rose-400";
  return "text-rose-700 dark:text-rose-300";
}

/** Hex-цвет для SVG-графиков (та же шкала, что и ratingClass). */
export function ratingHex(rating: number): string {
  if (rating < 1200) return "#9ca3af";
  if (rating < 1400) return "#10b981";
  if (rating < 1600) return "#06b6d4";
  if (rating < 1900) return "#3b82f6";
  if (rating < 2100) return "#8b5cf6";
  if (rating < 2400) return "#f97316";
  if (rating < 3000) return "#f43f5e";
  return "#e11d48";
}

export function verdictClass(verdict: string): string {
  switch (verdict) {
    case "OK":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";
    case "PARTIAL":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-400";
    case "WA":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-400";
    case "TLE":
    case "MLE":
      return "bg-orange-500/15 text-orange-700 dark:text-orange-400";
    case "RE":
      return "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-400";
    case "CE":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-400";
    default:
      return "bg-neutral-500/15 text-neutral-700 dark:text-neutral-300";
  }
}

const RU_VERDICTS: Record<string, string> = {
  OK: "Решено",
  PARTIAL: "Частично",
  WA: "Ошибка",
  TLE: "Время",
  MLE: "Память",
  RE: "Ошибка исп.",
  CE: "Компиляция",
  FAIL: "Сбой",
};

export function verdictLabel(v: string): string {
  return RU_VERDICTS[v] ?? v;
}
