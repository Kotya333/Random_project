import { useEffect, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'

/** Шторка: жест работает за ручку, содержимое можно прокручивать независимо. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const reducedMotion = useReducedMotion()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous }
  }, [open, onClose])

  return <AnimatePresence>
    {open && <div className="sheet-root" role="dialog" aria-modal="true" aria-label={title}>
      <motion.button aria-label="Закрыть" className="sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div className="sheet-panel" initial={{ y: reducedMotion ? 0 : '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reducedMotion ? 0 : '100%', opacity: 0 }} transition={{ type: 'spring', damping: 32, stiffness: 360 }}>
        <motion.div className="sheet-handle-area" drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={0.3} onDragEnd={(_, info) => { if (info.offset.y > 50 || info.velocity.y > 500) onClose() }} aria-hidden="true"><span /></motion.div>
        <div className="sheet-heading"><h2>{title}</h2><button onClick={onClose} aria-label="Закрыть"><X size={18} /></button></div>
        <div className="sheet-content">{children}</div>
      </motion.div>
    </div>}
  </AnimatePresence>
}
