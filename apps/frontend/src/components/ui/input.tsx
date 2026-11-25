import type { AnyFieldApi } from '@tanstack/react-form'
import { cx } from 'class-variance-authority'
import type { ChangeEvent, InputHTMLAttributes } from 'react'

export function FieldInfo({ field }: { field: AnyFieldApi }) {
  const toText  = (err: unknown) => typeof err == 'string' ? err : (err as { message?: string})?.message

  return (
    <div className='text-sm text-white'>
      {field.state.meta.isTouched && !field.state.meta.isValid ? (
        <em className='text-sm text-red-500'>{field.state.meta.errors.map(toText).join(', ')}</em>
      ) : null}
      {field.state.meta.isValidating ? 'Validating...' : null}
    </div>
  )
}

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  field: AnyFieldApi
  label: string
  type?: 'text' | 'file' | 'number' | 'password' | undefined
  classNameLabel?: string
  className?: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
}

const Input = ({ field, label, type = 'text', classNameLabel, className, onChange, ...inputProps }: InputProps) => {
  return (
    <>
      <label className={cx("text-sm font-bold uppercase text-white xl:text-xl", classNameLabel)} htmlFor={field.name}>
        {label}
      </label>
      <input
        className={cx(
          'mt-0.5 w-full rounded-custom border-2 border-white bg-black/80 px-2 py-1.5 text-sm text-white lg:mt-1 lg:text-xl',
          'focus-visible:border-ring placeholder:text-gray-500 focus-visible:ring-1 focus-visible:ring-yellow-custom cursor-pointer',
          className
        )}
        id={field.name}
        name={field.name}
        value={(type !== 'file') ? field.state.value : undefined}
        onBlur={field.handleBlur}
        type={type}
        onChange={onChange}
        {...inputProps}
      />
      <FieldInfo field={field} />
    </>
  )
}

export { Input }
