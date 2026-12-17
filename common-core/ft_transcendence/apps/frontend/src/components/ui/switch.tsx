import { Switch as BaseSwitch } from '@base-ui/react/switch'

export interface SwitchProps {
  id?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}

/** On / off toggle. Wrap it in a <label> with its text. */
function Switch({ id, checked, onCheckedChange, disabled }: SwitchProps) {
  return (
    <BaseSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={(next) => onCheckedChange(next)}
      disabled={disabled}
      className="box-border flex h-5 w-10 shrink-0 rounded-custom border-2 border-red-custom bg-transparent p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 data-checked:bg-white"
    >
      <BaseSwitch.Thumb className="h-3 w-3.5 rounded-[3px] bg-red-custom transition-all data-checked:translate-x-4.5" />
    </BaseSwitch.Root>
  )
}

export { Switch }
