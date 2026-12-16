import { useUserStore } from '@stores/auth-store'
import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useState, type ChangeEvent, type SubmitEvent, type MouseEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { Separator } from '@components/ui/separator'
import { Alert } from '@components/ui/alert'
import { Avatar } from '@components/ui/avatar'
import { updateAvatar, updateUser } from '@/lib/api'
import { assetUrl } from '@lib/client'
import { Pen } from 'lucide-react'

export interface updateUser {
  nickname: string
  email: string
}

const schemaZodUser = z.object({
  nickname: z.string().min(3).max(20),
  email: z.email(),
})

const Profil = () => {
  const user = useUserStore((state) => state.user)
  const setUser = useUserStore((state) => state.setUser)
  const [avatarSrc, setAvatarSrc] = useState<string | null>(
    user!.avatarUrl ? assetUrl(user!.avatarUrl) : null
  )
  const [errorAvatar, setErrorAvatar] = useState<string | undefined>(undefined)
  const [countDelete, setCountDelete] = useState<number>(0)
  const [classBtn, setClassBtn] = useState<string>('')

  const defaultUser: updateUser = {
    nickname: user!.nickname ?? '',
    email: user!.email ?? '',
  }

  const form = useForm({
    defaultValues: defaultUser,
    validators: {
      onSubmit: schemaZodUser,
      onSubmitAsync: async ({ value }) => {
        const [res, error] = await updateUser(value)
        if (error) {
          if (error.isValidationError()) {
            const fields: Record<string, string> = {}
            for (const e of error.response.errors) {
              fields[e.field] = e.message
            }
            return { fields }
          }
          return { form: 'Server unavailable, try again later' }
        }
        setUser(res.data)
        form.reset({
          nickname: res.data.nickname,
          email: res.data.email,
        })
      },
    },
  })

  if (!user) {
    return
  }

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    form.handleSubmit()
  }

  const handleChangeAvatar = async (e: ChangeEvent<HTMLInputElement>) => {
    setErrorAvatar(undefined)
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = () => {
        setAvatarSrc(reader.result as string)
      }
      reader.readAsDataURL(file)

      const [res, error] = await updateAvatar(file)

      if (error) {
        setAvatarSrc(user.avatarUrl ? assetUrl(user.avatarUrl) : null)
        if (error.isValidationError()) {
          const message: string = error.response.errors[0]?.message
          setErrorAvatar(message)
          e.target.value = ''
          return
        }
        setErrorAvatar('Upload impossible')
        e.target.value = ''
        return
      }
      setUser(res.data)
      e.target.value = ''
      return
    }
  }

  const deleteAccount = (e: MouseEvent<HTMLButtonElement>) => {
    if (countDelete <= 4) {
      if (countDelete == 0) {
        setClassBtn('translate-1/2')
      } else if (countDelete == 1) {
        setClassBtn('-translate-y-150')
      } else if (countDelete == 2) {
        setClassBtn('-translate-x-120')
      } else if (countDelete == 3) {
        setClassBtn('translate-x-120 animate-spin')
      } else if (countDelete == 4) {
        e.currentTarget.innerHTML = 'Sure ????'
        setClassBtn('animate-bounce')
      }
      setCountDelete(countDelete + 1)
      return
    }
    // On purpose: the button runs away and never deletes. Deletion is on request (see /privacy)
    setClassBtn('hidden')
    return
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex flex-col items-center gap-2">
          {user.avatarUrl && (
            <label
              htmlFor="avatar"
              className="group relative rounded-full border-4 border-black shadow-[4px_4px_0_#000] has-focus-visible:ring-4 has-focus-visible:ring-yellow-custom"
            >
              <Avatar src={avatarSrc} name={user.nickname} size="lg" className="sm:size-32" />
              <span className="sr-only">Changer d'avatar</span>
              <div className="absolute inset-0 flex items-center justify-center rounded-full opacity-0 transition-opacity group-hover:cursor-pointer group-hover:bg-dark-custom/50 group-hover:opacity-100 group-hover:backdrop-blur-md">
                <Pen className="text-yellow-custom" />
              </div>
              <input
                name="avatar"
                id="avatar"
                type="file"
                accept="image/png, image/jpeg"
                onChange={handleChangeAvatar}
                className="sr-only"
              />
            </label>
          )}
          <p className="text-sm text-white/60">JPG ou PNG</p>
          {errorAvatar && <Alert>{errorAvatar}</Alert>}
        </div>

        <form onSubmit={onSubmit} className="flex w-full flex-1 flex-col gap-4">
          <h2 className="font-display text-3xl tracking-wide text-yellow-custom uppercase text-shadow-hard">
            Profil
          </h2>
          <div className="flex flex-col gap-1">
            <form.Field
              name="nickname"
              children={(field) => (
                <Input
                  field={field}
                  label={"Nom d'utilisateur"}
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
                  onChange={(e) => field.handleChange(e.target.value)}
                  disabled={true}
                  className="disabled:cursor-not-allowed disabled:opacity-60"
                />
              )}
            />
          </div>
          <form.Subscribe
            selector={(state) =>
              [state.canSubmit, state.isSubmitting, state.errorMap.onSubmit, state.isDirty] as const
            }
            children={([canSubmit, isSubmitting, error, isDirty]) => (
              <div className="flex flex-col gap-2">
                {typeof error === 'string' ? <Alert>{error}</Alert> : null}
                <div className="flex flex-wrap justify-end gap-3">
                  <Button
                    type="button"
                    size="lg"
                    variant="secondary"
                    disabled={!isDirty || isSubmitting}
                    onClick={() => form.reset()}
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
      </section>

      <Separator />

      <section className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-2xl tracking-wide text-red-custom uppercase">
            Zone de danger
          </h3>
          <p className="text-sm text-white/60">La suppression du compte est définitive.</p>
        </div>
        <Button variant="destructive" size="lg" className={classBtn} onClick={deleteAccount}>
          Supprimer mon compte
        </Button>
      </section>
    </div>
  )
}

export default Profil
