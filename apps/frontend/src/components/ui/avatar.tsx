import { cva, type VariantProps } from 'class-variance-authority'
import { assetUrl } from '@lib/client'

const avatarVariants = cva(
  'grid shrink-0 place-items-center overflow-hidden rounded-full font-bold text-white uppercase',
  {
    variants: {
      size: {
        sm: 'size-9',
        md: 'size-10',
        lg: 'size-24 text-2xl',
        xl: 'size-32 text-xl min-[420px]:size-24 min-[420px]:text-base sm:size-32 sm:text-xl lg:size-[172px] lg:text-2xl',
      },
    },
    defaultVariants: { size: 'md' },
  }
)

export type AvatarProps = VariantProps<typeof avatarVariants> & {
  /** Avatar path from the API, or an absolute / blob URL (upload preview) */
  src?: string | null
  /** Used for the initials when there is no picture */
  name: string
  /** Initials computed by the API, if any */
  initials?: string | null
  className?: string
}

/** Round user picture, with the initials on a translucent disc when there is none. */
function Avatar({ src, name, initials, size, className }: AvatarProps) {
  return (
    <span className={avatarVariants({ size, className })}>
      {src ? (
        <img src={assetUrl(src)} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden className="grid size-full place-items-center bg-white/15">
          {initials || name.slice(0, 2)}
        </span>
      )}
    </span>
  )
}

export { Avatar }
