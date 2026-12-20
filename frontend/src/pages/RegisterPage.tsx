import { App, Button, Form, Input } from 'antd'
import {
  ArrowRight,
  Lock,
  Mail,
  ShieldCheck,
  Store,
  User as UserIcon,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import AuthBrandPanel from '../components/AuthBrandPanel'
import { useRegisterMutation } from '../store/api/apiSlice'
import { useAppDispatch } from '../store/hooks'
import { setCredentials } from '../store/slices/authSlice'
import { getErrorMessage } from '../utils/getErrorMessage'

interface RegisterFormValues {
  name: string
  email: string
  password: string
  role: 'user' | 'shop'
}

const roleOptions: {
  value: 'user' | 'shop'
  title: string
  description: string
  icon: typeof UserIcon
  accent: string
}[] = [
  {
    value: 'user',
    title: 'Ordinary Customer',
    description:
      'Browse products, place orders, track deliveries & write reviews.',
    icon: UserIcon,
    accent: 'bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400',
  },
  {
    value: 'shop',
    title: 'Shop Owner',
    description:
      'List your own products, manage customer orders & reply to reviews.',
    icon: Store,
    accent: 'bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400',
  },
]

const RegisterPage = () => {
  const { message } = App.useApp()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [form] = Form.useForm<RegisterFormValues>()
  const [register, { isLoading }] = useRegisterMutation()
  const role = Form.useWatch('role', form) ?? 'user'
  const isShop = role === 'shop'

  const handleSubmit = async (values: RegisterFormValues) => {
    try {
      const { user } = await register({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
      }).unwrap()
      dispatch(setCredentials({ user }))
      message.success('Account created!')
      navigate(user.role === 'shop' ? '/shop' : '/', { replace: true })
    } catch (error) {
      message.error(
        getErrorMessage(
          error,
          'Could not create your account. Please try again.',
        ),
      )
    }
  }

  return (
    <div className="mx-auto max-w-6xl py-6 sm:py-10">
      <div className="grid items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="order-1 flex lg:order-2">
          <div className="w-full rounded-3xl border border-line bg-surface p-6 shadow-xl shadow-[#1c1917]/5 sm:p-8">
            <div className="mb-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-600/25">
                <Store size={21} />
              </span>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Create an account
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Choose how you want to use ShopEase, then set up your account.
              </p>
            </div>

            <Form<RegisterFormValues>
              form={form}
              layout="vertical"
              size="large"
              requiredMark={false}
              initialValues={{ role: 'user' }}
              onFinish={handleSubmit}
            >
              <Form.Item name="role" hidden>
                <Input />
              </Form.Item>

              <div className="mb-5">
                <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  I want to join as
                </p>
                <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2">
                  {roleOptions.map((option) => {
                    const Icon = option.icon
                    const isSelected = role === option.value

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => form.setFieldValue('role', option.value)}
                        aria-pressed={isSelected}
                        className={`flex h-full min-h-[144px] w-full flex-col items-start rounded-2xl border-2 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 ${
                          isSelected
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 ring-2 ring-orange-200 dark:ring-orange-900/60'
                            : 'border-line bg-surface hover:border-orange-300 dark:hover:border-orange-800 hover:bg-canvas'
                        }`}
                      >
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${option.accent}`}
                        >
                          <Icon size={20} />
                        </span>
                        <span className="mt-3 text-sm font-semibold text-ink">
                          {option.title}
                        </span>
                        <span className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                          {option.description}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Account type is permanent and cannot be changed after
                  registration.
                </p>
              </div>

              <Form.Item
                label={isShop ? 'Shop / Store Name' : 'Full Name'}
                name="name"
                rules={[
                  {
                    required: true,
                    message: isShop
                      ? 'Please enter your shop or store name'
                      : 'Please enter your full name',
                  },
                ]}
              >
                <Input
                  prefix={<UserIcon size={16} className="text-slate-400" />}
                  placeholder={isShop ? 'Acme Store' : 'Jane Doe'}
                  autoComplete={isShop ? 'organization' : 'name'}
                />
              </Form.Item>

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
                  { required: true, message: 'Please enter a password' },
                  {
                    validator(_, value) {
                      if (
                        !value ||
                        (value.length >= 8 &&
                          /[A-Za-z]/.test(value) &&
                          /\d/.test(value))
                      ) {
                        return Promise.resolve()
                      }

                      return Promise.reject(
                        new Error(
                          'Password must be at least 8 characters and include a letter and a number',
                        ),
                      )
                    },
                  },
                ]}
              >
                <Input.Password
                  prefix={<Lock size={16} className="text-slate-400" />}
                  placeholder="8+ characters with a letter and number"
                  autoComplete="new-password"
                />
              </Form.Item>

              {isShop && (
                <p className="mb-4 rounded-xl bg-orange-50 dark:bg-orange-950/40 px-4 py-3 text-xs text-orange-700 dark:text-orange-400">
                  Your shop name will be shown as the seller on every product
                  you publish.
                </p>
              )}

              <Form.Item className="mb-4">
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  loading={isLoading}
                  className="!h-11 !font-semibold"
                >
                  {isShop ? 'Create shop account' : 'Create customer account'}
                  <ArrowRight size={16} />
                </Button>
              </Form.Item>
            </Form>

            <p className="mb-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <ShieldCheck size={13} className="text-emerald-500" />
              Your account type is locked after sign-up for security
            </p>

            <div className="rounded-xl bg-canvas px-4 py-3 text-center text-sm text-slate-600 dark:text-slate-300">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-400"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>

        <AuthBrandPanel mode="register" />
      </div>
    </div>
  )
}

export default RegisterPage
