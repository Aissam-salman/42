import type { FormHTMLAttributes } from 'react'
import { cx } from 'class-variance-authority'

export type PanelProps = FormHTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section' | 'form'
}

/**
 * Dark game panel (`.panel` in index.css). It has no border color: give one in className
 * (border-white, border-blue-custom...).
 */
function Panel({ as: Tag = 'div', className, ...props }: PanelProps) {
  return <Tag className={cx('panel', className)} {...props} />
}

export { Panel }
