import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { useUserStore } from '@stores/auth-store'
import { NavLink, useNavigate } from 'react-router'
import { signin } from '@lib/api'
import { Link } from 'react-router'

export interface loginUser {
  email: string
  password: string
}

const defaultUser: loginUser = {
  email: '',
  password: '',
}

const schemaZodUser = z.object({
  email: z.email(),
  password: z.string().min(8).max(32),
})

const Login = () => {
  const loginStore = useUserStore((state) => state.login)
  const navigate = useNavigate()
  const form = useForm({
    defaultValues: defaultUser,
    validators: {
      onSubmit: schemaZodUser,
      onSubmitAsync: async ({ value }) => {
            const [res, error] = await signin(value)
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
              return { form: 'Server unavailable, try again later'}
            }
            if (res.data.user && res.data.token) {
              loginStore(res.data.user, res.data.token)
              navigate('/game')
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
          <main className="background_home flex flex-1 flex-col gap-2 items-center p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-center">
          <section className="mb-5 flex flex-col justify-center items-center gap-3 stroke-1 rr p-3 xl:p-5 bg-white/20 md:w-1/2">
            <h2 className="text-xl uppercase text-yellow-custom lg:text-3xl">Connexion</h2>
            <form onSubmit={onSubmit}>
              <div className="w-full max-w-md mb-2">
                <form.Field
                  name="email"
                  children={(field) => (
                    <Input
                      field={field}
                      label={field.name}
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
                      label={field.name}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  )}
                />
              </div>
              <Link to="/login"></Link>
              <div className="w-full max-w-md py-6">
                <form.Subscribe
                  selector={(state) => [state.canSubmit, state.isSubmitting]}
                  children={([canSubmit, isSubmitting]) => (
                    <Button
                      type="submit"
                      className="font-bold uppercase xl:text-xl xl:py-7"
                      disabled={!canSubmit}
                    >
                      {isSubmitting ? '...' : 'login'}
                    </Button>
                  )}
                />
              </div>
            </form>
            <div className="text-white self-end xl:text-md">
              Pas de compte ?{' '}
              <Link className="underline text-blue-800" to="/login">
                S'inscrire
              </Link>
            </div>
          </section>
        </main>
        <footer className="w-full">
          <div className="flex items-center justify-center uppercase gap-6 text-white font-medium lg:text-xl 2xl:text-2xl">
            <NavLink
              to="/cgu"
              className="hover:cursor-pointer hover:underline"
            >
              CGU
            </NavLink>
            <NavLink
              to="/rules"
              className="hover:cursor-pointer hover:underline"
            >
              Langues
            </NavLink>
            <NavLink
              to="/rules"
              className="hover:cursor-pointer hover:underline"
            >
              Contact
            </NavLink>
          </div>
        </footer>
    </>
  )
}

export default Login
