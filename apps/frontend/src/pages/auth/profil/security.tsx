import { useUserStore } from '@stores/auth-store'
import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useId, useState, type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { Link, useNavigate, unstable_useRouterState as useRouterState } from 'react-router'
import { Switch } from '@base-ui/react/switch'
import { Dialog } from '@base-ui/react/dialog'
import {
  disableTwoFA, enableTwoFA, generateTwoFA, getCurrentUserWithToken, updatePassword
} from '@/lib/api'
import { OTPField } from '@base-ui/react/otp-field'

const OTP_LENGTH = 6

export interface updateUserPassword {
  password: string
  confirm_password: string
  old_password: string
}

const schemaZodUser = z
  .object({
    password: z.string(),
    confirm_password: z.string(),
    old_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    error: "Password don't match",
    path: ['confirm_password'],
  })

type switchState = 'activate' | 'disable' | 'loading'

const Security = () => {
  const id = useId()
  const descriptionId = `${id}-description`
  const user = useUserStore((state) => state.user)
  const { active } = useRouterState()
  const state: switchState = user?.isTwoFactorEnabled ? 'activate' : 'disable'
  const [isEnable2fa, setIsEnable2fa] = useState<switchState | undefined>(state)
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('')
  const [secret, setSecret] = useState<string>('')
  const setUser = useUserStore((state) => state.setUser)
  const [code, setCode] = useState('')
  const [open, setOpen] = useState<boolean>(false)
  const [error2FA, setError2FA] = useState<string>('')
  const logout = useUserStore((state) => state.logout)
  const navigate = useNavigate()

  const defaultUser: updateUserPassword = {
    password: '',
    confirm_password: '',
    old_password: '',
  }

  const formChangePassword = useForm({
    defaultValues: defaultUser,
    validators: {
      onSubmit: schemaZodUser,
      onSubmitAsync: async ({ value }) => {
        console.log('form', value)
        const [res, error] = await updatePassword(value)
        if (error) {
          if (error.isValidationError()) {
            // Back field names -> form field names (inverse of the mapping in api.ts)
            const backToForm: Record<string, keyof updateUserPassword> = {
              currentPassword: 'old_password',
              newPassword: 'password',
              newPasswordConf: 'confirm_password',
            }
            const fields: Record<string, string> = {}
            for (const e of error.response.errors) {
              fields[backToForm[e.field] ?? e.field] = e.message
            }
            return { fields }
          }
          if (error.isStatus(400)) {
            return error.response.message
          }
          return 'Server unavailable, try again later'
        }
        void res
        formChangePassword.reset({
          old_password: '',
          confirm_password: '',
          password: '',
        })
        logout()
        navigate('/')
      },
    },
  })

  if (!user) {
    return
  }

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    formChangePassword.handleSubmit()
  }

  const onChange2fa = async (checked: boolean) => {
    setIsEnable2fa('loading')
    if (checked) {
      const [res, err] = await generateTwoFA()
      if (err) {
        setError2FA(err.message)
        setCode('')
        setIsEnable2fa('disable')
        return
      }
      setQrCodeUrl(res.data.qrCodeUrl)
      setSecret(res.data.secret)
    }
    setOpen(true)
    setError2FA('')
  }

  const handleOTP = async (value: string) => {
    if (user.isTwoFactorEnabled) {
      const [res, err] = await disableTwoFA(value)
      if (err) {
        setIsEnable2fa('activate')
        setCode('')
        setError2FA(err.message)
        return
      }
      setIsEnable2fa('disable')
      console.log(res.data.message)
    } else {
      const [res, err] = await enableTwoFA(value)
      if (err) {
        setIsEnable2fa('disable')
        setCode('')
        setError2FA(err.message)
        return
      }
      console.log(res.data.message)
      setIsEnable2fa('activate')
    }
    const [resa, error] = await getCurrentUserWithToken()
    if (error) {
      setError2FA(error.message)
      setCode('')
      return
    }
    setUser(resa.data)
    setOpen(false)
    setCode('')
    setError2FA('')
    return
  }

  const handleCancel = async () => {
    setOpen(false)
    if (user.isTwoFactorEnabled) {
      setIsEnable2fa('activate')
    } else {
      setIsEnable2fa('disable')
    }
    setCode('')
    setError2FA('')
  }

  return (
    <>
      <main className="background_home flex flex-col gap-2 items-center p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-center">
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
                {user.isTwoFactorEnabled == false ? (
                  <div>
                    Scan le QR code pour relier ce compte:
                    <br />
                    <img src={qrCodeUrl} alt="qr code" />
                    <p>impossible de scanner copier: {secret}</p>
                  </div>
                ) : null}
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
        <aside className="flex flex-col self-start stroke-1 rr p-3 xl:p-5 bg-white/20 md:w-1/4 w-full">
          <Link
            to="/account"
            className={
              active.location.pathname === '/account'
                ? 'text-yellow-custom font-bold'
                : 'text-white'
            }
          >
            Parametre
          </Link>
          <Link
            to="/account/security"
            className={
              active.location.pathname === '/account/security'
                ? 'text-yellow-custom font-bold'
                : 'text-white'
            }
          >
            Securite
          </Link>
        </aside>
        <section className="mb-5 flex flex-col justify-center items-center gap-3 stroke-1 rr p-3 xl:p-5 bg-white/20 md:w-1/2">
          <h2 className="text-3xl uppercase text-yellow-custom shadow_custom lg:text-5xl mb-6">
            Parametre de securite
          </h2>
          <div className="w-full max-w-md flex mb-6">
            <label
              htmlFor="double-auth"
              className="flex items-center gap-2 leading-5 uppercase text-white font-bold text-lg"
            >
              <Switch.Root
                id="double-auth"
                onCheckedChange={onChange2fa}
                disabled={isEnable2fa === 'loading'}
                checked={isEnable2fa === 'activate' ? true : false}
                className="flex box-border shrink border-2 border-red-custom rounded-custom p-0.5 w-10 h-5 bg-transparent transition-colors data-checked:bg-white focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <Switch.Thumb className="w-3.5 h-3 bg-red-custom rounded-[3px] transition-all data-checked:translate-x-4.5" />
              </Switch.Root>
              Double authentification
            </label>
            {error2FA && open === false ? <div className="text-red-500">{error2FA}</div> : null}
          </div>
          <div className="h-0.5 w-full bg-white/30 mb-6"></div>
          <form onSubmit={onSubmit}>
            <h3 className="text-3xl text-yellow-custom mb-6">Changer de mot de passe</h3>
            <div className="w-full max-w-md mb-2">
              <formChangePassword.Field
                name="old_password"
                children={(field) => (
                  <Input
                    field={field}
                    type="password"
                    label={'Ancien mot de passe'}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="w-full max-w-md mb-2">
              <formChangePassword.Field
                name="password"
                children={(field) => (
                  <Input
                    field={field}
                    label={'Nouveau mot de passe'}
                    type="password"
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="w-full max-w-md mb-2">
              <formChangePassword.Field
                name="confirm_password"
                children={(field) => (
                  <Input
                    field={field}
                    label={'Confirmer le mot de passe'}
                    type="password"
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                )}
              />
            </div>
            <div className="w-full max-w-md mb-12">
              <formChangePassword.Subscribe
                selector={(state) =>
                  [
                    state.canSubmit,
                    state.isSubmitting,
                    state.errorMap.onSubmit,
                    state.isDirty,
                  ] as const
                }
                children={([canSubmit, isSubmitting, error, isDirty]) => (
                  <div className="flex flex-col gap-2">
                    {/* Zod puts an object of field errors here: those already show under each input */}
                    {typeof error === 'string' ? (
                      <p className="text-sm text-red-500 xl:text-xl">{error}</p>
                    ) : null}
                    <Button
                      type="submit"
                      className="font-bold uppercase xl:text-xl xl:py-7"
                      disabled={!canSubmit || !isDirty}
                    >
                      {isSubmitting ? 'Enregistre...' : 'Enregistrer'}
                    </Button>
                    <Button
                      type="button"
                      disabled={!isDirty || isSubmitting}
                      onClick={() => formChangePassword.reset()}
                      variant="secondary"
                      className="uppercase font-bold xl:text-xl xl:py-7"
                    >
                      Annuler
                    </Button>
                  </div>
                )}
              />
            </div>
          </form>
        </section>
      </main>
    </>
  )
}

export default Security
