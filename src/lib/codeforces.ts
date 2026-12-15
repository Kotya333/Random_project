/** Клиент Codeforces API (публичный, без ключа). https://codeforces.com/api/help */

export interface CFProblem {
  contestId: number
  index: string
  name: string
  rating?: number
  tags: string[]
}

export interface CFUserInfo {
  handle: string
  rating: number
  maxRating: number
  rank: string
  maxRank: string
  contribution: number
  friendOfCount: number
  lastOnlineTimeSeconds: number
  registrationTimeSeconds: number
}

export interface CFRatingPoint {
  rating: number
  rank: string
  contestId: number
  contestName: string
  handle: string
  ratingUpdateTimeSeconds: number
}

export interface CFSubmission {
  id: number
  contestId: number
  creationTimeSeconds: number
  verdict: string
  problem: { contestId: number; index: string; name: string; tags: string[]; rating?: number }
}

const API = 'https://codeforces.com/api'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}/${path}`)
  if (!res.ok) throw new Error(`Codeforces API: HTTP ${res.status}`)
  const json = (await res.json()) as { status: string; result?: T; comment?: string }
  if (json.status !== 'OK') throw new Error(json.comment || 'Codeforces API error')
  return json.result as T
}

/** Разбирает ссылку вида codeforces.com/problemset/problem/1730/C или /contest/1730/problem/C */
export function parseCFUrl(url: string): { contestId: number; index: string } | null {
  const m = url.match(/codeforces\.com\/(?:problemset\/problem|contest)\/(\d+)(?:\/problem\/([A-Za-z0-9]+))?/)
  if (!m) return null
  return { contestId: Number(m[1]), index: (m[2] || 'A').toUpperCase() }
}

export async function fetchProblem(contestId: number, index: string): Promise<CFProblem> {
  const problems = await get<CFProblem[]>('problemset.problems')
  const p = problems.find((x) => x.contestId === contestId && x.index === index)
  if (!p) throw new Error('Задача не найдена в problemset')
  return p
}

export async function fetchUserInfo(handle: string): Promise<CFUserInfo> {
  const [info] = await get<CFUserInfo[]>(`user.info?handles=${encodeURIComponent(handle)}`)
  if (!info) throw new Error('Пользователь не найден')
  return info
}

export async function fetchRatingHistory(handle: string): Promise<CFRatingPoint[]> {
  return get<CFRatingPoint[]>(`user.rating?handle=${encodeURIComponent(handle)}`)
}

export async function fetchSubmissions(handle: string, limit = 1000): Promise<CFSubmission[]> {
  return get<CFSubmission[]>(`user.status?handle=${encodeURIComponent(handle)}&from=1&count=${limit}`)
}

/** Цвет ранга Codeforces */
export function cfRankColor(rank: string): string {
  const r = rank.toLowerCase()
  if (r.includes('legendary') || r.includes('grandmaster')) return '#ff3333'
  if (r.includes('master')) return '#ff8c00'
  if (r.includes('candidate')) return '#aa00aa'
  if (r.includes('expert')) return '#0000cc'
  if (r.includes('specialist')) return '#03a89e'
  if (r.includes('pupil')) return '#008000'
  return '#808080'
}

export function cfRankLabel(rank: string): string {
  return rank
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}
