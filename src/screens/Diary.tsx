import { useMemo, useState } from 'react'
import { GlassTabs } from '@/components/liquid-glass'
import { useStore } from '@/lib/store'
import { fmtDate } from '@/lib/stats'
import { SOURCE_COLOR, SOURCE_LABEL, type Contest, type Source, type Task } from '@/lib/types'
import { TaskRow } from './Home'
import { Search, Trophy, Trash2 } from 'lucide-react'

type Filter = 'all' | 'tasks' | 'contests' | 'olympiads'

export function DiaryScreen({ onOpenTask, onOpenContest }: { onOpenTask: (t: Task) => void; onOpenContest: (c: Contest) => void }) {
  const { tasks, contests } = useStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const match = (s: string) => !q || s.toLowerCase().includes(q)

  const filteredTasks = useMemo(() => {
    let list = tasks
    if (filter === 'olympiads') list = list.filter((t) => t.source === 'olympiad' || t.source === 'team' || t.source === 'demo')
    if (filter === 'contests') list = list.filter((t) => t.source === 'contest')
    return list.filter((t) => match(t.title) || t.tags.some((tag) => tag.includes(q)))
  }, [tasks, filter, q])

  const filteredContests = useMemo(() => {
    if (filter === 'tasks') return []
    let list = contests
    if (filter === 'olympiads') list = list.filter((c) => c.contest_type === 'olympiad' || c.contest_type === 'team' || c.contest_type === 'demo')
    return list.filter((c) => match(c.title))
  }, [contests, filter, q])

  const showTasks = filter !== 'contests'
  const showContests = filter !== 'tasks'

  return (
    <div className="space-y-3">
      <header className="px-1 pt-1">
        <h1 className="text-2xl font-bold text-white">Дневник</h1>
        <p className="text-sm text-white/50">Задачи, контесты, олимпиады — всё в одном месте</p>
      </header>

      <GlassTabs
        value={filter}
        onValueChange={(v) => setFilter(v as Filter)}
        options={[
          { value: 'all', label: 'Все' },
          { value: 'tasks', label: 'Задачи' },
          { value: 'contests', label: 'Контесты' },
          { value: 'olympiads', label: 'Олимпиады' },
        ]}
        aria-label="Фильтр дневника"
      />

      <label className="relative block">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
        <input
          className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-[15px] text-white placeholder-white/35 outline-none focus:border-sky-400/60 focus:bg-white/10 transition"
          placeholder="Поиск по названию или тегу…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      {showContests && filteredContests.length > 0 && (
        <section>
          <h2 className="mb-2 flex items-center gap-1.5 px-1 text-sm font-semibold text-white"><Trophy size={14} className="text-amber-300" /> Контесты и туры</h2>
          <div className="space-y-2">
            {filteredContests.map((c) => (
              <button key={c.id} onClick={() => onOpenContest(c)} className="w-full rounded-2xl border border-white/8 bg-white/[0.04] px-4 py-3 text-left transition active:bg-white/10">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-white">{c.title}</p>
                  {c.place != null && <span className="shrink-0 rounded-lg bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">#{c.place}</span>}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${SOURCE_COLOR[c.contest_type as Source]}`}>{SOURCE_LABEL[c.contest_type as Source]}</span>
                  {c.score != null && <span className="text-[11px] text-white/60">баллы: {c.score}</span>}
                  <span className="ml-auto text-[11px] text-white/40">{fmtDate(c.date)}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {showTasks && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold text-white">Записи ({filteredTasks.length})</h2>
          {filteredTasks.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/45">
              Ничего не нашлось. Добавь запись кнопкой «+».
            </p>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map((t) => (
                <TaskRow key={t.id} task={t} onClick={() => onOpenTask(t)} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export function ContestDetailSheet({ contest, onClose }: { contest: Contest | null; onClose: () => void }) {
  const { deleteContest } = useStore()
  const [confirming, setConfirming] = useState(false)
  if (!contest) return null
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold text-white">{contest.title}</h3>
        <p className="mt-1 text-sm text-white/55">
          {fmtDate(contest.date)}
          {contest.score != null && <> · баллы: <b className="text-white">{contest.score}</b></>}
          {contest.place != null && <> · место: <b className="text-white">#{contest.place}</b></>}
        </p>
      </div>
      {contest.notes && <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm leading-relaxed text-white/75">{contest.notes}</p>}
      {!confirming ? (
        <button onClick={() => setConfirming(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-500/15 py-3 text-sm font-semibold text-red-300">
          <Trash2 size={16} /> Удалить запись
        </button>
      ) : (
        <div className="flex gap-2">
          <button onClick={() => setConfirming(false)} className="flex-1 rounded-2xl bg-white/10 py-3 text-sm font-semibold text-white">Отмена</button>
          <button
            onClick={async () => { await deleteContest(contest.id); onClose() }}
            className="flex-1 rounded-2xl bg-red-500 py-3 text-sm font-semibold text-white"
          >
            Удалить навсегда
          </button>
        </div>
      )}
    </div>
  )
}
