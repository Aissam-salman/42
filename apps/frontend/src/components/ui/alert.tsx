import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

const alertVariants = cva('', {
  variants: {
    tone: {
      // On dark backgrounds (game panels, chat)
      error: 'font-bold text-red-custom',
      // On light or colorful backgrounds, where red-custom lacks contrast
      'error-contrast': 'font-medium text-red-950',
      // On the split blue / yellow / red background, where only white stays readable
      'error-on-color': 'font-bold text-white',
      info: 'font-medium text-white',
    },
  },
  defaultVariants: { tone: 'error' },
})

export type AlertProps = HTMLAttributes<HTMLParagraphElement> & VariantProps<typeof alertVariants>

/** Inline message under a form or an action. Errors are announced at once, info politely. */
function Alert({ tone, className, ...props }: AlertProps) {
  const role = tone === 'info' ? 'status' : 'alert'
  return <p role={role} className={alertVariants({ tone, className })} {...props} />
}

export { Alert }
