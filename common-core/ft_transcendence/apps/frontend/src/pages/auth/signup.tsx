import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { type SubmitEvent } from 'react'
import { FieldInfo, Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { Alert } from '@components/ui/alert'
import { AuthShell } from '@components/auth-shell'
import { register } from '@lib/api'
import { useUserStore } from '@stores/auth-store'
import { useNavigate } from 'react-router'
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
    <AuthShell title="Rejoins la battle" tagline="Crée ton compte en 30 secondes, c'est gratuit.">
      <form onSubmit={onSubmit} autoComplete="off" className="flex flex-col gap-4">
        <h2 className="font-display text-4xl tracking-wide text-yellow-custom uppercase text-shadow-hard">
          Inscription
        </h2>
        <div className="flex flex-col gap-1">
          <form.Field
            name="nickname"
            children={(field) => (
              <Input
                field={field}
                label="Nom d'utilisateur"
                placeholder="pseudo"
                autoComplete="nickname"
                onChange={(e) => field.handleChange(e.target.value)}
              />
            )}
          />
        </div>
        <div className="flex flex-col gap-1">
          <form.Field
            name="email"
            children={(field) => (
              <Input
                field={field}
                label="Email"
                placeholder="toi@exemple.fr"
                autoComplete="email"
                onChange={(e) => field.handleChange(e.target.value)}
              />
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <form.Field
              name="password"
              children={(field) => (
                <Input
                  type="password"
                  field={field}
                  label="Mot de passe"
                  placeholder="8 caractères min."
                  autoComplete="new-password"
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            />
          </div>
          <div className="flex flex-col gap-1">
            <form.Field
              name="confirm_password"
              children={(field) => (
                <Input
                  type="password"
                  field={field}
                  label="Confirmation"
                  placeholder="••••••••"
                  autoComplete="new-password"
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            />
          </div>
        </div>
        <form.Field
          name="cgu"
          children={(field) => (
            <div className="flex flex-col gap-1">
              <label
                htmlFor={field.name}
                className="flex cursor-pointer items-center gap-3 text-white"
              >
                <input
                  type="checkbox"
                  id={field.name}
                  name={field.name}
                  onBlur={field.handleBlur}
                  checked={Boolean(field.state.value)}
                  onChange={(e) => field.handleChange(e.target.checked)}
                  className="size-5 shrink-0 cursor-pointer accent-yellow-custom"
                />
                <span>
                  J'accepte les{' '}
                  <Link
                    to="/cgu"
                    target="_blank"
                    className="font-bold text-yellow-custom underline-offset-4 hover:underline"
                  >
                    CGU
                  </Link>
                </span>
              </label>
              <FieldInfo field={field} />
            </div>
          )}
        />
        <form.Subscribe
          selector={(state) => [state.canSubmit, state.isSubmitting, state.errorMap.onSubmit]}
          children={([canSubmit, isSubmitting, error]) => (
            <div className="mt-2 flex flex-col gap-3">
              {/* Zod puts an object of field errors here: those already show under each input */}
              {typeof error === 'string' ? <Alert>{error}</Alert> : null}
              <Button
                type="submit"
                variant="alternative"
                size="big"
                className="w-full"
                disabled={!canSubmit}
              >
                {isSubmitting ? 'Création...' : 'Créer mon compte'}
              </Button>
            </div>
          )}
        />
        <p className="text-center text-white/80">
          Déjà un compte ?{' '}
          <Link
            className="font-bold text-yellow-custom underline-offset-4 hover:underline"
            to="/login"
          >
            Connexion
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

export default Signup
