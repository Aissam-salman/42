import { useUserStore } from '@stores/auth-store'
import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { type SubmitEvent } from 'react'
import { Input } from '@components/ui/input'
import { Button } from '@components/ui/button'
import { updateUser } from '@/lib/api'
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
  return (
    <>
      <main className="background_home flex flex-1 flex-col gap-2 items-center p-3 xl:p-10 2xl:p-32 sm:flex-row sm:justify-center">
        <section className="mb-5 flex flex-col justify-center items-center gap-3 stroke-1 rr p-3 xl:p-5 bg-white/20 md:w-1/2">
          <h2 className="text-3xl uppercase text-yellow-custom lg:text-5xl">Profil</h2>
          {user.avatarUrl && (
            <div className="group relative">
              <img src={user.avatarUrl} alt="avatar" className="w-24 h-24 rounded-full" />
              <div className="absolute flex justify-center items-center w-full h-full rounded-full inset-0 opacity-0 group-hover:opacity-100 group-hover:bg-dark-custom/50 text-yellow-custom transition-opacity group-hover:backdrop-blur-2xl group-hover:cursor-pointer">
                <Pen className="text-yellow-custom" />
              </div>
            </div>
          )}
          <form onSubmit={onSubmit}>
            <div className="w-full max-w-md mb-2">
              <form.Field
                name="nickname"
                children={(field) => (
                  <Input
                    field={field}
                    label={"Nom d'utilisateur"}
                    autoComplete="nickname"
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
        </section>
      </main>
    </>
  )
}

export default Profil
