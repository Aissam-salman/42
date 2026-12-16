import { Separator as BaseSeparator } from '@base-ui/react/separator'
import { cx } from 'class-variance-authority'

export interface SeparatorProps {
  className?: string
}

/** Thin horizontal line between two sections. Add the spacing with className (mb-6...). */
function Separator({ className }: SeparatorProps) {
  return <BaseSeparator className={cx('h-0.5 w-full bg-white/30', className)} />
}

export { Separator }
