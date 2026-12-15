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
        default:
          'bg-primary text-medium text-sm text-primary-foreground hover:bg-primary/80 motion-safe:active:translate-y-px',
        secondary: 'bg-secondary text-medium text-sm text-primary-foreground hover:bg-primary/80',
        link: 'text-medium text-sm text-secondary-foreground',
        // A key to press: rises on hover (longer hard shadow), sinks on click
        alternative:
          'bg-primary uppercase sm:text-xl font-bold text-dark-custom drop-shadow-[0_4px_0_#000] hover:drop-shadow-[0_6px_0_#000] active:drop-shadow-[0_1px_0_#000] motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-[3px] duration-100',
        destructive: 'bg-red-500/40 text-red-500 xl:text-xl',
        // In-game secondary button. The white frame is an inset shadow: a border-white would clash
        // with the base border-transparent (no tailwind-merge here).
        game: 'bg-dark-custom/75 font-display text-lg tracking-wider text-white uppercase shadow-[inset_0_0_0_2px_#fff] hover:-translate-y-px hover:bg-dark-custom active:translate-y-px',
      },
      size: {
        default: 'h-8 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        lg: 'h-12 px-5 text-lg has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        xxl: 'text-3xl h-22 gap-5.5 px-12.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        home: 'py-[10px] px-[34px]',
        // With variant game: small in-game button, smaller on a short screen
        game: 'px-3 py-1 short:px-2 short:py-0.5 short:text-sm',
        // With variant alternative: main in-game action (play, next round...)
        big: 'h-12 px-5 text-lg font-display tracking-wider short:h-9 short:px-4 short:text-base',
        // Square button holding only an icon: give it an aria-label
        icon: "size-10 p-0 [&_svg:not([class*='size-'])]:size-5",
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
