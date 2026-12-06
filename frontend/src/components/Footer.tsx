import {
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

  return (
    <footer className="relative bg-slate-950 text-slate-300">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="group inline-flex items-center gap-2 text-lg font-bold text-white"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-900/40 transition-transform duration-300 group-hover:scale-105">
                <Store size={20} />
              </span>
              ShopEase
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-400">
              Your one-stop shop for quality electronics, everyday clothing,
              home essentials, and more — all carefully selected for you.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-400">
              <ShieldCheck size={14} className="text-emerald-400" />
              Trusted by 50,000+ shoppers
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Quick Links
            </h2>
            <ul className="mt-4 space-y-2 text-sm">
              {quickLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-indigo-400"
                  >
                    <span className="h-px w-0 bg-indigo-400 transition-all duration-300 group-hover:w-3" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Categories
            </h2>
            {categories.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Categories are loading…
              </p>
            ) : (
              <ul className="mt-4 space-y-2 text-sm">
                <li>
                  <Link
                    to="/"
                    className="group inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-indigo-400"
                  >
                    <ChevronRight
                      size={13}
                      className="-ml-4 text-indigo-400 opacity-0 transition-all duration-300 group-hover:ml-0 group-hover:opacity-100"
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
                      className="group inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-indigo-400"
                    >
                      <ChevronRight
                        size={13}
                        className="-ml-4 text-indigo-400 opacity-0 transition-all duration-300 group-hover:ml-0 group-hover:opacity-100"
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
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white">
              Customer Support
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail size={16} className="shrink-0 text-indigo-400" />
                support@shopease.com
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} className="shrink-0 text-indigo-400" />
                +1 (555) 123-4567
              </li>
              <li className="flex items-start gap-2">
                <Clock
                  size={16}
                  className="mt-0.5 shrink-0 text-indigo-400"
                />
                <span>Monday – Friday, 9:00 AM – 6:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">© 2026 ShopEase</p>

          <div className="flex flex-wrap items-center gap-2">
            {paymentBadges.map((badge) => (
              <span
                key={badge}
                className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-400"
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
