/** Календарь-активность в стиле GitHub: столбец = неделя, клетка = день,
 *  оттенок = сколько задач решено за день (белый на чёрном). */

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

const LEVELS = [
  "bg-white/[0.07]",
  "bg-white/30",
  "bg-white/60",
  "bg-white",
] as const;

function levelClass(count: number): string {
  if (count <= 0) return LEVELS[0];
  if (count === 1) return LEVELS[1];
  if (count === 2) return LEVELS[2];
  return LEVELS[3];
}

const WEEK_LABELS = ["Пн", "", "Ср", "", "Пт", "", "Вс"];

export function Heatmap({ dates }: { dates: string[] }) {
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(d, (counts.get(d) ?? 0) + 1);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Конец текущей недели (воскресенье) и 20 недель назад (понедельник).
  const end = new Date(today);
  end.setDate(today.getDate() + ((7 - today.getDay()) % 7));
  const start = new Date(end);
  start.setDate(end.getDate() - (20 * 7 - 1));

  const weeks: { key: string; date: Date; count: number; future: boolean }[][] = [];
  const cur = new Date(start);
  for (let w = 0; w < 20; w++) {
    const col: { key: string; date: Date; count: number; future: boolean }[] = [];
    for (let d = 0; d < 7; d++) {
      const k = dayKey(cur);
      col.push({
        key: k,
        date: new Date(cur),
        count: counts.get(k) ?? 0,
        future: cur.getTime() > today.getTime(),
      });
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push(col);
  }

  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      <div className="flex shrink-0 flex-col gap-1 text-[9px] leading-[10px] text-white/40">
        {WEEK_LABELS.map((t, i) => (
          <span key={i} className="h-2.5">
            {t}
          </span>
        ))}
      </div>
      <div className="flex shrink-0 gap-1">
        {weeks.map((col, i) => (
          <div key={i} className="flex flex-col gap-1">
            {col.map((cell) => (
              <span
                key={cell.key}
                title={`${cell.count} задач · ${cell.date.toLocaleDateString("ru-RU")}`}
                className={`size-2.5 rounded-[3px] ${
                  cell.future ? "bg-transparent" : levelClass(cell.count)
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
