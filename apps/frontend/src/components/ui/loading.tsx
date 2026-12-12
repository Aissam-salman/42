import { LoaderCircle } from 'lucide-react'
import { cx } from 'class-variance-authority'

export interface LoadingProps {
  label?: string
  className?: string
}

/** Spinner with a text, announced to screen readers. */
function Loading({ label = 'Chargement…', className }: LoadingProps) {
  return (
    <p role="status" className={cx('flex items-center justify-center gap-2', className)}>
      <LoaderCircle aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />
      {label}
    </p>
  )
}

export { Loading }
