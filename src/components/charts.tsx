import { useMemo, useState } from 'react'

/* ---------- Тепловая карта активности ---------- */
export function Heatmap({ data }: { data: { days: { date: string; count: number }[][] } }) {
  const max = Math.max(1, ...data.days.flat().map((d) => d.count))
  const color = (c: number) => {
    if (c === 0) return 'rgba(255,255,255,0.08)'
    const t = c / max
    if (t < 0.34) return 'rgba(52,211,153,0.35)'
    if (t < 0.67) return 'rgba(52,211,153,0.65)'
    return 'rgba(52,211,153,1)'
  }
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex gap-[3px] min-w-max">
        {data.days.map((col, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {col.map((d) => (
              <div
                key={d.date}
                title={`${d.date}: ${d.count}`}
                className="size-[11px] rounded-[3px]"
                style={{ background: color(d.count) }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1 text-[10px] text-white/40">
        <span>меньше</span>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="size-[9px] rounded-[2px]" style={{ background: color(i === 0 ? 0 : (i / 3) * max) }} />
        ))}
        <span>больше</span>
      </div>
    </div>
  )
}

/* ---------- Линейный график рейтинга CF ---------- */
export function RatingChart({ points }: { points: { rating: number; time: number; name: string }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const { path, area, dots, min, max } = useMemo(() => {
    if (points.length < 2) return { path: '', area: '', dots: [] as { x: number; y: number }[], min: 0, max: 0 }
    const W = 320, H = 120, P = 8
    const ratings = points.map((p) => p.rating)
    const lo = Math.min(...ratings), hi = Math.max(...ratings)
    const pad = Math.max(50, (hi - lo) * 0.15)
    const min = lo - pad, max = hi + pad
    const x = (i: number) => P + (i / (points.length - 1)) * (W - P * 2)
    const y = (r: number) => H - P - ((r - min) / (max - min)) * (H - P * 2)
    const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.rating).toFixed(1)}`).join(' ')
    const ar = `${line} L${x(points.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`
    return { path: line, area: ar, dots: points.map((p, i) => ({ x: x(i), y: y(p.rating) })), min, max }
  }, [points])

  if (points.length < 2) {
    return <p className="py-6 text-center text-sm text-white/40">Мало данных — сыграй ещё пару контестов</p>
  }
  const cur = points[points.length - 1]
  const hov = hover != null ? points[hover] : null
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-2xl font-bold text-white">{hov ? hov.rating : cur.rating}</span>
        <span className="text-xs text-white/50">
          {hov ? new Date(hov.time * 1000).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }) : cur.name}
        </span>
      </div>
      <svg viewBox="0 0 320 120" className="w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="rc-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#rc-fill)" />
        <path d={path} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {dots.map((d, i) => (
          <circle
            key={i} cx={d.x} cy={d.y} r={hover === i ? 5 : 3}
            fill="#0b1026" stroke="#38bdf8" strokeWidth="2"
            onMouseEnter={() => setHover(i)} className="cursor-pointer"
          />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-white/40">
        <span>{min.toFixed(0)}</span>
        <span>{max.toFixed(0)}</span>
      </div>
    </div>
  )
}

/* ---------- Столбцы распределения ---------- */
export function Bars({ data, color = '#a78bfa' }: { data: { label: string; count: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.count))
  return (
    <div className="flex items-end gap-1.5" style={{ height: 110 }}>
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1 h-full">
          <span className="text-[10px] font-semibold text-white/70">{d.count || ''}</span>
          <div
            className="w-full rounded-t-md transition-all"
            style={{ height: `${Math.max(4, (d.count / max) * 78)}%`, background: `linear-gradient(180deg, ${color}, ${color}55)`, opacity: d.count ? 1 : 0.25 }}
          />
          <span className="text-[8px] leading-tight text-white/40 text-center">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

/* ---------- Облако тегов ---------- */
export function TagCloud({ tags }: { tags: { tag: string; count: number }[] }) {
  const max = Math.max(1, ...tags.map((t) => t.count))
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.slice(0, 18).map((t) => (
        <span
          key={t.tag}
          className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-white/80"
          style={{ fontSize: 10 + (t.count / max) * 6 }}
        >
          {t.tag} <span className="text-white/40">{t.count}</span>
        </span>
      ))}
    </div>
  )
}

/* ---------- Кольцо прогресса ---------- */
export function ProgressRing({ value, max, size = 92, label, sub }: { value: number; max: number; size?: number; label: string; sub: string }) {
  const pct = max > 0 ? Math.min(1, value / max) : 0
  const r = (size - 12) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="7" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#34d399" strokeWidth="7"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold text-white leading-none">{label}</span>
        <span className="text-[10px] text-white/50 mt-0.5">{sub}</span>
      </div>
    </div>
  )
}
