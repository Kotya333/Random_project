import { Card as GlassCard } from '@/components/Card'
import { useEffect, useMemo, useState } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { Bars, RatingChart, TagCloud } from '@/components/charts'
import { useStore } from '@/lib/store'
import { fetchRatingHistory, fetchSubmissions, fetchUserInfo, cfRankColor, cfRankLabel, type CFUserInfo } from '@/lib/codeforces'
import { ratingBuckets, tagFrequency } from '@/lib/stats'
import { Link2, Loader2, Unlink, BarChart3 } from 'lucide-react'

interface CFData {
  info: CFUserInfo
  history: { rating: number; time: number; name: string }[]
  solved: number
  okRate: number
  buckets: { label: string; count: number }[]
  tags: { tag: string; count: number }[]
}

export function StatsScreen() {
  const { profile, tasks, updateProfile } = useStore()
  const [handle, setHandle] = useState(profile?.cf_handle ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cf, setCf] = useState<CFData | null>(null)

  const load = async (h: string) => {
    setLoading(true)
    setError('')
    try {
      const [info, history, subs] = await Promise.all([
        fetchUserInfo(h),
        fetchRatingHistory(h),
        fetchSubmissions(h),
      ])
      const ok = subs.filter((s) => s.verdict === 'OK')
      const solvedIds = new Set(ok.map((s) => `${s.problem.contestId}-${s.problem.index}`))
      const solvedProblems = new Map<string, { rating?: number; tags: string[] }>()
      for (const s of ok) {
        const key = `${s.problem.contestId}-${s.problem.index}`
        if (!solvedProblems.has(key)) solvedProblems.set(key, { rating: s.problem.rating, tags: s.problem.tags })
      }
      const rated = [...solvedProblems.values()].filter((p) => p.rating != null)
      const buckets = ratingBuckets(rated.map((p) => ({ rating: p.rating! }) as never))
      const tagMap = new Map<string, number>()
      for (const p of solvedProblems.values()) for (const t of p.tags) tagMap.set(t, (tagMap.get(t) || 0) + 1)
      setCf({
        info,
        history: history.map((p) => ({ rating: p.rating, time: p.ratingUpdateTimeSeconds, name: p.contestName })),
        solved: solvedIds.size,
        okRate: subs.length ? Math.round((ok.length / subs.length) * 100) : 0,
        buckets,
        tags: [...tagMap.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count),
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить данные CF')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (profile?.cf_handle) load(profile.cf_handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.cf_handle])

  const connect = async () => {
    const h = handle.trim()
    if (!h) return
    await load(h)
    if (!error) await updateProfile({ cf_handle: h })
  }

  const localBuckets = useMemo(() => ratingBuckets(tasks), [tasks])
  const localTags = useMemo(() => tagFrequency(tasks), [tasks])
  const verdicts = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of tasks) m.set(t.verdict, (m.get(t.verdict) || 0) + 1)
    return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count)
  }, [tasks])

  return (
    <div className="space-y-3">
      <header className="px-1 pt-1">
        <h1 className="text-2xl font-bold text-white">Статистика</h1>
        <p className="text-sm text-white/50">Твой прогресс в цифрах и графиках</p>
      </header>

      {/* Codeforces */}
      <GlassCard className="p-4">
        <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-white"><Link2 size={15} className="text-sky-300" /> Codeforces</p>
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-[15px] text-white placeholder-white/35 outline-none focus:border-sky-400/60"
            placeholder="Твой CF handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
          />
          {profile?.cf_handle ? (
            <GlassButton onClick={async () => { await updateProfile({ cf_handle: null }); setCf(null); setHandle('') }} aria-label="Отвязать Codeforces">
              <Unlink size={16} />
            </GlassButton>
          ) : (
            <GlassButton material="tinted" className="bg-sky-500 text-white" onClick={connect} disabled={loading || !handle.trim()}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : 'Привязать'}
            </GlassButton>
          )}
        </div>
        {error && <p className="mt-2 rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}

        {cf && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-black/25 px-4 py-3">
              <div>
                <p className="text-base font-bold" style={{ color: cfRankColor(cf.info.rank) }}>{cfRankLabel(cf.info.rank)}</p>
                <p className="text-xs text-white/50">@{cf.info.handle} · макс. {cf.info.maxRating}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-white">{cf.info.rating}</p>
                <p className="text-xs text-white/50">рейтинг</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-black/25 px-4 py-3">
                <p className="text-xl font-bold text-white">{cf.solved}</p>
                <p className="text-xs text-white/50">уникальных задач решено</p>
              </div>
              <div className="rounded-2xl bg-black/25 px-4 py-3">
                <p className="text-xl font-bold text-white">{cf.okRate}%</p>
                <p className="text-xs text-white/50">сабмитов OK</p>
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-white/45">Рейтинг по контестам</p>
              <RatingChart points={cf.history} />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Решено по рейтингу</p>
              <Bars data={cf.buckets} color="#c3073f" />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Частые теги</p>
              <TagCloud tags={cf.tags} />
            </div>
          </div>
        )}
      </GlassCard>

      {/* Дневник */}
      <section className="rounded-3xl border border-white/8 bg-white/[0.04] p-4">
        <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-white"><BarChart3 size={15} className="text-violet-300" /> Дневник</h2>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Задачи по рейтингу</p>
        <Bars data={localBuckets} />
        {verdicts.length > 0 && (
          <>
            <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-white/45">Вердикты</p>
            <div className="flex flex-wrap gap-1.5">
              {verdicts.map((v) => (
                <span key={v.label} className="rounded-full bg-white/8 px-2.5 py-1 text-xs text-white/75">
                  <b className={v.label === 'OK' ? 'text-emerald-300' : 'text-red-300'}>{v.label}</b> · {v.count}
                </span>
              ))}
            </div>
          </>
        )}
        {localTags.length > 0 && (
          <>
            <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-white/45">Теги дневника</p>
            <TagCloud tags={localTags} />
          </>
        )}
      </section>
    </div>
  )
}
