import { GlassCard } from '@/components/liquid-glass'
import { Heatmap, ProgressRing } from '@/components/charts'
import { useStore } from '@/lib/store'
import { avgRating, calcStreak, daysUntil, fmtDate, heatmap, solvedThisWeek } from '@/lib/stats'
import { SOURCE_COLOR, SOURCE_LABEL, type Task } from '@/lib/types'
import { Flame, Target, TrendingUp, CalendarDays } from 'lucide-react'

function verdictColor(v: string): string {
  if (v === 'OK') return 'text-emerald-300'
  if (v === '—') return 'text-white/40'
  return 'text-red-300'
}

export function TaskRow({ task, onClick }: { task: Task; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="w-full rounded-2xl border border-white/8 bg-white/[0.04] px-4 py-3 text-left transition active:bg-white/10">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-white">{task.title}</p>
        {task.rating != null && (
          <span className="shrink-0 rounded-lg bg-violet-500/20 px-2 py-0.5 text-xs font-bold text-violet-300">{task.rating}</span>
        )}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${SOURCE_COLOR[task.source]}`}>{SOURCE_LABEL[task.source]}</span>
        <span className={`text-[11px] font-bold ${verdictColor(task.verdict)}`}>{task.verdict}</span>
        {task.tags.slice(0, 3).map((t) => (
          <span key={t} className="text-[11px] text-white/40">#{t}</span>
        ))}
        <span className="ml-auto text-[11px] text-white/40">{fmtDate(task.solved_at)}</span>
      </div>
    </button>
  )
}

export function HomeScreen({ onOpenTask }: { onOpenTask: (t: Task) => void }) {
  const { profile, tasks } = useStore()
  const streak = calcStreak(tasks)
  const week = solvedThisWeek(tasks)
  const avg = avgRating(tasks)
  const hm = heatmap(tasks)
  const goalDays = daysUntil(profile?.goal_date ?? null)
  const weeklyGoal = profile?.weekly_goal ?? 10
  const name = profile?.nickname ?? 'олимпиадник'

  return (
    <div className="space-y-3">
      <header className="px-1 pt-1">
        <p className="text-sm text-white/50">{new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-2xl font-bold text-white">Привет, {name} 👋</h1>
      </header>

      {/* Прогресс к ВсОШ */}
      <GlassCard className="p-4">
        <div className="flex items-center gap-4">
          <ProgressRing value={week} max={weeklyGoal} label={`${week}/${weeklyGoal}`} sub="задач за неделю" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-white"><Target size={15} className="text-emerald-300" /> Цель — ВсОШ</p>
            {goalDays != null ? (
              <p className="mt-1 text-sm leading-snug text-white/65">
                До цели <b className="text-white">{goalDays}</b> {goalDays === 1 ? 'день' : goalDays < 5 && goalDays > 0 ? 'дня' : 'дней'}
                <br />
                <span className="text-xs text-white/45">{fmtDate(profile!.goal_date!)}</span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-white/55">Поставь дату цели в профиле — будем считать дни до ВсОШ.</p>
            )}
            <p className="mt-2 flex items-center gap-1 text-xs text-white/50">
              <CalendarDays size={12} /> Решено всего: <b className="text-white">{tasks.length}</b>
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Стрик + средний рейтинг */}
      <div className="grid grid-cols-2 gap-3">
        <GlassCard className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-white/50"><Flame size={14} className="text-orange-400" /> Стрик</p>
          <p className="mt-1 text-3xl font-bold text-white">{streak} <span className="text-sm font-medium text-white/50">дней</span></p>
          <p className="text-xs text-white/45">подряд решаешь задачи</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-white/50"><TrendingUp size={14} className="text-sky-400" /> Средний рейтинг</p>
          <p className="mt-1 text-3xl font-bold text-white">{avg ?? '—'}</p>
          <p className="text-xs text-white/45">по всем задачам дневника</p>
        </GlassCard>
      </div>

      {/* Тепловая карта */}
      <section className="rounded-3xl border border-white/8 bg-white/[0.04] p-4">
        <h2 className="mb-2 text-sm font-semibold text-white">Активность · 14 недель</h2>
        <Heatmap data={hm} />
      </section>

      {/* Последние записи */}
      <section>
        <h2 className="mb-2 px-1 text-sm font-semibold text-white">Последние записи</h2>
        {tasks.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/45">
            Пока пусто. Нажми «+» внизу — и запиши первую задачу.
          </p>
        ) : (
          <div className="space-y-2">
            {tasks.slice(0, 6).map((t) => (
              <TaskRow key={t.id} task={t} onClick={() => onOpenTask(t)} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
