import { useState } from 'react'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { useStore } from '@/lib/store'
import { Code2, Mail, Lock, User, Sparkles } from 'lucide-react'

export function AuthScreen() {
  const { signIn, signUp, demoMode } = useStore()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setError('')
    if (!email.includes('@')) return setError('Введи корректный email')
    if (password.length < 6) return setError('Пароль — минимум 6 символов')
    if (mode === 'register' && nickname.trim().length < 2) return setError('Придумай никнейм (минимум 2 символа)')
    setBusy(true)
    try {
      if (mode === 'register') await signUp(email.trim(), password, nickname.trim())
      else await signIn(email.trim(), password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Что-то пошло не так')
    } finally {
      setBusy(false)
    }
  }

  const inputCls =
    'w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-[15px] text-white placeholder-white/35 outline-none focus:border-sky-400/60 focus:bg-white/10 transition'

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-[20px] border border-white/20 bg-white/10 backdrop-blur">
            <Code2 size={30} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Olymp Diary</h1>
          <p className="mt-1 text-sm text-white/55">Дневник олимпиадника: задачи, туры, прогресс к ВсОШ</p>
        </div>

        <GlassCard className="p-5">
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl bg-black/25 p-1">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-xl py-2 text-sm font-semibold transition ${mode === m ? 'bg-white/15 text-white' : 'text-white/50'}`}
              >
                {m === 'login' ? 'Вход' : 'Регистрация'}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {mode === 'register' && (
              <label className="relative block">
                <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                <input className={`${inputCls} pl-10`} placeholder="Никнейм" value={nickname} onChange={(e) => setNickname(e.target.value)} autoComplete="nickname" />
              </label>
            )}
            <label className="relative block">
              <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input className={`${inputCls} pl-10`} placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
            <label className="relative block">
              <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                className={`${inputCls} pl-10`} placeholder="Пароль" type="password" value={password}
                onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
              />
            </label>
          </div>

          {error && <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}

          <GlassButton material="tinted" className="mt-4 w-full bg-sky-500 text-white" onClick={submit} disabled={busy}>
            {busy ? 'Подожди…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </GlassButton>

          {demoMode && (
            <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-white/45">
              <Sparkles size={13} className="mt-0.5 shrink-0" />
              Демо-режим: Supabase не подключён, данные хранятся на этом устройстве. Подключи Supabase по инструкции в README.
            </p>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
