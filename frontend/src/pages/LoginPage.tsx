import { App, Button, Form, Input } from 'antd'
import { ArrowRight, Lock, Mail, ShieldCheck, Store } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthBrandPanel from '../components/AuthBrandPanel'
import { useLoginMutation } from '../store/api/apiSlice'
import { useAppDispatch } from '../store/hooks'
import { setCredentials } from '../store/slices/authSlice'
import { getErrorMessage } from '../utils/getErrorMessage'

interface LoginFormValues {
  email: string
  password: string
}

const LoginPage = () => {
  const { message } = App.useApp()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [login, { isLoading }] = useLoginMutation()

  const from = (location.state as { from?: string } | null)?.from
  const redirectTo = from && from.startsWith('/') ? from : '/'

  const handleSubmit = async (values: LoginFormValues) => {
    try {
      const { user } = await login(values).unwrap()
      dispatch(setCredentials({ user }))
      message.success('Welcome back!')
      navigate(redirectTo, { replace: true })
    } catch (error) {
      message.error(getErrorMessage(error, 'Invalid email or password'))
    }
  }

  return (
    <div className="mx-auto max-w-6xl py-6 sm:py-10">
      <div className="grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="order-1 flex lg:order-2">
          <div className="w-full rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-[#1c1917]/5 sm:p-8 lg:p-10">
            <div className="mb-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-600/25">
                <Store size={21} />
              </span>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Welcome back
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Sign in to continue shopping with ShopEase.
              </p>
            </div>

            <Form<LoginFormValues>
              layout="vertical"
              size="large"
              requiredMark={false}
              onFinish={handleSubmit}
            >
              <Form.Item
                label="Email"
                name="email"
                rules={[
                  { required: true, message: 'Please enter your email' },
                  { type: 'email', message: 'Please enter a valid email' },
                ]}
              >
                <Input
                  prefix={<Mail size={16} className="text-slate-400" />}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </Form.Item>

              <Form.Item
                label="Password"
                name="password"
                rules={[
                  { required: true, message: 'Please enter your password' },
                ]}
              >
                <Input.Password
                  prefix={<Lock size={16} className="text-slate-400" />}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </Form.Item>

              <Form.Item className="mb-4">
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  loading={isLoading}
                  className="!h-11 !font-semibold"
                >
                  Sign in
                  <ArrowRight size={16} />
                </Button>
              </Form.Item>
            </Form>

            <p className="mb-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <ShieldCheck size={13} className="text-emerald-500" />
              Secured with an encrypted, http-only session cookie
            </p>

            <div className="rounded-xl bg-canvas px-4 py-3 text-center text-sm text-slate-600 dark:text-slate-300">
              New to ShopEase?{' '}
              <Link
                to="/register"
                className="font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-400"
              >
                Create an account
              </Link>
            </div>
          </div>
        </div>

        <AuthBrandPanel mode="login" />
      </div>
    </div>
  )
}

export default LoginPage
