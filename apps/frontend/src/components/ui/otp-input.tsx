import { useId } from 'react'
import { OTPField } from '@base-ui/react/otp-field'

export interface OtpInputProps {
  length?: number
  value: string
  onValueChange: (value: string) => void
  /** Called once every box is filled */
  onValueComplete: (value: string) => void
  label: string
  hint?: string
  error?: string | null
}

/** One box per character (2FA codes...), submitted automatically when full. */
function OtpInput({
  length = 6,
  value,
  onValueChange,
  onValueComplete,
  label,
  hint,
  error,
}: OtpInputProps) {
  const id = useId()
  const hintId = useId()

  return (
    <div className="flex w-full max-w-80 flex-col items-start gap-1">
      <label htmlFor={id} className="text-sm leading-5 font-bold text-dark-custom">
        {label}
      </label>
      <OTPField.Root
        id={id}
        length={length}
        aria-describedby={hint ? hintId : undefined}
        className="flex w-full gap-2"
        autoSubmit={true}
        onValueComplete={onValueComplete}
        onValueChange={onValueChange}
        value={value}
      >
        {Array.from({ length }, (_, index) => (
          <OTPField.Input
            key={index}
            className="m-0 box-border h-10 w-10 rounded-none border border-dark-custom bg-white p-0 text-center text-dark-custom focus:outline-2 focus:-outline-offset-1"
            aria-label={index === 0 ? undefined : `Character ${index + 1} of ${length}`}
          />
        ))}
      </OTPField.Root>
      {hint && (
        <p id={hintId} className="m-0 text-sm leading-5 text-dark-custom">
          {hint}
        </p>
      )}
      {error ? <div className="text-red-500">{error}</div> : null}
    </div>
  )
}

export { OtpInput }
