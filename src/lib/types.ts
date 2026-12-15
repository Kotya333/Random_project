export type Source = 'cf' | 'olympiad' | 'contest' | 'team' | 'demo' | 'other'

export type Verdict = 'OK' | 'WA' | 'TLE' | 'MLE' | 'RE' | 'CE' | '—'

export interface Profile {
  id: string
  nickname: string
  cf_handle: string | null
  goal_date: string | null // ISO date, e.g. ВсОШ финал
  weekly_goal: number
  created_at: string
}

export interface Task {
  id: string
  user_id: string
  title: string
  source: Source
  cf_url: string | null
  cf_contest_id: number | null
  cf_index: string | null
  rating: number | null
  tags: string[]
  verdict: Verdict
  solved_at: string // ISO date
  notes: string
  created_at: string
}

export interface Contest {
  id: string
  user_id: string
  title: string
  contest_type: Source
  date: string
  score: number | null
  place: number | null
  notes: string
  created_at: string
}

export const SOURCE_LABEL: Record<Source, string> = {
  cf: 'Codeforces',
  olympiad: 'Олимпиада',
  contest: 'Контест',
  team: 'Командная',
  demo: 'Демо-тур',
  other: 'Другое',
}

export const SOURCE_COLOR: Record<Source, string> = {
  cf: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
  olympiad: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
  contest: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
  team: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
  demo: 'bg-pink-500/20 text-pink-300 border-pink-400/30',
  other: 'bg-white/10 text-white/70 border-white/20',
}

export const COMMON_TAGS = [
  'dp', 'graphs', 'trees', 'greedy', 'math', 'strings', 'ad-hoc',
  'binary-search', 'two-pointers', 'implementation', 'data-structures',
  'geometry', 'combinatorics', 'bitwise', 'sorting', 'dfs', 'bfs',
]
