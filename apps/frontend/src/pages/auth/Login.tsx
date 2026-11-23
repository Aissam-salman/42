import { z } from 'zod'
import { useForm } from '@tanstack/react-form'
import { type SubmitEvent } from 'react'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { useUserStore } from '../../stores/auth_store'
import { useNavigate } from 'react-router'
import { signin } from '../../lib/api'
import { Link } from 'react-router'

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
  const navigate = useNavigate()
  const form = useForm({
    defaultValues: defaultUser,
    validators: {
      onSubmitAsync: schemaZodUser,
    },
    onSubmit: async ({ value }) => {
      console.log(value)
      const [res, error] = await signin(value)
      if (error) {
        console.error(error)
        return
      }
      if (res.data.user && res.data.token) {
        loginStore(res.data.user, res.data.token)
        console.log(res.data)
        navigate('/game')
      }
    },
  })

  const onSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    form.handleSubmit()
  }
  return (
    <>
      <div className="flex min-h-screen flex-col bg-amber-100 background_home">
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Inscription bro</h1>
          <section className="mb-5 flex justify-center items-center min-h-[80svh]">
            <form onSubmit={onSubmit}>
              <div className="w-full max-w-md">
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
              <div className="w-full max-w-md">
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
              <div className="text-right">
                Don't have account ? <Link className='underline text-blue-800' to="/login">Sign up</Link>
              </div>
              <Link to="/login"></Link>
              <div className="w-full max-w-md py-6">
                <form.Subscribe
                  selector={(state) => [state.canSubmit, state.isSubmitting]}
                  children={([canSubmit, isSubmitting]) => (
                    <Button size={'lg'} type="submit" disabled={!canSubmit}>
                      {isSubmitting ? '...' : 'Submit'}
                    </Button>
                  )}
                />
              </div>
            </form>
          </section>
        </main>
      </div>
    </>
  )
}

export default Login
