import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useState, type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { useUserStore } from '@stores/auth-store'
import { NavLink, useNavigate } from 'react-router'
import { signin, verifyTwoFA } from '@lib/api'
import { Link } from 'react-router'
import { Dialog } from '@components/ui/dialog'
import { OtpInput } from '@components/ui/otp-input'
import { Surface } from '@components/ui/surface'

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
          navigate('/user-home')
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
    navigate('/user-home')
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
  return (
    <>
      <main className="background_home flex flex-1 flex-col gap-2 items-center p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-center">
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
        <Surface className="mb-5 flex flex-col items-center justify-center gap-3 md:w-1/2">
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
            {errorExpired ? <div className="text-red-500">{errorExpired}: retry</div> : null}
            <div className="w-full max-w-md py-6">
              <form.Subscribe
                selector={(state) =>
                  [
                    state.canSubmit,
                    state.isSubmitting,
                    state.errorMap.onSubmit,
                    state.isDirty,
                  ] as const
                }
                children={([canSubmit, isSubmitting, error, isDirty]) => (
                  <>
                    {typeof error === 'string' ? (
                      <p className="text-sm text-red-500 xl:text-xl">{error}</p>
                    ) : null}
                    <Button
                      type="submit"
                      className="font-bold uppercase xl:text-xl xl:py-7"
                      disabled={!canSubmit || !isDirty}
                    >
                      {isSubmitting ? '...' : 'login'}
                    </Button>
                  </>
                )}
              />
            </div>
          </form>
          <div className="text-white self-end xl:text-md">
            Pas de compte ?{' '}
            <Link className="underline text-blue-800" to="/signup">
              S'inscrire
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

export default Login
