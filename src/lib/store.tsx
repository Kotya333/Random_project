import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, supabaseConfigured } from './supabase'
import type { Contest, Profile, Task } from './types'

/* ---------- localStorage backend (демо-режим без Supabase) ---------- */
const LS_KEY = 'olymp-diary-v1'

interface LocalDB {
  users: Record<string, { password: string; profile: Profile; tasks: Task[]; contests: Contest[] }>
}

function loadLocal(): LocalDB {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw) as LocalDB
  } catch { /* ignore */ }
  return { users: {} }
}
function saveLocal(db: LocalDB) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(db)) } catch { /* ignore */ }
}

function uid(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function seedDemo(profile: Profile): { tasks: Task[]; contests: Contest[] } {
  const now = Date.now()
  const day = 86400000
  const mk = (title: string, rating: number, tags: string[], daysAgo: number, source: Task['source'] = 'cf'): Task => ({
    id: uid(),
    user_id: profile.id,
    title,
    source,
    cf_url: null,
    cf_contest_id: null,
    cf_index: null,
    rating,
    tags,
    verdict: 'OK',
    solved_at: new Date(now - daysAgo * day).toISOString().slice(0, 10),
    notes: '',
    created_at: new Date(now - daysAgo * day).toISOString(),
  })
  const tasks = [
    mk('1730C. Even Number Addicts', 1700, ['dp', 'games'], 0),
    mk('1741D. Mysterious Present', 1500, ['binary-search', 'sorting'], 0),
    mk('1791F. Set and Binary Operations', 1400, ['bitwise', 'greedy'], 1),
    mk('173B. Luxurious Houses', 1200, ['implementation'], 1),
    mk('1705C. Infected Tree', 1800, ['trees', 'dfs'], 2),
    mk('1740E. Power of Points', 1900, ['dp', 'math'], 3),
    mk('ВСОШ муниципальный этап — разбор', 2100, ['graphs', 'dp'], 4, 'olympiad'),
    mk('Командная олимпиада — тур 2', 2000, ['strings', 'ad-hoc'], 5, 'team'),
    mk('Демо-тур: задача 3', 1600, ['greedy', 'two-pointers'], 6, 'demo'),
    mk('Контест CF Round #…', 1300, ['math'], 7, 'contest'),
  ]
  const contests: Contest[] = [
    {
      id: uid(), user_id: profile.id, title: 'Codeforces Round #1730 (Div. 2)',
      contest_type: 'cf', date: new Date(now - 2 * day).toISOString().slice(0, 10),
      score: 4, place: 312, notes: 'Не успел C за время', created_at: new Date(now - 2 * day).toISOString(),
    },
    {
      id: uid(), user_id: profile.id, title: 'ВСОШ, муниципальный этап',
      contest_type: 'olympiad', date: new Date(now - 4 * day).toISOString().slice(0, 10),
      score: 78, place: null, notes: 'Проходной ~70', created_at: new Date(now - 4 * day).toISOString(),
    },
  ]
  return { tasks, contests }
}

/* ---------- context ---------- */
interface Store {
  ready: boolean
  user: User | null
  profile: Profile | null
  tasks: Task[]
  contests: Contest[]
  demoMode: boolean
  signUp: (email: string, password: string, nickname: string) => Promise<'signed-in' | 'confirm-email'>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  updateProfile: (patch: Partial<Profile>) => Promise<void>
  addTask: (t: Omit<Task, 'id' | 'user_id' | 'created_at'>) => Promise<void>
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  addContest: (c: Omit<Contest, 'id' | 'user_id' | 'created_at'>) => Promise<void>
  deleteContest: (id: string) => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [contests, setContests] = useState<Contest[]>([])
  const [localUser, setLocalUser] = useState<string | null>(() => localStorage.getItem('olymp-diary-local-user'))

  const demoMode = !supabaseConfigured

  const loadAll = useCallback(async (u: User) => {
    if (!supabase) return
    const { data: p, error: profileError } = await supabase.from('profiles').select('*').eq('id', u.id).maybeSingle()
    if (profileError) throw new Error('Не удалось загрузить профиль. Проверьте настройки доступа Supabase.')
    let current = p as Profile | null
    if (!current) {
      // Восстановление аккаунтов, зарегистрированных до добавления триггера.
      const nickname = (typeof u.user_metadata?.nickname === 'string' && u.user_metadata.nickname.trim()) || u.email?.split('@')[0] || 'олимпиадник'
      const { error } = await supabase.from('profiles').upsert({ id: u.id, nickname }, { onConflict: 'id', ignoreDuplicates: true })
      if (error) throw new Error('Не удалось создать профиль. Выполните миграцию 002 в Supabase.')
      const result = await supabase.from('profiles').select('*').eq('id', u.id).single()
      if (result.error) throw new Error('Не удалось загрузить профиль.')
      current = result.data as Profile
    }
    const [taskResult, contestResult] = await Promise.all([
      supabase.from('tasks').select('*').eq('user_id', u.id).order('solved_at', { ascending: false }),
      supabase.from('contests').select('*').eq('user_id', u.id).order('date', { ascending: false }),
    ])
    if (taskResult.error || contestResult.error) throw new Error('Не удалось загрузить дневник. Проверьте права доступа Supabase.')
    setProfile(current)
    setTasks((taskResult.data || []) as Task[])
    setContests((contestResult.data || []) as Contest[])
  }, [])

  const loadLocalUser = useCallback((email: string) => {
    const db = loadLocal()
    const rec = db.users[email]
    if (!rec) return
    setProfile(rec.profile)
    setTasks(rec.tasks)
    setContests(rec.contests)
  }, [])

  useEffect(() => {
    if (!supabase) {
      if (localUser) loadLocalUser(localUser)
      setReady(true)
      return
    }
    let cancelled = false
    const restore = async (u: User | null) => {
      if (cancelled) return
      setUser(u)
      if (!u) { setProfile(null); setTasks([]); setContests([]); setReady(true); return }
      try { await loadAll(u) } catch (error) { console.error('Ошибка загрузки дневника:', error) }
      finally { if (!cancelled) setReady(true) }
    }
    supabase.auth.getSession().then(({ data }) => { void restore(data.session?.user ?? null) })
    // Не вызываем Supabase внутри callback: auth удерживает блокировку до его завершения.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => { void restore(session?.user ?? null) }, 0)
    })
    return () => { cancelled = true; sub.subscription.unsubscribe() }
  }, [loadAll, loadLocalUser, localUser])

  const persistLocal = useCallback((next: { profile: Profile; tasks: Task[]; contests: Contest[] }) => {
    if (!localUser) return
    const db = loadLocal()
    const rec = db.users[localUser]
    if (!rec) return
    db.users[localUser] = { ...rec, ...next }
    saveLocal(db)
  }, [localUser])

  const signUp = useCallback(async (email: string, password: string, nickname: string) => {
    if (!supabase) {
      const db = loadLocal()
      if (db.users[email]) throw new Error('Такой email уже зарегистрирован')
      const p: Profile = { id: uid(), nickname, cf_handle: null, goal_date: null, weekly_goal: 10, created_at: new Date().toISOString() }
      const { tasks: t, contests: c } = seedDemo(p)
      db.users[email] = { password, profile: p, tasks: t, contests: c }
      saveLocal(db)
      localStorage.setItem('olymp-diary-local-user', email)
      setLocalUser(email)
      setProfile(p); setTasks(t); setContests(c)
      return 'signed-in' as const
    }
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { nickname } } })
    if (error) throw new Error(error.message)
    if (!data.user) throw new Error('Не удалось создать аккаунт. Попробуйте ещё раз.')
    if (!data.session) return 'confirm-email' as const
    await loadAll(data.user)
    return 'signed-in' as const
  }, [loadAll])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      const db = loadLocal()
      const rec = db.users[email]
      if (!rec || rec.password !== password) throw new Error('Неверный email или пароль')
      localStorage.setItem('olymp-diary-local-user', email)
      setLocalUser(email)
      setProfile(rec.profile); setTasks(rec.tasks); setContests(rec.contests)
      return
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    setUser(data.user)
    await loadAll(data.user)
  }, [loadAll])

  const signOut = useCallback(async () => {
    if (!supabase) {
      localStorage.removeItem('olymp-diary-local-user')
      setLocalUser(null); setProfile(null); setTasks([]); setContests([])
      return
    }
    await supabase.auth.signOut()
    setUser(null); setProfile(null); setTasks([]); setContests([])
  }, [])

  const updateProfile = useCallback(async (patch: Partial<Profile>) => {
    if (!profile) return
    const next = { ...profile, ...patch }
    setProfile(next)
    if (!supabase) { persistLocal({ profile: next, tasks, contests }); return }
    const { error } = await supabase.from('profiles').update(patch).eq('id', profile.id)
    if (error) throw new Error(error.message)
  }, [profile, tasks, contests, persistLocal])

  const addTask = useCallback(async (t: Omit<Task, 'id' | 'user_id' | 'created_at'>) => {
    if (!profile) return
    const task: Task = { ...t, id: uid(), user_id: profile.id, created_at: new Date().toISOString() }
    const next = [task, ...tasks].sort((a, b) => b.solved_at.localeCompare(a.solved_at))
    setTasks(next)
    if (!supabase) { persistLocal({ profile, tasks: next, contests }); return }
    const { error } = await supabase.from('tasks').insert(task)
    if (error) { setTasks(tasks); throw new Error(error.message) }
  }, [profile, tasks, contests, persistLocal])

  const updateTask = useCallback(async (id: string, patch: Partial<Task>) => {
    const next = tasks.map((t) => (t.id === id ? { ...t, ...patch } : t))
    setTasks(next)
    if (!supabase || !profile) { if (profile) persistLocal({ profile, tasks: next, contests }); return }
    const { error } = await supabase.from('tasks').update(patch).eq('id', id)
    if (error) throw new Error(error.message)
  }, [tasks, contests, profile, persistLocal])

  const deleteTask = useCallback(async (id: string) => {
    const next = tasks.filter((t) => t.id !== id)
    setTasks(next)
    if (!supabase || !profile) { if (profile) persistLocal({ profile, tasks: next, contests }); return }
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) throw new Error(error.message)
  }, [tasks, contests, profile, persistLocal])

  const addContest = useCallback(async (c: Omit<Contest, 'id' | 'user_id' | 'created_at'>) => {
    if (!profile) return
    const contest: Contest = { ...c, id: uid(), user_id: profile.id, created_at: new Date().toISOString() }
    const next = [contest, ...contests].sort((a, b) => b.date.localeCompare(a.date))
    setContests(next)
    if (!supabase) { persistLocal({ profile, tasks, contests: next }); return }
    const { error } = await supabase.from('contests').insert(contest)
    if (error) { setContests(contests); throw new Error(error.message) }
  }, [profile, tasks, contests, persistLocal])

  const deleteContest = useCallback(async (id: string) => {
    const next = contests.filter((c) => c.id !== id)
    setContests(next)
    if (!supabase || !profile) { if (profile) persistLocal({ profile, tasks, contests: next }); return }
    const { error } = await supabase.from('contests').delete().eq('id', id)
    if (error) throw new Error(error.message)
  }, [contests, profile, persistLocal])

  const value = useMemo<Store>(() => ({
    ready, user, profile, tasks, contests, demoMode,
    signUp, signIn, signOut, updateProfile, addTask, updateTask, deleteTask, addContest, deleteContest,
  }), [ready, user, profile, tasks, contests, demoMode, signUp, signIn, signOut, updateProfile, addTask, updateTask, deleteTask, addContest, deleteContest])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore outside provider')
  return ctx
}
