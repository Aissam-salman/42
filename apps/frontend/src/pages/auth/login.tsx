import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useId, useState, type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { useUserStore } from '@stores/auth-store'
import { NavLink, useNavigate } from 'react-router'
import { signin, verifyTwoFA } from '@lib/api'
import { Link } from 'react-router'
import { Dialog, OTPField } from '@base-ui/react'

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
  const id = useId()
  const descriptionId = `${id}-description`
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
          navigate('/game')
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
    navigate('/game')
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
        <Dialog.Root open={open} onOpenChange={handleCancel}>
          <Dialog.Portal>
            <Dialog.Backdrop
              className={'fixed min-h-dvh inset-0 bg-dark-custom opacity-20 transition-opacity'}
            />
            <Dialog.Popup
              className={
                'box-border flex flex-col gap-4 fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[24rem] max-w-[calc(100vw - 3rem)] -mt-8 p-4 border border-dark-custom bg-white shadow-blue-custom transition-transform transition-opacity'
              }
            >
              <div className={''}>
                <Dialog.Title className={'uppercase'}>Double authentification</Dialog.Title>
                <Dialog.Description>
                  Entre le code de ton application d'authentification
                </Dialog.Description>
                <div className={'flex flex-col items-start gap-1 w-full max-w-80'}>
                  <label htmlFor={id} className={'text-sm leading-5 font-bold text-dark-custom'}>
                    Verification code
                  </label>
                  <OTPField.Root
                    id={id}
                    length={OTP_LENGTH}
                    aria-describedby={descriptionId}
                    className={'flex gap-2 w-full'}
                    autoSubmit={true}
                    onValueComplete={handleOTP}
                    onValueChange={setCode}
                    value={code}
                  >
                    {Array.from({ length: OTP_LENGTH }, (_, index) => (
                      <OTPField.Input
                        key={index}
                        className={
                          'box-border border border-dark-custom m-0 p-0 w-10 h-10 rounded-none text-center bg-white text-dark-custom focus:outline-2 focus:-outline-offset-1'
                        }
                        aria-label={
                          index === 0 ? undefined : `Character ${index + 1} of ${OTP_LENGTH}`
                        }
                      />
                    ))}
                  </OTPField.Root>
                  <p id={descriptionId} className="m-0 text-sm leading-5 text-dark-custom">
                    Entre le code 6 chiffres fournit par ton application d'authentification.
                  </p>
                  {error2FA ? <div className="text-red-500">{error2FA}</div> : null}
                </div>
              </div>
              <div className={'self-end'}>
                <Dialog.Close onClick={handleCancel}>Annuler</Dialog.Close>
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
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
            <Link className="underline text-blue-800" to="/login">
              S'inscrire
            </Link>
          </div>
        </section>
      </main>
      <footer className="w-full">
        <div className="flex items-center justify-center uppercase gap-6 text-white font-medium lg:text-xl 2xl:text-2xl">
          <NavLink to="/cgu" className="hover:cursor-pointer hover:underline">
            CGU
          </NavLink>
          <NavLink to="/rules" className="hover:cursor-pointer hover:underline">
            Langues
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
