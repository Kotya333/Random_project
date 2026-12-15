import type { Task } from './types'

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function todayKey(): string {
  return dayKey(new Date())
}

/** Стрик: подряд идущие дни с ≥1 решённой задачей (сегодня может быть пустым — не ломает стрик). */
export function calcStreak(tasks: Task[]): number {
  const days = new Set(tasks.map((t) => t.solved_at.slice(0, 10)))
  let streak = 0
  const d = new Date()
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1) // сегодня ещё пусто — смотрим со вчера
  while (days.has(dayKey(d))) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}

/** Тепловая карта: последние `weeks` недель, по дням (пн–вс). */
export function heatmap(tasks: Task[], weeks = 14): { days: { date: string; count: number }[][]; total: number } {
  const counts = new Map<string, number>()
  for (const t of tasks) {
    const k = t.solved_at.slice(0, 10)
    counts.set(k, (counts.get(k) || 0) + 1)
  }
  const now = new Date()
  // понедельник текущей недели
  const dow = (now.getDay() + 6) % 7
  const monday = new Date(now)
  monday.setDate(now.getDate() - dow - (weeks - 1) * 7)
  const columns: { date: string; count: number }[][] = []
  for (let w = 0; w < weeks; w++) {
    const col: { date: string; count: number }[] = []
    for (let d = 0; d < 7; d++) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + w * 7 + d)
      const k = dayKey(date)
      col.push({ date: k, count: counts.get(k) || 0 })
    }
    columns.push(col)
  }
  return { days: columns, total: tasks.length }
}

/** Распределение по рейтингам CF: бакеты 800–3500 шагом 300. */
export function ratingBuckets(tasks: Task[]): { label: string; count: number }[] {
  const buckets = [
    { min: 800, max: 1100, label: '800–1100' },
    { min: 1100, max: 1400, label: '1100–1400' },
    { min: 1400, max: 1700, label: '1400–1700' },
    { min: 1700, max: 2000, label: '1700–2000' },
    { min: 2000, max: 2300, label: '2000–2300' },
    { min: 2300, max: 2600, label: '2300–2600' },
    { min: 2600, max: 2900, label: '2600–2900' },
    { min: 2900, max: 3501, label: '2900+' },
  ]
  return buckets.map((b) => ({
    label: b.label,
    count: tasks.filter((t) => t.rating != null && t.rating >= b.min && t.rating < b.max).length,
  }))
}

export function tagFrequency(tasks: Task[]): { tag: string; count: number }[] {
  const m = new Map<string, number>()
  for (const t of tasks) for (const tag of t.tags) m.set(tag, (m.get(tag) || 0) + 1)
  return [...m.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count)
}

export function solvedThisWeek(tasks: Task[]): number {
  const now = new Date()
  const dow = (now.getDay() + 6) % 7
  const monday = new Date(now)
  monday.setDate(now.getDate() - dow)
  monday.setHours(0, 0, 0, 0)
  return tasks.filter((t) => new Date(t.solved_at) >= monday).length
}

export function avgRating(tasks: Task[]): number | null {
  const rs = tasks.map((t) => t.rating).filter((r): r is number => r != null)
  if (!rs.length) return null
  return Math.round(rs.reduce((a, b) => a + b, 0) / rs.length)
}

export function daysUntil(iso: string | null): number | null {
  if (!iso) return null
  const target = new Date(iso + 'T00:00:00')
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86400000)
}

export function fmtDate(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''))
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}
