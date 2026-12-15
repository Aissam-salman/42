import type { HTMLAttributes } from 'react'
import { cx } from 'class-variance-authority'

export type SurfaceProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'aside'
}

/** Translucent white block of the account and auth pages (`.surface` in index.css). */
function Surface({ as: Tag = 'section', className, ...props }: SurfaceProps) {
  return <Tag className={cx('surface', className)} {...props} />
}

export { Surface }
