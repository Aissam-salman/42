import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

const buttonVariants = cva(
  `inline-flex shrink-0 items-center justify-center
  rr border border-transparent
  transition-all outline-none select-none disabled:pointer-events-none
  disabled:opacity-50 focus-visible:border-ring focus-visible:ring-3
  focus-visible:ring-red-custom cursor-pointer [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4`,
  {
    variants: {
      variant: {
        default: 'bg-primary text-medium text-sm text-primary-foreground hover:bg-primary/80',
        secondary: 'bg-secondary text-medium text-sm text-primary-foreground hover:bg-primary/80',
        link: 'text-medium text-sm text-secondary-foreground',
        alternative:
          'bg-primary uppercase sm:text-xl font-bold text-dark-custom shadow_custom hover:bg-primary/80',
        destructive: 'bg-red-500/40 text-red-500 xl:text-xl',
      },
      size: {
        default: 'h-8 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        lg: 'h-12 px-5 text-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        xxl: 'text-3xl h-22 gap-5.5 px-12.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        home: 'py-[10px] px-[34px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  className?: string
  children: ReactNode
} & VariantProps<typeof buttonVariants>

function Button({
  className,
  type = 'button',
  variant,
  size,
  children,
  ...buttonProps
}: ButtonProps) {
  return (
    <button type={type} className={buttonVariants({ variant, size, className })} {...buttonProps}>
      {children}
    </button>
  )
}

export { Button }
