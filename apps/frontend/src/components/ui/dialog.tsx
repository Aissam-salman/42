import type { ReactNode } from 'react'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'

export interface DialogProps {
  open: boolean
  /** Called on close (Escape, backdrop click, close button) with open = false */
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  closeLabel?: string
}

/** Centered modal with a title, a description and a close button. */
function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  closeLabel = 'Annuler',
}: DialogProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 min-h-dvh bg-dark-custom opacity-20 transition-opacity" />
        <BaseDialog.Popup className="fixed top-1/2 left-1/2 -mt-8 box-border flex w-[24rem] max-w-[calc(100vw-3rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 border border-dark-custom bg-white p-4 shadow-blue-custom transition-[transform,opacity]">
          <div>
            <BaseDialog.Title className="uppercase">{title}</BaseDialog.Title>
            {description && <BaseDialog.Description>{description}</BaseDialog.Description>}
            {children}
          </div>
          <div className="self-end">
            <BaseDialog.Close className="cursor-pointer">{closeLabel}</BaseDialog.Close>
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}

export { Dialog }
