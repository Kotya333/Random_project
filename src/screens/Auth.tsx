import { useState, type FormEvent } from 'react'
import { ArrowRight, Code2, Lock, Mail, Sparkles, User } from 'lucide-react'
import { useStore } from '@/lib/store'

export function AuthScreen() {
  const { signIn, signUp, demoMode } = useStore()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(''); setNotice('')
    if (!email.includes('@')) return setError('Введите корректный email')
    if (password.length < 6) return setError('Пароль должен содержать не менее 6 символов')
    if (mode === 'register' && nickname.trim().length < 2) return setError('Никнейм должен содержать не менее 2 символов')
    setBusy(true)
    try {
      if (mode === 'register') {
        const result = await signUp(email.trim(), password, nickname.trim())
        if (result === 'confirm-email') {
          setNotice('Проверьте почту: если адрес ещё не зарегистрирован, мы отправили письмо для подтверждения. Затем войдите в аккаунт.')
          setMode('login')
        }
      } else await signIn(email.trim(), password)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Что-то пошло не так'
      setError(message.includes('Invalid login credentials') ? 'Неверный email или пароль' : message.includes('Email not confirmed') ? 'Сначала подтвердите email по ссылке в письме' : message)
    } finally { setBusy(false) }
  }

  const changeMode = (next: 'login' | 'register') => { setMode(next); setError(''); setNotice('') }
  return (
    <main className="auth-page">
      <div className="auth-layout">
        <div className="auth-brand"><span className="auth-brand-icon"><Code2 size={19} strokeWidth={2.2} /></span><span>OLYMP <span className="text-white/40">/</span> DIARY</span></div>
        <div className="auth-heading">
          <p className="eyebrow"><span className="eyebrow-dot" /> ТВОЁ ПРОСТРАНСТВО ДЛЯ РОСТА</p>
          <h1>Маленькие шаги.<br /><span>Большие задачи.</span></h1>
          <p>Записывай решения, следи за прогрессом и готовься к олимпиадам в своём темпе.</p>
        </div>
        <section className="auth-panel">
          <div className="auth-panel-heading"><div><p className="eyebrow">НАЧНЁМ?</p><h2>{mode === 'login' ? 'С возвращением' : 'Создать аккаунт'}</h2></div><span className="auth-panel-number">01 / 04</span></div>
          <div className="auth-segment" role="group" aria-label="Вход или регистрация">
            <button type="button" onClick={() => changeMode('login')} aria-pressed={mode === 'login'}>Вход</button>
            <button type="button" onClick={() => changeMode('register')} aria-pressed={mode === 'register'}>Регистрация</button>
          </div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && <label><span>Никнейм</span><div className="auth-input"><User size={18} /><input placeholder="Как к тебе обращаться" value={nickname} onChange={(e) => setNickname(e.target.value)} autoComplete="nickname" /></div></label>}
            <label><span>Email</span><div className="auth-input"><Mail size={18} /><input placeholder="you@example.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div></label>
            <label><span>Пароль</span><div className="auth-input"><Lock size={18} /><input placeholder="Не менее 6 символов" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></div></label>
            {error && <p role="alert" className="auth-message auth-error">{error}</p>}
            {notice && <p role="status" className="auth-message auth-notice">{notice}</p>}
            <button className="primary-button" type="submit" disabled={busy}><span>{busy ? 'Подождите…' : mode === 'login' ? 'Войти в дневник' : 'Создать аккаунт'}</span><ArrowRight size={18} /></button>
          </form>
          {demoMode && <p className="demo-note"><Sparkles size={14} /> Демо-режим: данные хранятся только на этом устройстве.</p>}
        </section>
        <div className="auth-footer"><span>ОДНА ЗАДАЧА ЗА РАЗ</span><span>СДЕЛАНО ДЛЯ ТВОЕГО ПРОГРЕССА</span></div>
      </div>
    </main>
  )
}
