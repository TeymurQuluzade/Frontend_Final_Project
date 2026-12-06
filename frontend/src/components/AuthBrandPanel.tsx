import { motion, useReducedMotion } from 'framer-motion'
import {
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
} from 'lucide-react'
import { DotPattern } from '@/components/ui/dot-pattern'

type AuthMode = 'login' | 'register'

interface Highlight {
  icon: typeof Truck
  title: string
  description: string
}

interface Testimonial {
  quote: string
  name: string
  role: string
  initials: string
}

interface PanelContent {
  eyebrow: string
  title: string
  description: string
  highlights: Highlight[]
  stats?: { value: string; label: string }[]
  testimonial: Testimonial
}

const contentByMode: Record<AuthMode, PanelContent> = {
  login: {
    eyebrow: "Members' entrance",
    title: 'Return to a store that remembers you.',
    description:
      'Your cart, wishlist, and order history pick up exactly where you left them.',
    highlights: [
      {
        icon: Truck,
        title: 'Free express shipping',
        description: 'On every order over $75, no code required.',
      },
      {
        icon: ShieldCheck,
        title: 'Buyer protection',
        description: 'Secure checkout with encrypted payment handling.',
      },
      {
        icon: Sparkles,
        title: 'Curated catalogue',
        description: 'New drops from independent shops every week.',
      },
    ],
    testimonial: {
      quote:
        'Checkout took under a minute and my order arrived two days early. It genuinely feels like a premium store.',
      name: 'Amara N.',
      role: 'Verified buyer · 14 orders',
      initials: 'AN',
    },
  },
  register: {
    eyebrow: 'Join the marketplace',
    title: 'Build a storefront people come back to.',
    description:
      'Shop the edit as a customer, or open your own shop and sell to the ShopEase audience.',
    highlights: [
      {
        icon: Store,
        title: 'Open a shop in minutes',
        description:
          'List products, set prices, and manage orders from one dashboard.',
      },
      {
        icon: ShieldCheck,
        title: 'Protected accounts',
        description:
          'Cookie-based sessions and role-guarded dashboards by default.',
      },
      {
        icon: Sparkles,
        title: 'Real customer reviews',
        description: 'Build trust with verified ratings on every listing.',
      },
    ],
    stats: [
      { value: '12k+', label: 'Independent shops' },
      { value: '50k+', label: 'Happy buyers' },
      { value: '4.9', label: 'Average rating' },
    ],
    testimonial: {
      quote:
        'I listed my first product on a Tuesday and had three orders by the weekend. The dashboard does the heavy lifting.',
      name: 'Dario P.',
      role: 'Shop owner · Atelier Nord',
      initials: 'DP',
    },
  },
}

const AuthBrandPanel = ({ mode }: { mode: AuthMode }) => {
  const content = contentByMode[mode]
  const shouldReduceMotion = useReducedMotion()

  return (
    <section
      aria-label="ShopEase highlights"
      className="relative order-2 flex flex-col justify-between overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl shadow-slate-950/20 sm:p-8 lg:order-1 lg:min-h-[560px] lg:p-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(99,102,241,0.4),transparent_55%),radial-gradient(circle_at_85%_90%,rgba(124,58,237,0.35),transparent_50%)]"
      />
      <DotPattern
        width={26}
        height={26}
        cr={1.1}
        className="text-indigo-200 opacity-20"
      />

      <div className="relative">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
            <Store size={17} />
          </span>
          <span className="text-sm font-extrabold tracking-tight">ShopEase</span>
          <span className="ml-auto rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-200">
            {content.eyebrow}
          </span>
        </div>

        <h2 className="mt-6 max-w-md text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
          {content.title}
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-6 text-slate-300">
          {content.description}
        </p>

        <ul className="mt-7 hidden gap-4 sm:grid">
          {content.highlights.map((highlight) => {
            const Icon = highlight.icon

            return (
              <li key={highlight.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-inset ring-indigo-400/25">
                  <Icon size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    {highlight.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-slate-400">
                    {highlight.description}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>

        {content.stats && (
          <dl className="mt-8 hidden grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:grid">
            {content.stats.map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd className="text-xl font-extrabold tabular-nums text-white">
                  {stat.value}
                </dd>
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </dl>
        )}
      </div>

      <motion.figure
        animate={shouldReduceMotion ? undefined : { y: [0, -9, 0] }}
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 7, repeat: Infinity, ease: 'easeInOut' }
        }
        className="relative mt-7 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-lg shadow-slate-950/30 backdrop-blur-md sm:p-5"
      >
        <div className="flex items-center gap-0.5 text-amber-300">
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} size={13} fill="currentColor" strokeWidth={0} />
          ))}
        </div>
        <blockquote className="mt-2.5 text-sm leading-6 text-slate-100">
          &ldquo;{content.testimonial.quote}&rdquo;
        </blockquote>
        <figcaption className="mt-4 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-[11px] font-bold text-white">
            {content.testimonial.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {content.testimonial.name}
            </p>
            <p className="flex items-center gap-1 truncate text-[11px] text-slate-400">
              <BadgeCheck size={12} className="shrink-0 text-emerald-400" />
              {content.testimonial.role}
            </p>
          </div>
        </figcaption>
      </motion.figure>
    </section>
  )
}

export default AuthBrandPanel
