import type { HTMLAttributes } from 'react'
import { cx } from 'class-variance-authority'

export type BadgeProps = HTMLAttributes<HTMLSpanElement>

/** Small red pill for a counter (unread messages...). Position it with className. */
function Badge({ className, ...props }: BadgeProps) {
  return (
    <span
      className={cx(
        'grid h-5 min-w-5 place-items-center rounded-full bg-red-custom px-1 text-xs font-bold text-dark-custom shadow-[2px_2px_0_#000]',
        className
      )}
      {...props}
    />
  )
}

export { Badge }
