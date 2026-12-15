import { useState } from 'react'
import { GlassSlideToConfirm } from '@/components/liquid-glass'
import { motion, AnimatePresence } from 'framer-motion'
import { StoreProvider, useStore } from '@/lib/store'
import { AuthScreen } from '@/screens/Auth'
import { HomeScreen } from '@/screens/Home'
import { DiaryScreen, ContestDetailSheet } from '@/screens/Diary'
import { StatsScreen } from '@/screens/Stats'
import { ProfileScreen } from '@/screens/Profile'
import { AddTaskSheet } from '@/components/AddTaskSheet'
import { Sheet } from '@/components/Sheet'
import { fmtDate } from '@/lib/stats'
import { SOURCE_LABEL, type Contest, type Task } from '@/lib/types'
import { Home, BookOpen, BarChart3, User, Plus, Trash2, ExternalLink } from 'lucide-react'

type Tab = 'home' | 'diary' | 'stats' | 'profile'

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'diary', label: 'Дневник', icon: BookOpen },
  { id: 'stats', label: 'Статистика', icon: BarChart3 },
  { id: 'profile', label: 'Профиль', icon: User },
]

function TaskDetailSheet({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const { deleteTask } = useStore()
  const [confirming, setConfirming] = useState(false)
  if (!task) return null
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-bold leading-snug text-white">{task.title}</h3>
        <p className="mt-1 text-sm text-white/55">
          {SOURCE_LABEL[task.source]} · {fmtDate(task.solved_at)}
          {task.rating != null && <> · рейтинг <b className="text-violet-300">{task.rating}</b></>}
          {' '}· <b className={task.verdict === 'OK' ? 'text-emerald-300' : 'text-red-300'}>{task.verdict}</b>
        </p>
      </div>
      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {task.tags.map((t) => (
            <span key={t} className="rounded-full bg-white/8 px-2.5 py-1 text-xs text-white/70">#{t}</span>
          ))}
        </div>
      )}
      {task.notes && <p className="rounded-2xl bg-white/5 px-4 py-3 text-sm leading-relaxed text-white/75">{task.notes}</p>}
      {task.cf_url && (
        <a href={task.cf_url} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-sky-500/15 py-3 text-sm font-semibold text-sky-300">
          <ExternalLink size={15} /> Открыть на Codeforces
        </a>
      )}
      {!confirming ? (
        <button onClick={() => setConfirming(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-500/15 py-3 text-sm font-semibold text-red-300">
          <Trash2 size={16} /> Удалить запись
        </button>
      ) : (
        <GlassSlideToConfirm
          onConfirm={async () => { await deleteTask(task.id); onClose() }}
          pendingLabel="Удаляю…"
          successLabel="Удалено"
          fillClassName="bg-red-500"
        >
          Свайп, чтобы удалить
        </GlassSlideToConfirm>
      )}
    </div>
  )
}

function Shell() {
  const { ready, profile } = useStore()
  const [tab, setTab] = useState<Tab>('home')
  const [addOpen, setAddOpen] = useState(false)
  const [openTask, setOpenTask] = useState<Task | null>(null)
  const [openContest, setOpenContest] = useState<Contest | null>(null)

  if (!ready) {
    return <div className="loading-shell" aria-label="Загрузка дневника" role="status"><div className="skeleton skeleton-title" /><div className="skeleton skeleton-hero" /><div className="loading-grid"><div className="skeleton skeleton-small" /><div className="skeleton skeleton-small" /></div><div className="skeleton skeleton-hero" /></div>
  }
  if (!profile) return <AuthScreen />

  return (
    <div className="app-shell">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
          {tab === 'home' && <HomeScreen onOpenTask={setOpenTask} />}
          {tab === 'diary' && <DiaryScreen onOpenTask={setOpenTask} onOpenContest={setOpenContest} />}
          {tab === 'stats' && <StatsScreen />}
          {tab === 'profile' && <ProfileScreen />}
        </motion.div>
      </AnimatePresence>

      <button className="floating-add" onClick={() => setAddOpen(true)} aria-label="Добавить запись"><Plus size={25} /></button>
      <nav className="bottom-nav-wrap" aria-label="Навигация">
        <div className="bottom-nav">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${tab === id ? 'is-active' : ''}`} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              <Icon size={21} strokeWidth={tab === id ? 2.2 : 1.7} /><span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <AddTaskSheet open={addOpen} onClose={() => setAddOpen(false)} onDone={() => setTab('diary')} />
      <Sheet open={!!openTask} onClose={() => setOpenTask(null)} title="Запись">
        {openTask && <TaskDetailSheet key={openTask.id} task={openTask} onClose={() => setOpenTask(null)} />}
      </Sheet>
      <Sheet open={!!openContest} onClose={() => setOpenContest(null)} title="Контест">
        <ContestDetailSheet contest={openContest} onClose={() => setOpenContest(null)} />
      </Sheet>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Background />
      <Shell />
    </StoreProvider>
  )
}

/** Нейтральный фон без тяжёлых WebGL-эффектов. */
function Background() {
  return <div aria-hidden className="app-background" />
}
