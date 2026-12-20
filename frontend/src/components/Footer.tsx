import {
  ArrowUp,
  ChevronRight,
  Clock,
  Mail,
  Phone,
  ShieldCheck,
  Store,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useGetCategoriesQuery } from '../store/api/apiSlice'
import { useAppSelector } from '../store/hooks'

interface FooterLink {
  label: string
  to: string
}

const paymentBadges = ['Visa', 'Mastercard', 'Amex', 'PayPal', 'Apple Pay']

const Footer = () => {
  const { data: categories = [] } = useGetCategoriesQuery()
  const user = useAppSelector((state) => state.auth.user)
  const role = user?.role

  const quickLinks: FooterLink[] = [
    { label: 'Home', to: '/' },
    ...(role === 'user' || !user ? [{ label: 'Cart', to: '/cart' }] : []),
    ...(role === 'user' ? [{ label: 'My Orders', to: '/orders' }] : []),
    ...(role === 'shop' ? [{ label: 'Shop Dashboard', to: '/shop' }] : []),
    ...(role === 'admin' ? [{ label: 'Admin Dashboard', to: '/admin' }] : []),
    ...(user ? [{ label: 'My Profile', to: '/profile' }] : []),
    { label: 'Contact', to: '/contact' },
  ]

  const scrollToTop = () =>
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    })

  return (
    <footer className="relative overflow-hidden bg-[#1c1917] text-slate-300">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500 to-transparent" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-orange-600/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="group inline-flex min-h-11 items-center gap-2 text-lg font-bold text-white"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-900/40 transition-transform duration-300 group-hover:scale-105">
                <Store size={20} />
              </span>
              ShopEase
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-400">
              Your one-stop shop for quality electronics, everyday clothing,
              home essentials, and more — all carefully selected for you.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-[#1c1917] px-3 py-1.5 text-xs text-slate-400">
              <ShieldCheck size={14} className="text-emerald-400" />
              Trusted by 50,000+ shoppers
            </div>
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-orange-400 to-rose-400"
              />
              Quick Links
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              {quickLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-orange-400"
                  >
                    <span className="h-px w-0 bg-orange-400 transition-all duration-300 group-hover:w-3" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-orange-400 to-rose-400"
              />
              Categories
            </h2>
            {categories.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                Categories are loading…
              </p>
            ) : (
              <ul className="mt-4 space-y-2 text-sm">
                <li>
                  <Link
                    to="/"
                    className="group inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-orange-400"
                  >
                    <ChevronRight
                      size={13}
                      className="-ml-4 text-orange-400 opacity-0 transition-all duration-300 group-hover:ml-0 group-hover:opacity-100"
                    />
                    <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                      All products
                    </span>
                  </Link>
                </li>
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      to={`/?category=${encodeURIComponent(category.name)}`}
                      className="group inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-orange-400"
                    >
                      <ChevronRight
                        size={13}
                        className="-ml-4 text-orange-400 opacity-0 transition-all duration-300 group-hover:ml-0 group-hover:opacity-100"
                      />
                      <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                        {category.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-white">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-orange-400 to-rose-400"
              />
              Customer Support
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li>
                <a
                  href="mailto:support@shopease.com"
                  className="group flex items-center gap-2 transition-colors hover:text-orange-300"
                >
                  <Mail
                    size={16}
                    className="shrink-0 text-orange-400 transition-transform duration-300 group-hover:-translate-y-0.5"
                  />
                  support@shopease.com
                </a>
              </li>
              <li>
                <a
                  href="tel:+15551234567"
                  className="group flex items-center gap-2 transition-colors hover:text-orange-300"
                >
                  <Phone
                    size={16}
                    className="shrink-0 text-orange-400 transition-transform duration-300 group-hover:-rotate-6"
                  />
                  +1 (555) 123-4567
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Clock
                  size={16}
                  className="mt-0.5 shrink-0 text-orange-400"
                />
                <span>Monday – Friday, 9:00 AM – 6:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">© 2026 ShopEase</p>
            <span aria-hidden="true" className="h-3 w-px bg-slate-800" />
            <button
              type="button"
              onClick={scrollToTop}
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition-colors hover:text-orange-300"
            >
              Back to top
              <ArrowUp
                size={13}
                className="transition-transform duration-300 group-hover:-translate-y-0.5"
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {paymentBadges.map((badge) => (
              <span
                key={badge}
                className="cursor-default rounded-md border border-slate-800 bg-[#1c1917] px-2.5 py-1 text-[11px] font-medium text-slate-400 transition-colors duration-300 hover:border-orange-500/60 hover:text-orange-300"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
