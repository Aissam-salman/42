import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { type SubmitEvent } from 'react'
import { FieldInfo, Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { Surface } from '@components/ui/surface'
import { register } from '@lib/api'
import { useUserStore } from '@stores/auth-store'
import { NavLink, useNavigate } from 'react-router'
import { Link } from 'react-router'

export interface createUser {
  nickname: string
  email: string
  password: string
  confirm_password: string
  cgu: boolean
}

const defaultUser: createUser = {
  nickname: '',
  email: '',
  password: '',
  confirm_password: '',
  cgu: false,
}

const schemaZodUser = z
  .object({
    nickname: z.string().min(3).max(20),
    email: z.email(),
    password: z.string().min(8).max(32),
    confirm_password: z.string().min(8).max(32),
    cgu: z.boolean(),
  })
  .refine((data) => data.password == data.confirm_password, {
    error: "Password don't match",
    path: ['confirm_password'],
  })
  .refine((data) => data.cgu === true, {
    error: 'You must accept the term',
    path: ['cgu'],
  })

const Signup = () => {
  const login = useUserStore((state) => state.login)
  const navigate = useNavigate()
  const form = useForm({
    defaultValues: defaultUser,
    validators: {
      onSubmit: schemaZodUser,
      onSubmitAsync: async ({ value }) => {
        const [res, error] = await register(value)
        if (error) {
          if (error.isValidationError()) {
            const fields: Record<string, string> = {}
            for (const e of error.response.errors) {
              if (e.field === 'passwordConfirmation') {
                fields['confirm_password'] = e.message
              } else {
                fields[e.field] = e.message
              }
            }
            return { fields }
          }
          // A plain string is a form error; an object without `fields` would be shown as is
          return 'Server unavailable, try again later'
        }
        if (res.data.user && res.data.token) {
          login(res.data.user, res.data.token)
          navigate('/user-home')
          return undefined
        }
      },
    },
  })

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    form.handleSubmit()
  }

  return (
    <>
      <main className="background_home flex flex-1 flex-col gap-2 items-start p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-around landscape:max-lg:items-start lg:items-center">
        <div className="md:w-1/2">
          <h1 className="text-3xl text-yellow-custom shadow_custom sm:text-5xl md:text-7xl xl:text-9xl md:wrap-break-word">
            Cree un nouveau compte
          </h1>
          <p className="text-white font-medium landscape:max-lg:text-2xl md:text-2xl xl:text-4xl">
            C'est gratuit, test.
          </p>
        </div>
        <Surface className="mb-5 flex flex-col items-center justify-center gap-3 md:w-1/2">
          <h2 className="text-xl uppercase text-yellow-custom self-start lg:text-3xl">
            S'inscrire
          </h2>
          <form onSubmit={onSubmit} autoComplete="off">
            <div className="w-full max-w-md mb-2">
              <form.Field
                name="nickname"
                children={(field) => (
                  <Input
                    field={field}
                    label={"Nom d'utilisateur"}
                    placeholder={'pseudo'}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="w-full max-w-md mb-2">
              <form.Field
                name="email"
                children={(field) => (
                  <Input
                    field={field}
                    label={field.name}
                    placeholder={'you@exemple.fr'}
                    autoComplete="off"
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="w-full max-w-md mb-2">
              <form.Field
                name="password"
                children={(field) => (
                  <Input
                    type="password"
                    field={field}
                    label={'Mot de passe'}
                    placeholder={'************'}
                    autoComplete="new-password"
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="w-full max-w-md mb-2">
              <form.Field
                name="confirm_password"
                children={(field) => (
                  <Input
                    type="password"
                    field={field}
                    label={'confirmation mot de passe'}
                    placeholder={'************'}
                    autoComplete="new-password"
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="flex items-center gap-2 mb-8">
              <form.Field
                name="cgu"
                children={(field) => (
                  <div className="flex flex-col">
                    <input
                      type="checkbox"
                      id={field.name}
                      name={field.name}
                      onBlur={field.handleBlur}
                      checked={Boolean(field.state.value)}
                      onChange={(e) => field.handleChange(e.target.checked)}
                    />
                    <FieldInfo field={field} />
                  </div>
                )}
              />{' '}
              <label htmlFor="cgu" className="text-sm text-white xl:text-xl">
                Accept les CGU
              </label>
            </div>
            <div className="w-full max-w-md mb-12">
              <form.Subscribe
                selector={(state) => [state.canSubmit, state.isSubmitting, state.errorMap.onSubmit]}
                children={([canSubmit, isSubmitting, error]) => (
                  <div className="flex flex-col gap-2">
                    {/* Zod puts an object of field errors here: those already show under each input */}
                    {typeof error === 'string' ? (
                      <p className="text-sm text-red-500 xl:text-xl">{error}</p>
                    ) : null}
                    <Button
                      type="submit"
                      className="font-bold uppercase xl:text-xl xl:py-7"
                      disabled={!canSubmit}
                    >
                      {isSubmitting ? '...' : "s'inscrire"}
                    </Button>
                  </div>
                )}
              />
            </div>
          </form>
          <div className="text-white self-end xl:text-md">
            Deja un compte ?{' '}
            <Link className="underline text-blue-800" to="/login">
              Connexion
            </Link>
          </div>
        </Surface>
      </main>
      <footer className="w-full">
        <div className="flex items-center justify-center uppercase gap-6 text-white font-medium lg:text-xl 2xl:text-2xl">
          <NavLink to="/cgu" className="hover:cursor-pointer hover:underline">
            CGU
          </NavLink>
          <NavLink to="/rules" className="hover:cursor-pointer hover:underline">
            Contact
          </NavLink>
        </div>
      </footer>
    </>
  )
}

export default Signup
