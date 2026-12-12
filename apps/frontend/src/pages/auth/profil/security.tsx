import { useUserStore } from '@stores/auth-store'
import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useState, type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { Link, useNavigate, unstable_useRouterState as useRouterState } from 'react-router'
import { Switch } from '@components/ui/switch'
import { Dialog } from '@components/ui/dialog'
import { OtpInput } from '@components/ui/otp-input'
import { Surface } from '@components/ui/surface'
import { Separator } from '@components/ui/separator'
import {
  disableTwoFA, enableTwoFA, generateTwoFA, getCurrentUserWithToken, updatePassword
} from '@/lib/api'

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
        <Dialog
          open={open}
          onOpenChange={handleCancel}
          title="Double authentification"
          description="Entre le code de ton application d'authentification"
        >
          {user.isTwoFactorEnabled == false ? (
            <div>
              Scan le QR code pour relier ce compte:
              <br />
              <img src={qrCodeUrl} alt="qr code" />
              <p>impossible de scanner copier: {secret}</p>
            </div>
          ) : null}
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
        <Surface as="aside" className="flex w-full flex-col self-start md:w-1/4">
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
        </Surface>
        <Surface className="mb-5 flex flex-col items-center justify-center gap-3 md:w-1/2">
          <h2 className="text-3xl uppercase text-yellow-custom shadow_custom lg:text-5xl mb-6">
            Parametre de securite
          </h2>
          <div className="w-full max-w-md flex mb-6">
            <label
              htmlFor="double-auth"
              className="flex items-center gap-2 leading-5 uppercase text-white font-bold text-lg"
            >
              <Switch
                id="double-auth"
                onCheckedChange={onChange2fa}
                disabled={isEnable2fa === 'loading'}
                checked={isEnable2fa === 'activate'}
              />
              Double authentification
            </label>
            {error2FA && open === false ? <div className="text-red-500">{error2FA}</div> : null}
          </div>
          <Separator className="mb-6" />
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
        </Surface>
      </main>
    </>
  )
}

export default Security
