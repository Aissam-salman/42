import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { type SubmitEvent } from 'react'
import { FieldInfo, Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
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
      onSubmitAsync: schemaZodUser,
    },
    onSubmit: async ({ value }) => {
      const [res, error] = await register(value)
      if (error) {
        return { form: 'Error server', fields: { nickname: 'Already used' } }
      }
      if (res.data.user && res.data.token) {
        login(res.data.user, res.data.token)
        navigate('/game')
      }
    },
  })

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    form.handleSubmit()
  }
  return (
    <>
      <main className="background_home flex flex-1 flex-col md:flex-row gap-2 items-start p-3">
        <div>
          <h1 className="text-2xl text-yellow-custom shadow_custom">Cree un nouveau compte</h1>
          <p className="text-white font-medium">C'est gratuit, test.</p>
        </div>
        <section className="mb-5 flex flex-col justify-center items-center gap-3 stroke-1 rounded-custom p-3 bg-white/20">
          <h2 className="text-xl uppercase text-yellow-custom self-start">S'inscrire</h2>
          <form onSubmit={onSubmit}>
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
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="flex item-center gap-2 mb-2">
              <form.Field
                name="cgu"
                children={(field) => (
                  <>
                    <input
                      type="checkbox"
                      id={field.name}
                      name={field.name}
                      onBlur={field.handleBlur}
                      checked={Boolean(field.state.value)}
                      onChange={(e) => field.handleChange(e.target.checked)}
                    />
                    <FieldInfo field={field} />
                  </>
                )}
              />{' '}
              <label htmlFor="cgu" className="text-sm text-white">
                Accept les CGU
              </label>
            </div>
            <div className="text-white text-right text-xs">
              Deja un compte ?{' '}
              <Link className="underline text-blue-800" to="/login">
                Connexion
              </Link>
            </div>
            <div className="w-full max-w-md py-2">
              <form.Subscribe
                selector={(state) => [state.canSubmit, state.isSubmitting]}
                children={([canSubmit, isSubmitting]) => (
                  <Button type="submit" className="font-bold" disabled={!canSubmit}>
                    {isSubmitting ? '...' : "S'inscrire"}
                  </Button>
                )}
              />
            </div>
          </form>
        </section>
      </main>
      <footer className="w-full">
        <div className="flex items-center justify-center gap-6">
          <NavLink
            to="/cgu"
            className="text-white text-sm font-medium hover:cursor-pointer uppercase hover:underline"
          >
            CGU
          </NavLink>
          <NavLink
            to="/rules"
            className="text-white text-sm font-medium hover:cursor-pointer uppercase hover:underline"
          >
            Langues
          </NavLink>
          <NavLink
            to="/rules"
            className="text-white text-sm font-medium hover:cursor-pointer uppercase hover:underline"
          >
            Contact
          </NavLink>
        </div>
      </footer>
    </>
  )
}

export default Signup
