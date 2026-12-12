import { useUserStore } from '@stores/auth-store'
import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { useState, type ChangeEvent, type SubmitEvent, type MouseEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { Surface } from '@components/ui/surface'
import { Avatar } from '@components/ui/avatar'
import { updateAvatar, updateUser } from '@/lib/api'
import { assetUrl } from '@lib/client'
import { Pen } from 'lucide-react'
import { Link, unstable_useRouterState as useRouterState } from 'react-router'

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
  const { active } = useRouterState()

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
    // TODO: call DELETE /account, then logout() to clear the stored token and redirect home
    setClassBtn('hidden')
    console.log('nooooo delete in this appp')
    return
  }

  return (
    <>
      <main className="background_home flex flex-col gap-2 items-center p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-center">
        <Surface as="aside" className="flex w-full flex-col self-start md:w-1/4">
          <Link
            to="/account"
            className={
              active.location.pathname === '/account' ? 'text-yellow-custom' : 'text-white'
            }
          >
            Parametre
          </Link>
          <Link
            to="/account/security"
            className={
              active.location.pathname === '/account/security' ? 'text-yellow-custom' : 'text-white'
            }
          >
            Securite
          </Link>
        </Surface>
        <Surface className="mb-5 flex flex-col items-center justify-center gap-3 md:w-1/2">
          <h2 className="text-3xl uppercase text-yellow-custom lg:text-5xl">Profil</h2>
          {user.avatarUrl && (
            <label
              htmlFor="avatar"
              className="group relative rounded-full has-focus-visible:ring-4 has-focus-visible:ring-yellow-custom"
            >
              <Avatar src={avatarSrc} name={user.nickname} size="lg" />
              <span className="sr-only">Changer d'avatar</span>
              <div className="absolute flex justify-center items-center w-full h-full rounded-full inset-0 opacity-0 group-hover:opacity-100 group-hover:bg-dark-custom/50 text-yellow-custom transition-opacity group-hover:backdrop-blur-md group-hover:cursor-pointer">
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
          {errorAvatar && <p className="text-sm text-red-500">{String(errorAvatar)}</p>}
          <form onSubmit={onSubmit}>
            <div className="w-full max-w-md mb-2">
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
            <div className="w-full max-w-md mb-2">
              <form.Field
                name="email"
                children={(field) => (
                  <Input
                    field={field}
                    label={field.name}
                    onChange={(e) => field.handleChange(e.target.value)}
                    disabled={true}
                    className="disabled:bg-dark-custom/40"
                  />
                )}
              />
            </div>
            <div className="w-full max-w-md mb-12">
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
                  <div className="flex flex-col gap-2">
                    {error ? (
                      <p className="text-sm text-red-500 xl:text-xl">{String(error)}</p>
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
                      onClick={() => form.reset()}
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

          <Button variant="destructive" size="lg" className={classBtn} onClick={deleteAccount}>
            Supprimer mon compte
          </Button>
        </Surface>
      </main>
    </>
  )
}

export default Profil
