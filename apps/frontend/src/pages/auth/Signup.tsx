import { z } from 'zod'
import { useForm, type AnyFieldApi } from '@tanstack/react-form'

export interface createUser {
  nickname: string
  email: string
  password: string
  confirm_password: string
  avatar: File | null | undefined
}

const defaultUser: createUser = {
  nickname: '',
  email: '',
  password: '',
  confirm_password: '',
  avatar: undefined,
}

const schemaZodUser = z
  .object({
    nickname: z.string().min(3).max(20),
    email: z.email(),
    password: z.string().min(8).max(32),
    confirm_password: z.string().min(8).max(32),
    avatar: z
      .file()
      .min(1)
      .max(12 * 1024 * 1024)
      .mime(['jpg', 'png', 'jpeg']),
  })
  .refine((data) => data.password == data.confirm_password, {
    error: "Password don't match",
    path: ['confirm_password'],
  })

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

const Signup = () => {
  const form = useForm({
    defaultValues: defaultUser,
    validators: {
      onChange: schemaZodUser,
    },
    onSubmit: async ({ value }) => {
      console.log(value)
    },
  })

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    form.handleSubmit()
  }
  return (
    <>
      <div className="flex min-h-screen flex-col">
        <h1 className='text-2xl font-bold'>Inscription bro</h1>
        <form onSubmit={onSubmit}>
          <div>
            <form.Field
              name="nickname"
              children={(field) => {
                return (
                  <>
                    <label htmlFor={field.name}>Nickname:</label>
                    <input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                    <FieldInfo field={field} />
                  </>
                )
              }}
            />
          </div>
          <div>
            <form.Field
              name="email"
              children={(field) => {
                return (
                  <>
                    <label htmlFor={field.name}>Email:</label>
                    <input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                    <FieldInfo field={field} />
                  </>
                )
              }}
            />
          </div>
          <div>
            <form.Field
              name="password"
              children={(field) => {
                return (
                  <>
                    <label htmlFor={field.name}>Password:</label>
                    <input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                    <FieldInfo field={field} />
                  </>
                )
              }}
            />
          </div>
          <div>
            <form.Field
              name="confirm_password"
              children={(field) => {
                return (
                  <>
                    <label htmlFor={field.name}>Confirm password:</label>
                    <input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                    <FieldInfo field={field} />
                  </>
                )
              }}
            />
          </div>
          <div>
            <form.Field
              name="avatar"
              children={(field) => {
                return (
                  <>
                    <label htmlFor={field.name}>avatar:</label>
                    <input
                      id={field.name}
                      type="file"
                      name={field.name}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.files?.[0])}
                    />
                    <FieldInfo field={field} />
                  </>
                )
              }}
            />
          </div>
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) => (
              <button type="submit" disabled={!canSubmit}>
                {isSubmitting ? '...' : 'Submit'}
              </button>
            )}
          />
        </form>
      </div>
    </>
  )
}

export default Signup
