import { useState } from 'react'
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassSlideToConfirm } from '@/components/liquid-glass'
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
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="animate-pulse text-sm text-white/60">Загружаю дневник…</p>
      </div>
    )
  }
  if (!profile) return <AuthScreen />

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-32 pt-4">
      {tab === 'home' && <HomeScreen onOpenTask={setOpenTask} />}
      {tab === 'diary' && <DiaryScreen onOpenTask={setOpenTask} onOpenContest={setOpenContest} />}
      {tab === 'stats' && <StatsScreen />}
      {tab === 'profile' && <ProfileScreen />}

      {/* FAB: быстрая запись */}
      <div className="fixed bottom-24 right-4 z-40 sm:right-[max(1rem,calc(50%-13rem))]">
        <GlassButton
          material="tinted"
          size="lg"
          className="bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
          onClick={() => setAddOpen(true)}
          aria-label="Добавить запись"
        >
          <Plus size={22} />
        </GlassButton>
      </div>

      {/* Нижняя навигация */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <GlassButtonGroup size="lg" aria-label="Навигация" className="px-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <GlassButtonGroupItem
              key={id}
              reveal={label}
              aria-label={label}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
              className={tab === id ? 'text-sky-300' : 'text-white/60'}
            >
              <Icon size={22} />
            </GlassButtonGroupItem>
          ))}
        </GlassButtonGroup>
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

function setConfirmingReset() { /* сброс состояния удаления — Sheet пересоздаётся */ }

export default function App() {
  return (
    <StoreProvider>
      <Background />
      <Shell />
    </StoreProvider>
  )
}

/** Цветной фон: стеклу нужно что-то изгибать. */
function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b1026]">
      <div className="absolute -left-24 -top-24 size-80 rounded-full bg-indigo-600/40 blur-3xl" />
      <div className="absolute -right-20 top-1/3 size-72 rounded-full bg-teal-500/30 blur-3xl" />
      <div className="absolute -bottom-28 left-1/4 size-80 rounded-full bg-violet-600/30 blur-3xl" />
      <div className="absolute right-1/4 top-10 size-40 rounded-full bg-sky-500/25 blur-3xl" />
    </div>
  )
}
