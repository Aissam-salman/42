import { Button, type ButtonProps } from '@components/ui/button'

export function BigButton(props: Omit<ButtonProps, 'variant' | 'size' | 'className'>) {
  return (
    <Button
      variant="alternative"
      size="lg"
      className="font-display tracking-wider short:h-9 short:px-4 short:text-base"
      {...props}
    />
  )
}
