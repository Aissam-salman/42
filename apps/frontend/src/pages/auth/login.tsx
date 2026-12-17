import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useState, useEffect, type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { useUserStore } from '@stores/auth-store'
import { useNavigate } from 'react-router'
import { signin, verifyTwoFA } from '@lib/api'
import { Link } from 'react-router'
import { Dialog } from '@components/ui/dialog'
import { OtpInput } from '@components/ui/otp-input'
import { Alert } from '@components/ui/alert'
import { AuthShell } from '@components/auth-shell'

const OTP_LENGTH = 6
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
  const token = useUserStore((state) => state.token)
  const loginStore = useUserStore((state) => state.login)
  const tempToken = useUserStore((state) => state.tempToken)
  const setTempToken = useUserStore((state) => state.setTempToken)
  const logout = useUserStore((state) => state.logout)
  const [code, setCode] = useState('')
  const [open, setOpen] = useState<boolean>(false)
  const [error2FA, setError2FA] = useState<string>('')
  const [errorExpired, setErrorExpired] = useState<string>('')

  const navigate = useNavigate()
  const form = useForm({
    defaultValues: defaultUser,
    validators: {
      onSubmit: schemaZodUser,
      onSubmitAsync: async ({ value }) => {
        setErrorExpired('')
        const [res, error] = await signin(value)
        if (error) {
          if (error.isValidationError()) {
            const fields: Record<string, string> = {}
            for (const e of error.response.errors) {
              fields[e.field] = e.message
            }
            return { fields }
          }
          if (error.isStatus(400)) {
            return 'Invalid user credentials'
          }
          return 'Server unavailable, try again later'
        }
        if (res.data.requires2fa) {
          setTempToken(res.data.token) //WARN: set temptoken and status standby !
          setOpen(true)
          return
        } else {
          loginStore(res.data.user, res.data.token)
          return
        }
      },
    },
  })

  const handleOTP = async (value: string) => {
    const [res, err] = await verifyTwoFA(value, tempToken ?? '')
    if (err) {
      if (err.isStatus(401)) {
        setError2FA(err.response.message)
        setCode('')
      } else if (err.isStatus(410)) {
        setErrorExpired(err.response.message)
        setCode('')
        setError2FA('')
        logout()
        setOpen(false)
        return
      } else if (err.isStatus(429)) {
        setError2FA(err.response.message)
        form.reset()
        logout()
        setTimeout(() => {
          navigate('/')
        }, 3000)
      } else {
        setError2FA(err.message)
      }
      return
    }
    loginStore(res.data.user, res.data.token)
    setOpen(false)
    setCode('')
    setError2FA('')
    return
  }

  const handleCancel = async () => {
    setOpen(false)
    setCode('')
    setError2FA('')
    logout()
  }

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    form.handleSubmit()
  }

  // Already logged in, or just logged in: the token is set by the store
  useEffect(() => {
    if (token) navigate('/user-home', { replace: true })
  }, [token, navigate])

  return (
    <AuthShell title="Content de te revoir" tagline="Ton aura t'attend sur la table.">
      <Dialog
        open={open}
        onOpenChange={handleCancel}
        title="Double authentification"
        description="Entre le code de ton application d'authentification"
      >
        <OtpInput
          length={OTP_LENGTH}
          value={code}
          onValueChange={setCode}
          onValueComplete={handleOTP}
          label="Verification code"
          hint="Entre le code 6 chiffres fournit par ton application d'authentification."
          error={error2FA}
        />
      </Dialog>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <h2 className="font-display text-4xl tracking-wide text-yellow-custom uppercase text-shadow-hard">
          Connexion
        </h2>
        <div className="flex flex-col gap-1">
          <form.Field
            name="email"
            children={(field) => (
              <Input
                field={field}
                label="Email"
                autoComplete="email"
                placeholder="toi@exemple.fr"
                onChange={(e) => field.handleChange(e.target.value)}
              />
            )}
          />
        </div>
        <div className="flex flex-col gap-1">
          <form.Field
            name="password"
            children={(field) => (
              <Input
                type="password"
                field={field}
                label="Mot de passe"
                autoComplete="current-password"
                onChange={(e) => field.handleChange(e.target.value)}
              />
            )}
          />
        </div>
        {errorExpired ? <Alert>{errorExpired} : réessaie.</Alert> : null}
        <form.Subscribe
          selector={(state) =>
            [state.canSubmit, state.isSubmitting, state.errorMap.onSubmit, state.isDirty] as const
          }
          children={([canSubmit, isSubmitting, error, isDirty]) => (
            <div className="mt-2 flex flex-col gap-3">
              {typeof error === 'string' ? <Alert>{error}</Alert> : null}
              <Button
                type="submit"
                variant="alternative"
                size="big"
                className="w-full"
                disabled={!canSubmit || !isDirty}
              >
                {isSubmitting ? 'Connexion...' : 'Se connecter'}
              </Button>
            </div>
          )}
        />
        <p className="text-center text-white/80">
          Pas de compte ?{' '}
          <Link
            className="font-bold text-yellow-custom underline-offset-4 hover:underline"
            to="/signup"
          >
            S'inscrire
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}

export default Login
