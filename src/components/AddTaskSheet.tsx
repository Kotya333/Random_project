import { useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Sheet } from './Sheet'
import { useStore } from '@/lib/store'
import { parseCFUrl, fetchProblem } from '@/lib/codeforces'
import { COMMON_TAGS, SOURCE_LABEL, type Source, type Task, type Verdict } from '@/lib/types'
import { todayKey } from '@/lib/stats'
import { Link2, Loader2, Check } from 'lucide-react'

const SOURCES: Source[] = ['cf', 'olympiad', 'contest', 'team', 'demo', 'other']
const VERDICTS: Verdict[] = ['OK', 'WA', 'TLE', 'MLE', 'RE', 'CE', '—']

export function AddTaskSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone?: () => void }) {
  const { addTask } = useStore()
  const [title, setTitle] = useState('')
  const [source, setSource] = useState<Source>('cf')
  const [cfUrl, setCfUrl] = useState('')
  const [rating, setRating] = useState(1500)
  const [tags, setTags] = useState<string[]>([])
  const [verdict, setVerdict] = useState<Verdict>('OK')
  const [date, setDate] = useState(todayKey())
  const [notes, setNotes] = useState('')
  const [fetching, setFetching] = useState(false)
  const [fetched, setFetched] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const reset = () => {
    setTitle(''); setCfUrl(''); setRating(1500); setTags([]); setVerdict('OK')
    setDate(todayKey()); setNotes(''); setFetched(false); setError('')
  }

  const pullFromCF = async () => {
    setError('')
    const parsed = parseCFUrl(cfUrl)
    if (!parsed) { setError('Не похоже на ссылку Codeforces. Пример: codeforces.com/problemset/problem/1730/C'); return }
    setFetching(true)
    try {
      const p = await fetchProblem(parsed.contestId, parsed.index)
      setTitle(`${p.contestId}${p.index}. ${p.name}`)
      if (p.rating) setRating(p.rating)
      setTags(p.tags)
      setSource('cf')
      setFetched(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось подтянуть задачу')
    } finally {
      setFetching(false)
    }
  }

  const save = async () => {
    setError('')
    if (title.trim().length < 2) { setError('Введи название задачи'); return }
    setSaving(true)
    try {
      const parsed = parseCFUrl(cfUrl)
      const task: Omit<Task, 'id' | 'user_id' | 'created_at'> = {
        title: title.trim(),
        source,
        cf_url: cfUrl.trim() || null,
        cf_contest_id: parsed?.contestId ?? null,
        cf_index: parsed?.index ?? null,
        rating,
        tags,
        verdict,
        solved_at: date,
        notes: notes.trim(),
      }
      await addTask(task)
      reset()
      onClose()
      onDone?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить')
    } finally {
      setSaving(false)
    }
  }

  const toggleTag = (t: string) => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  const inputCls = 'w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-[15px] text-white placeholder-white/35 outline-none focus:border-sky-400/60 focus:bg-white/10 transition'

  return (
    <Sheet open={open} onClose={() => { onClose(); reset() }} title="Новая запись">
      <div className="space-y-4">
        {/* Источник */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Тип</p>
          <div className="flex flex-wrap gap-1.5">
            {SOURCES.map((s) => (
              <button
                key={s}
                onClick={() => setSource(s)}
                className={`rounded-full px-3 py-1.5 text-sm transition ${source === s ? 'bg-sky-500 text-white' : 'bg-white/8 text-white/60'}`}
              >
                {SOURCE_LABEL[s]}
              </button>
            ))}
          </div>
        </div>

        {/* CF ссылка */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Ссылка Codeforces</p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link2 size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input className={`${inputCls} pl-10`} placeholder="codeforces.com/problemset/problem/…" value={cfUrl} onChange={(e) => { setCfUrl(e.target.value); setFetched(false) }} inputMode="url" />
            </div>
            <GlassButton onClick={pullFromCF} disabled={fetching || !cfUrl.trim()}>
              {fetching ? <Loader2 size={16} className="animate-spin" /> : fetched ? <Check size={16} /> : 'Подтянуть'}
            </GlassButton>
          </div>
          {fetched && <p className="mt-1.5 text-xs text-emerald-300">Подтянули название, рейтинг и теги ✓</p>}
        </div>

        <input className={inputCls} placeholder="Название задачи" value={title} onChange={(e) => setTitle(e.target.value)} />

        {/* Рейтинг */}
        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/45">Рейтинг</p>
            <span className="rounded-lg bg-white/10 px-2 py-0.5 text-sm font-bold text-white">{rating}</span>
          </div>
          <input
            type="range" min={800} max={3500} step={100} value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="w-full accent-sky-400"
            aria-label="Рейтинг задачи"
          />
          <div className="flex justify-between text-[10px] text-white/35"><span>800</span><span>3500</span></div>
        </div>

        {/* Теги */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Теги</p>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_TAGS.map((t) => (
              <button
                key={t}
                onClick={() => toggleTag(t)}
                className={`rounded-full px-2.5 py-1 text-xs transition ${tags.includes(t) ? 'bg-violet-500 text-white' : 'bg-white/8 text-white/55'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Вердикт + дата */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Вердикт</p>
            <div className="flex flex-wrap gap-1.5">
              {VERDICTS.map((v) => (
                <button
                  key={v}
                  onClick={() => setVerdict(v)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${verdict === v ? 'bg-emerald-500 text-white' : 'bg-white/8 text-white/55'}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Дата</p>
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        <textarea className={`${inputCls} min-h-20 resize-none`} placeholder="Заметки: идея решения, где ошибся…" value={notes} onChange={(e) => setNotes(e.target.value)} />

        {error && <p className="rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}

        <GlassButton material="tinted" className="w-full bg-emerald-500 text-white" onClick={save} disabled={saving}>
          {saving ? 'Сохраняю…' : 'Сохранить в дневник'}
        </GlassButton>
      </div>
    </Sheet>
  )
}
