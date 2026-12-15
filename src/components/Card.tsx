import type { HTMLAttributes } from 'react'

/** Спокойная поверхность для контента; стекло оставлено навигации и контролам. */
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`surface-card ${className}`} {...props} />
}
