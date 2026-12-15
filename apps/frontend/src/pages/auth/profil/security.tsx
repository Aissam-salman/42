import { useUserStore } from '@stores/auth-store'
import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useState, type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { useNavigate } from 'react-router'
import { Switch } from '@components/ui/switch'
import { Dialog } from '@components/ui/dialog'
import { OtpInput } from '@components/ui/otp-input'
import { Alert } from '@components/ui/alert'
import { Separator } from '@components/ui/separator'
import {
  disableTwoFA,
  enableTwoFA,
  generateTwoFA,
  getCurrentUserWithToken,
  updatePassword,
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
      const [, err] = await disableTwoFA(value)
      if (err) {
        setIsEnable2fa('activate')
        setCode('')
        setError2FA(err.message)
        return
      }
      setIsEnable2fa('disable')
    } else {
      const [, err] = await enableTwoFA(value)
      if (err) {
        setIsEnable2fa('disable')
        setCode('')
        setError2FA(err.message)
        return
      }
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
    <div className="flex flex-col gap-8">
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

      <section className="flex flex-col gap-2">
        <label
          htmlFor="double-auth"
          className="flex cursor-pointer items-center justify-between gap-4"
        >
          <span className="flex flex-col gap-1">
            <span className="font-display text-3xl tracking-wide text-yellow-custom uppercase text-shadow-hard">
              Double authentification
            </span>
            <span className="text-sm text-white/60">
              Un code de ton application d'authentification sera demandé à chaque connexion.
            </span>
          </span>
          <Switch
            id="double-auth"
            onCheckedChange={onChange2fa}
            disabled={isEnable2fa === 'loading'}
            checked={isEnable2fa === 'activate'}
          />
        </label>
        {error2FA && open === false ? <Alert>{error2FA}</Alert> : null}
      </section>

      <Separator />

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-3xl tracking-wide text-yellow-custom uppercase text-shadow-hard">
            Mot de passe
          </h2>
          <p className="text-sm text-white/60">Tu seras déconnecté après le changement.</p>
        </div>
        <div className="flex flex-col gap-1">
          <formChangePassword.Field
            name="old_password"
            children={(field) => (
              <Input
                field={field}
                type="password"
                label={'Ancien mot de passe'}
                autoComplete="current-password"
                onChange={(e) => field.handleChange(e.target.value)}
              />
            )}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <formChangePassword.Field
              name="password"
              children={(field) => (
                <Input
                  field={field}
                  type="password"
                  label={'Nouveau mot de passe'}
                  autoComplete="new-password"
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            />
          </div>
          <div className="flex flex-col gap-1">
            <formChangePassword.Field
              name="confirm_password"
              children={(field) => (
                <Input
                  field={field}
                  type="password"
                  label={'Confirmer le mot de passe'}
                  autoComplete="new-password"
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            />
          </div>
        </div>
        <formChangePassword.Subscribe
          selector={(state) =>
            [state.canSubmit, state.isSubmitting, state.errorMap.onSubmit, state.isDirty] as const
          }
          children={([canSubmit, isSubmitting, error, isDirty]) => (
            <div className="flex flex-col gap-2">
              {/* Zod puts an object of field errors here: those already show under each input */}
              {typeof error === 'string' ? <Alert>{error}</Alert> : null}
              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  disabled={!isDirty || isSubmitting}
                  onClick={() => formChangePassword.reset()}
                  className="font-bold uppercase"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={!canSubmit || !isDirty}
                  className="font-bold uppercase"
                >
                  {isSubmitting ? 'Enregistre...' : 'Enregistrer'}
                </Button>
              </div>
            </div>
          )}
        />
      </form>
    </div>
  )
}

export default Security
