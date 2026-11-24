import type { AnyFieldApi } from '@tanstack/react-form'
import { cx } from 'class-variance-authority'
import type { ChangeEvent } from 'react'

function FieldInfo({ field }: { field: AnyFieldApi }) {
  return (
    <>
      {field.state.meta.isTouched && !field.state.meta.isValid ? (
        <em>{field.state.meta.errors.map((err) => err.message).join(',')}</em>
      ) : null}
      {field.state.meta.isValidating ? 'Validating...' : null}
    </>
  )
}

export interface InputProps {
  field: AnyFieldApi
  label: string
  type?: 'text' | 'file' | 'number' | 'password' | undefined
  classNameLabel?: string
  className?: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
}

const Input = ({ field, label, type = 'text', classNameLabel, className, onChange }: InputProps) => {
  return (
    <>
      <label className={cx("text-sm/6 font-medium", classNameLabel)} htmlFor={field.name}>
        {label}
      </label>
      <input
        className={cx(
          'mt-1 w-full rounded-custom border-none bg-white/70 px-3 py-1.5 text-sm/6',
          'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-yellow-custom cursor-pointer',
          className
        )}
        id={field.name}
        name={field.name}
        value={(type !== 'file') ? field.state.value : undefined}
        onBlur={field.handleBlur}
        type={type}
        onChange={onChange}
      />
      <FieldInfo field={field} />
    </>
  )
}

export { Input }
