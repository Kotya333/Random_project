import { Card as GlassCard } from '@/components/Card'
import { useState } from 'react'
import { GlassButton, GlassSlideToConfirm } from '@/components/liquid-glass'
import { useStore } from '@/lib/store'
import { Share, Check } from 'lucide-react'

export function ProfileScreen() {
  const { profile, updateProfile, signOut, demoMode } = useStore()
  const [nickname, setNickname] = useState(profile?.nickname ?? '')
  const [cfHandle, setCfHandle] = useState(profile?.cf_handle ?? '')
  const [goalDate, setGoalDate] = useState(profile?.goal_date ?? '')
  const [weeklyGoal, setWeeklyGoal] = useState(profile?.weekly_goal ?? 10)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setError('')
    try {
      await updateProfile({
        nickname: nickname.trim() || profile?.nickname || 'олимпиадник',
        cf_handle: cfHandle.trim() || null,
        goal_date: goalDate || null,
        weekly_goal: weeklyGoal,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить')
    }
  }

  const inputCls = 'w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-[15px] text-white placeholder-white/35 outline-none focus:border-sky-400/60 focus:bg-white/10 transition'

  return (
    <div className="space-y-3">
      <header className="px-1 pt-1">
        <h1 className="text-2xl font-bold text-white">Профиль</h1>
        <p className="text-sm text-white/50">Цели и настройки</p>
      </header>

      <GlassCard className="space-y-4 p-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Никнейм</p>
          <input className={inputCls} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Твой ник" />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Codeforces handle</p>
          <input className={inputCls} value={cfHandle} onChange={(e) => setCfHandle(e.target.value)} placeholder="Например, tourist" />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/45">Дата цели (ВсОШ)</p>
          <input type="date" className={inputCls} value={goalDate} onChange={(e) => setGoalDate(e.target.value)} />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/45">Цель на неделю</p>
            <span className="rounded-lg bg-white/10 px-2 py-0.5 text-sm font-bold text-white">{weeklyGoal} задач</span>
          </div>
          <input type="range" min={3} max={50} step={1} value={weeklyGoal} onChange={(e) => setWeeklyGoal(Number(e.target.value))} className="w-full accent-emerald-400" aria-label="Цель на неделю" />
        </div>
        {error && <p className="rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}
        <GlassButton material="tinted" className="w-full bg-sky-500 text-white" onClick={save}>
          {saved ? <span className="flex items-center justify-center gap-1.5"><Check size={16} /> Сохранено</span> : 'Сохранить'}
        </GlassButton>
      </GlassCard>

      <section className="rounded-3xl border border-white/8 bg-white/[0.04] p-4">
        <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-white"><Share size={15} className="text-sky-300" /> На экран «Домой» (iPhone)</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-white/65">
          <li>Открой сайт в Safari</li>
          <li>Нажми «Поделиться» (квадрат со стрелкой)</li>
          <li>Выбери «На экран „Домой“» → «Добавить»</li>
        </ol>
        <p className="mt-2 text-xs text-white/45">Приложение откроется на весь экран, без адресной строки, и будет работать офлайн.</p>
      </section>

      <GlassSlideToConfirm
        onConfirm={async () => { await signOut() }}
        pendingLabel="Выхожу…"
        successLabel="Вышел"
        fillClassName="bg-red-500"
      >
        Свайп, чтобы выйти
      </GlassSlideToConfirm>

      {demoMode && (
        <p className="px-1 text-center text-xs text-white/40">Демо-режим: данные хранятся локально на устройстве.</p>
      )}
    </div>
  )
}
