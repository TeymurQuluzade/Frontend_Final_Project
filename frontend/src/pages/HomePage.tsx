import {
  Alert,
  App,
  Button,
  Empty,
  Input,
  InputNumber,
  Modal,
  Rate,
  Select,
  Spin,
  Switch,
  Tag,
} from 'antd'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import type { Variants } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Eye,
  Flame,
  Headphones,
  Heart,
  LayoutGrid,
  List,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
  useToggleWishlistMutation,
} from '../store/api/apiSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { addToCart } from '../store/slices/cartSlice'
import type { Product } from '../types'
import { getErrorMessage } from '../utils/getErrorMessage'
import { AuroraText } from '@/components/ui/aurora-text'
import { BentoGrid } from '@/components/ui/bento-grid'
import { Marquee } from '@/components/ui/marquee'

type SortOption = 'newest' | 'price_asc' | 'price_desc'
type ViewMode = 'grid' | 'list'

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
]

const storeHighlights = [
  {
    icon: Truck,
    eyebrow: 'Delivery',
    title: 'Free Express Shipping',
    description: 'On orders over $75 — fast, tracked delivery nationwide.',
    accent: 'text-orange-600 dark:text-orange-400',
    tint: 'from-orange-500/15 to-orange-500/5',
    halo: 'bg-orange-500/10',
    span: 'sm:col-span-2 lg:col-span-2 lg:row-span-2',
    kind: 'feature' as const,
    footnote: '2–4 day tracked delivery',
  },
  {
    icon: RotateCcw,
    eyebrow: 'Returns',
    title: '30-Day Easy Returns',
    description:
      'Changed your mind? Send it back within 30 days — no questions asked.',
    accent: 'text-emerald-600 dark:text-emerald-400',
    tint: 'from-emerald-500/15 to-emerald-500/5',
    halo: 'bg-emerald-500/10',
    span: 'sm:col-span-1 sm:row-span-2 lg:col-span-1 lg:row-span-2',
    kind: 'tall' as const,
    footnote: '',
  },
  {
    icon: Headphones,
    eyebrow: 'Support',
    title: '24/7 Customer Support',
    description: 'Real people, around the clock.',
    accent: 'text-amber-600 dark:text-amber-400',
    tint: 'from-amber-500/15 to-amber-500/5',
    halo: 'bg-amber-500/10',
    span: 'sm:col-span-1 lg:col-span-1',
    kind: 'compact' as const,
    footnote: '',
  },
  {
    icon: ShieldCheck,
    eyebrow: 'Security',
    title: '100% Secure Checkout',
    description: 'Encrypted payments, protected data.',
    accent: 'text-sky-600 dark:text-sky-400',
    tint: 'from-sky-500/15 to-sky-500/5',
    halo: 'bg-sky-500/10',
    span: 'sm:col-span-1 lg:col-span-1',
    kind: 'compact' as const,
    footnote: '',
  },
]

const categoryGradients = [
  'from-orange-600 via-amber-600 to-rose-600',
  'from-sky-500 via-orange-500 to-amber-600',
  'from-rose-500 via-rose-600 to-orange-700',
  'from-emerald-500 via-teal-500 to-orange-600',
  'from-amber-500 via-orange-500 to-rose-600',
  'from-rose-500 via-rose-600 to-orange-600',
]

const heroContainer: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.1, delayChildren: 0.08 },
  },
}

const heroItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
}

const revealItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
}

const HomePage = () => {
  const dispatch = useAppDispatch()
  const { message } = App.useApp()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useAppSelector((state) => state.auth.user)
  const isShop = user?.role === 'shop'
  const [toggleWishlist] = useToggleWishlistMutation()
  const wishlistIds = user?.wishlist ?? []
  const catalogRef = useRef<HTMLDivElement>(null)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [minPrice, setMinPrice] = useState<number | null>(null)
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sort, setSort] = useState<SortOption>('newest')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
  const [quickViewQty, setQuickViewQty] = useState(1)

  const tiltX = useMotionValue(0)
  const tiltY = useMotionValue(0)
  const rotateX = useSpring(tiltX, { stiffness: 160, damping: 18 })
  const rotateY = useSpring(tiltY, { stiffness: 160, damping: 18 })

  const heroRef = useRef<HTMLElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroParallaxY = useTransform(heroScrollProgress, [0, 1], [0, 72])
  const heroParallaxStyle = shouldReduceMotion ? undefined : { y: heroParallaxY }

  const { data: categories = [] } = useGetCategoriesQuery()
  const { data: allProducts = [] } = useGetProductsQuery()
  const categoryNames = ['All', ...categories.map((category) => category.name)]
  const tickerItems = [
    'Free express shipping over $75',
    '30-day easy returns',
    'Verified customer ratings',
    'Secure encrypted checkout',
    ...categories
      .slice(0, 4)
      .map((category) => `Curated ${category.name.toLowerCase()}`),
  ]
  const categoryParam = searchParams.get('category')
  const selectedCategory =
    categoryParam && categoryNames.includes(categoryParam)
      ? categoryParam
      : 'All'

  useEffect(() => {
    if (selectedCategory === 'All') {
      return
    }

    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById('catalog-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })

    return () => window.cancelAnimationFrame(frame)
  }, [selectedCategory])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [search])

  const {
    data: products = [],
    isLoading,
    isError,
  } = useGetProductsQuery({
    category: selectedCategory === 'All' ? undefined : selectedCategory,
    search: debouncedSearch || undefined,
    minPrice: minPrice ?? undefined,
    maxPrice: maxPrice ?? undefined,
    inStock: inStockOnly ? true : undefined,
    sort,
  })

  const featuredProduct =
    products.find((product) => product.stock > 0) ?? products[0] ?? null

  const topPricedIds = new Set(
    [...products]
      .sort((a, b) => b.price - a.price)
      .slice(0, 3)
      .map((product) => product.id),
  )

  const categoryTiles = categories.map((category, index) => {
    const items = allProducts.filter(
      (product) =>
        product.category.toLowerCase() === category.name.toLowerCase(),
    )

    return {
      id: category.id,
      name: category.name,
      count: items.length,
      cover: items[0]?.image,
      gradient: categoryGradients[index % categoryGradients.length],
    }
  })

  const editorPick =
    [...allProducts]
      .filter((product) => product.stock > 0)
      .sort(
        (a, b) =>
          (b.averageRating || 0) - (a.averageRating || 0) ||
          (b.reviewCount || 0) - (a.reviewCount || 0),
      )[0] ??
    allProducts[0] ??
    null

  const hasActiveFilters =
    search.trim().length > 0 ||
    selectedCategory !== 'All' ||
    minPrice !== null ||
    maxPrice !== null ||
    inStockOnly ||
    sort !== 'newest'

  const searchPlaceholder =
    selectedCategory === 'All'
      ? 'Search all products...'
      : `Search in ${selectedCategory}...`

  const handleAddToCart = (product: Product, quantity = 1) => {
    if (isShop || product.stock <= 0) {
      return
    }

    if (!user) {
      message.info('Please log in to add items to your cart')
      navigate('/login')
      return
    }

    dispatch(addToCart({ product, quantity }))
    message.success(
      quantity > 1 ? `${quantity} items added to cart` : 'Added to cart',
    )
  }

  const handleWishlistToggle = async (product: Product) => {
    if (!user) {
      message.info('Please log in to save items to your wishlist')
      navigate('/login')
      return
    }

    if (isShop) {
      return
    }

    try {
      await toggleWishlist(product.id).unwrap()
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update your wishlist'))
    }
  }

  const resetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setMinPrice(null)
    setMaxPrice(null)
    setInStockOnly(false)
    setSort('newest')
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('category')
        return next
      },
      { replace: true },
    )
  }

  const handleCategorySelect = (category: string) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (category === 'All') {
          next.delete('category')
        } else {
          next.set('category', category)
        }
        return next
      },
      { replace: true },
    )
  }

  const openQuickView = (product: Product) => {
    setQuickViewProduct(product)
    setQuickViewQty(1)
    setIsQuickViewOpen(true)
  }

  const closeQuickView = () => {
    setIsQuickViewOpen(false)
    setQuickViewQty(1)
  }

  const handleFeaturedMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height

    tiltY.set((px - 0.5) * 14)
    tiltX.set((0.5 - py) * 14)
  }

  const handleFeaturedLeave = () => {
    tiltX.set(0)
    tiltY.set(0)
  }

  const heroMetrics = [
    {
      icon: Sparkles,
      value: `${Math.max(20, allProducts.length)}+`,
      label: 'Curated Items',
    },
    { icon: Zap, value: 'Express', label: 'Fast Delivery' },
    { icon: BadgeCheck, value: '4.9★', label: 'Verified Rating' },
  ]

  return (
    <div className="space-y-10">
      <section
        ref={heroRef}
        className="aurora-mesh relative overflow-hidden rounded-[2rem] px-6 py-12 text-white shadow-2xl shadow-orange-950/30 sm:px-10 sm:py-16 lg:py-20"
      >
        <div className="aurora-orb aurora-float -right-24 -top-28 h-80 w-80 bg-amber-500/40" />
        <div
          className="aurora-orb aurora-float -bottom-32 left-1/4 h-96 w-96 bg-orange-500/35"
          style={{ animationDelay: '-5s' }}
        />
        <div
          className="aurora-orb aurora-float right-1/3 top-1/3 h-56 w-56 bg-rose-500/30"
          style={{ animationDelay: '-9s' }}
        />
        <div
          className="aurora-orb aurora-float -left-20 top-10 h-56 w-56 bg-sky-400/20"
          style={{ animationDelay: '-12s' }}
        />

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div
            variants={heroContainer}
            initial="hidden"
            animate="show"
          >
            <motion.span
              variants={heroItem}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-orange-100 backdrop-blur"
            >
              <Sparkles size={14} />
              Curated Quality • Fast Delivery
            </motion.span>

            <motion.h1
              variants={heroItem}
              className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl xl:text-6xl"
            >
              Everything you need,{' '}
              <AuroraText
                colors={['#c2410c', '#b45309', '#f43f5e', '#a78bfa']}
                speed={1.1}
              >
                beautifully curated.
              </AuroraText>
            </motion.h1>

            <motion.p
              variants={heroItem}
              className="mt-5 max-w-xl text-base leading-7 text-orange-100/90 sm:text-lg"
            >
              Shop quality electronics, clothing, home essentials, and more —
              carefully selected for you with fast, tracked delivery.
            </motion.p>

            <motion.div
              variants={heroItem}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <motion.div whileTap={{ scale: 0.96 }}>
                <Button
                  type="primary"
                  size="large"
                  className="!h-12 !rounded-xl !bg-surface !px-6 !font-bold !text-orange-700 dark:text-orange-400 !shadow-xl !shadow-orange-950/30 hover:!bg-orange-50 dark:bg-orange-950/40"
                  onClick={() =>
                    catalogRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    })
                  }
                >
                  Explore Collection
                  <ArrowRight size={16} />
                </Button>
              </motion.div>
              <motion.div whileTap={{ scale: 0.96 }}>
                <Link to="/contact">
                  <Button
                    ghost
                    size="large"
                    className="!h-12 !rounded-xl !border-white/40 !px-6 !font-semibold !text-white hover:!border-white hover:!text-white"
                  >
                    Contact Support
                  </Button>
                </Link>
              </motion.div>
            </motion.div>

            <motion.div
              variants={heroItem}
              className="mt-10 grid max-w-xl grid-cols-3 gap-3"
            >
              {heroMetrics.map((metric) => {
                const Icon = metric.icon

                return (
                  <motion.div
                    key={metric.label}
                    whileHover={{ y: -4, scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                    className="rounded-2xl border border-white/12 bg-white/8 p-3 backdrop-blur-md sm:p-4"
                  >
                    <Icon size={16} className="text-orange-200" />
                    <p className="mt-2 text-lg font-extrabold tracking-tight sm:text-xl">
                      {metric.value}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-orange-200/80 sm:text-xs">
                      {metric.label}
                    </p>
                  </motion.div>
                )
              })}
            </motion.div>
          </motion.div>

          <motion.div style={heroParallaxStyle}>
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-md lg:max-w-none"
          >
            <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-orange-500/30 via-amber-500/20 to-rose-500/30 blur-2xl" />

            <motion.div
              animate={shouldReduceMotion ? undefined : { y: [0, -12, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              style={{ rotateX, rotateY, transformPerspective: 1000 }}
              onMouseMove={handleFeaturedMove}
              onMouseLeave={handleFeaturedLeave}
              className="glass-card-dark relative rounded-[1.75rem] p-4"
            >
              {featuredProduct ? (
                <>
                  <div className="relative overflow-hidden rounded-2xl">
                    <img
                      src={featuredProduct.image}
                      alt={featuredProduct.title}
                      className="h-48 w-full object-cover sm:h-56"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1c1917]/70 via-[#1c1917]/10 to-transparent" />
                    <Tag
                      color="geekblue"
                      className="!absolute left-3 top-3 m-0 border-0 !bg-orange-500/90 !font-semibold"
                    >
                      {featuredProduct.category}
                    </Tag>
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                      <Flame size={12} />
                      Featured pick
                    </span>
                  </div>

                  <div className="mt-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">
                        Trending now
                      </p>
                      <h3 className="mt-1 line-clamp-1 text-lg font-bold text-white">
                        {featuredProduct.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-orange-100">
                        <Star
                          size={13}
                          className="fill-amber-300 text-amber-300"
                        />
                        <span className="font-semibold">
                          {(featuredProduct.averageRating || 0).toFixed(1)}
                        </span>
                        <span className="text-orange-300">
                          ({featuredProduct.reviewCount || 0} reviews)
                        </span>
                      </div>
                    </div>
                    <p className="shrink-0 text-xl font-extrabold tabular-nums text-white">
                      ${featuredProduct.price.toFixed(2)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs text-orange-100">
                    <span className="flex items-center gap-1.5">
                      <Truck size={14} className="text-orange-300" />
                      Free express delivery
                    </span>
                    <Link
                      to={`/products/${featuredProduct.id}`}
                      className="inline-flex min-h-11 items-center gap-1 font-semibold text-white transition-colors hover:text-rose-200"
                    >
                      View
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </>
              ) : (
                <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-center">
                  <Sparkles size={28} className="text-orange-300" />
                  <p className="mt-3 text-sm font-semibold text-white">
                    Curated picks loading
                  </p>
                  <p className="mt-1 max-w-52 text-xs text-orange-200/70">
                    New arrivals are being prepared for the showcase.
                  </p>
                </div>
              )}

              <motion.div
                animate={shouldReduceMotion ? undefined : { y: [0, -8, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-5 top-16 hidden rounded-2xl border border-white/20 bg-white/90 px-3 py-2 text-ink shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 sm:block"
              >
                <p className="flex items-center gap-1.5 text-xs font-bold">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  Secure checkout
                </p>
              </motion.div>

              <motion.div
                animate={shouldReduceMotion ? undefined : { y: [0, 9, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-4 bottom-20 hidden rounded-2xl border border-white/20 bg-white/90 px-3 py-2 text-ink shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 sm:block"
              >
                <p className="flex items-center gap-1.5 text-xs font-bold">
                  <Truck size={14} className="text-orange-500" />
                  2-day delivery
                </p>
              </motion.div>
            </motion.div>
          </motion.div>
          </motion.div>
        </div>
      </section>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        aria-label="ShopEase guarantees and curated categories"
        className="relative overflow-hidden rounded-2xl border border-line bg-white/85 py-2.5 shadow-sm backdrop-blur dark:bg-surface/85"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent dark:from-surface" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent dark:from-surface" />
        <Marquee
          pauseOnHover
          repeat={3}
          className="[--duration:42s] [--gap:2.5rem] p-0"
        >
          {tickerItems.map((item, index) => (
            <span
              key={`${item}-${index}`}
              className="inline-flex items-center gap-2 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500" />
              {item}
            </span>
          ))}
        </Marquee>
      </motion.section>

      <motion.section
        variants={heroContainer}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
      >
        <BentoGrid className="auto-rows-[minmax(8.5rem,auto)] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
          {storeHighlights.map((highlight) => {
            const Icon = highlight.icon

            return (
              <motion.div
                key={highlight.title}
                variants={revealItem}
                whileHover={{ y: -4 }}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-sm transition-shadow duration-300 hover:shadow-xl ${highlight.span}`}
              >
                <div
                  className={`pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full ${highlight.halo} blur-3xl transition-transform duration-500 group-hover:scale-110`}
                />

                {highlight.kind === 'feature' && (
                  <div className="pointer-events-none absolute inset-x-6 top-[45%] hidden sm:block">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-orange-500 ring-4 ring-orange-500/15" />
                      <span className="h-px flex-1 bg-gradient-to-r from-orange-400/70 via-amber-400/70 to-rose-400/70" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500 ring-4 ring-amber-500/15" />
                      <span className="h-px flex-1 bg-gradient-to-r from-amber-400/70 to-rose-400/70" />
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500 ring-4 ring-rose-500/15" />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                      <span>Ordered</span>
                      <span>Shipped</span>
                      <span>Delivered</span>
                    </div>
                  </div>
                )}

                <div className="relative flex items-start justify-between gap-3">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${highlight.tint} ${highlight.accent}`}
                  >
                    <Icon size={22} />
                  </span>
                  <span
                    className={`rounded-full border border-line/80 bg-canvas px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${highlight.accent}`}
                  >
                    {highlight.eyebrow}
                  </span>
                </div>

                <div className="relative mt-6">
                  <p className="text-lg font-bold tracking-tight text-ink sm:text-xl">
                    {highlight.title}
                  </p>
                  <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {highlight.description}
                  </p>

                  {highlight.kind === 'feature' && (
                    <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 dark:bg-orange-950/40 px-2.5 py-1 text-orange-600 dark:text-orange-400">
                        <Zap size={12} />
                        {highlight.footnote}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 tabular-nums">
                        Free over $75
                      </span>
                    </div>
                  )}

                  {highlight.kind === 'tall' && (
                    <div className="mt-5 flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                        30
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                        day window
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </BentoGrid>
      </motion.section>

      {categoryTiles.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          aria-labelledby="shop-by-category"
          className="space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-orange-600 dark:text-orange-400">
                Curated departments
              </p>
              <h2
                id="shop-by-category"
                className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl"
              >
                Shop by category
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Jump straight into the department you came for.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCategorySelect('All')}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-orange-600 dark:text-orange-400 transition-colors hover:border-orange-200 dark:hover:border-orange-900/60 hover:bg-orange-50 dark:hover:bg-orange-950/40"
            >
              View all products
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {categoryTiles.map((tile) => (
              <motion.button
                key={tile.id}
                type="button"
                onClick={() => handleCategorySelect(tile.name)}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                aria-label={`Shop ${tile.name}, ${tile.count} item${tile.count === 1 ? '' : 's'}`}
                className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-[#1c1917] text-left shadow-sm transition-shadow duration-300 hover:shadow-xl sm:aspect-[4/5] sm:rounded-2xl"
              >
                {tile.cover && (
                  <img
                    src={tile.cover}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                )}
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 bg-gradient-to-br ${tile.gradient} ${
                    tile.cover ? 'opacity-55 mix-blend-multiply' : ''
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1c1917]/95 via-[#1c1917]/45 to-[#1c1917]/5"
                />
                <span className="relative flex h-full flex-col justify-between p-2.5 sm:p-4">
                  <span className="hidden h-8 w-8 items-center justify-center self-end rounded-full border border-white/25 bg-white/10 text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100 sm:inline-flex">
                    <ArrowUpRight size={15} />
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words text-xs font-bold leading-tight text-white sm:text-sm">
                      {tile.name}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium tabular-nums text-white/75 sm:text-xs">
                      {tile.count} item{tile.count === 1 ? '' : 's'}
                    </span>
                  </span>
                </span>
              </motion.button>
            ))}
          </div>
        </motion.section>
      )}

      {editorPick && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          aria-labelledby="editors-spotlight"
          className="relative overflow-hidden rounded-[2rem] border border-line bg-surface shadow-[0_40px_90px_-60px_rgba(194,65,12,0.55)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl"
          />
          <div className="relative grid lg:grid-cols-[1.08fr_0.92fr]">
            <div className="group relative order-1 min-h-[17rem] overflow-hidden bg-surface lg:order-2 lg:min-h-[26rem]">
              <img
                src={editorPick.image}
                alt={editorPick.title}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c1917]/60 via-[#1c1917]/5 to-transparent" />
              <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-bold tabular-nums text-white backdrop-blur">
                  <Star size={12} className="fill-amber-300 text-amber-300" />
                  {(editorPick.averageRating || 0).toFixed(1)} ·{' '}
                  {editorPick.reviewCount || 0} review
                  {(editorPick.reviewCount || 0) === 1 ? '' : 's'}
                </span>
                <Tag
                  color="geekblue"
                  className="m-0 border-0 !bg-orange-600/90 !font-semibold !text-white"
                >
                  {editorPick.category}
                </Tag>
              </div>
            </div>

            <div className="relative order-2 flex flex-col justify-center p-6 sm:p-8 lg:order-1 lg:p-10">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-orange-600 dark:text-orange-400">
                <Sparkles size={14} />
                Editor&apos;s Spotlight
              </p>
              <h2
                id="editors-spotlight"
                className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl"
              >
                {editorPick.title}
              </h2>
              <p className="mt-3 line-clamp-3 max-w-md text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                {editorPick.description}
              </p>

              <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    Price
                  </p>
                  <p className="mt-1 text-3xl font-extrabold tabular-nums text-ink">
                    ${editorPick.price.toFixed(2)}
                  </p>
                </div>
                <div className="h-10 w-px bg-line" aria-hidden="true" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                    Stock
                  </p>
                  <p
                    className={`mt-1 text-sm font-bold tabular-nums ${
                      editorPick.stock <= 3
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {editorPick.stock} available
                  </p>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <motion.div whileTap={{ scale: 0.97 }}>
                  <Link to={`/products/${editorPick.id}`}>
                    <Button
                      type="primary"
                      size="large"
                      className="!h-11 !rounded-xl !font-bold !shadow-lg !shadow-orange-500/25"
                    >
                      Shop this pick
                      <ArrowRight size={16} />
                    </Button>
                  </Link>
                </motion.div>
                <button
                  type="button"
                  onClick={() => handleCategorySelect(editorPick.category)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:bg-surface hover:text-ink"
                >
                  More in {editorPick.category}
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      )}

      <section
        ref={catalogRef}
        id="catalog-section"
        className="scroll-mt-24 space-y-5"
      >
        <div className="glass-card space-y-4 rounded-3xl p-4 sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <Input.Search
              allowClear
              size="large"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onSearch={(value) => setSearch(value)}
              className="w-full xl:max-w-sm"
            />

            <div className="flex flex-wrap gap-2">
              {categoryNames.map((category) => {
                const isActive = selectedCategory === category

                return (
                  <motion.button
                    key={category}
                    type="button"
                    onClick={() => handleCategorySelect(category)}
                    whileTap={{ scale: 0.96 }}
                    className={`relative inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-ink'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeCategoryPill"
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-rose-600 shadow-lg shadow-orange-500/30"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 30,
                        }}
                      />
                    )}
                    <span className="relative z-10">{category}</span>
                  </motion.button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-white/60 pt-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Price
                </span>
                <InputNumber
                  min={0}
                  max={500}
                  value={minPrice}
                  onChange={(value) => setMinPrice(value)}
                  prefix="$"
                  placeholder="Min"
                  className="w-24"
                  aria-label="Minimum price"
                />
                <span className="text-slate-400">–</span>
                <InputNumber
                  min={0}
                  max={500}
                  value={maxPrice}
                  onChange={(value) => setMaxPrice(value)}
                  prefix="$"
                  placeholder="Max"
                  className="w-24"
                  aria-label="Maximum price"
                />
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <Switch
                  checked={inStockOnly}
                  onChange={setInStockOnly}
                  size="small"
                />
                In Stock Only
              </label>

              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Sort By
                </span>
                <Select<SortOption>
                  value={sort}
                  options={sortOptions}
                  onChange={setSort}
                  className="w-48"
                />
              </div>

              <div className="relative inline-flex items-center rounded-full border border-line bg-surface/80 p-1">
                {(['grid', 'list'] as ViewMode[]).map((mode) => {
                  const isActive = viewMode === mode

                  return (
                    <motion.button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      whileTap={{ scale: 0.94 }}
                      className={`relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-ink'
                      }`}
                      aria-pressed={isActive}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="viewTogglePill"
                          className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-600 to-amber-600 shadow-md shadow-orange-500/30"
                          transition={{
                            type: 'spring',
                            stiffness: 400,
                            damping: 30,
                          }}
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {mode === 'grid' ? (
                          <LayoutGrid size={14} />
                        ) : (
                          <List size={14} />
                        )}
                        {mode === 'grid' ? 'Gallery' : 'Showcase'}
                      </span>
                    </motion.button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasActiveFilters && (
                <Button icon={<RotateCcw size={14} />} onClick={resetFilters}>
                  Reset Filters
                </Button>
              )}
              <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {isLoading
                  ? 'Loading products...'
                  : `Showing ${products.length} product${
                      products.length === 1 ? '' : 's'
                    }`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Product <span className="text-gradient">catalog</span>
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {selectedCategory === 'All'
                ? 'Browse our full collection.'
                : `Browsing ${selectedCategory}.`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/40 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
            <Sparkles size={13} />
            {viewMode === 'grid' ? 'Gallery view' : 'Editorial showcase'}
          </span>
        </div>

        {isError ? (
          <Alert
            type="error"
            showIcon
            message="Could not load products"
            description="Please make sure the API server is running and try again."
          />
        ) : isLoading ? (
          <div className="flex justify-center rounded-3xl border border-line bg-surface py-24">
            <Spin size="large" />
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-surface py-16">
            <Empty
              description={
                hasActiveFilters
                  ? debouncedSearch
                    ? `No products found for "${debouncedSearch}"`
                    : 'No products match these filters'
                  : 'No products available yet'
              }
            >
              {hasActiveFilters && (
                <Button onClick={resetFilters}>Clear filters</Button>
              )}
            </Empty>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {viewMode === 'grid' ? (
              <motion.div
                key="grid"
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6"
              >
                {products.map((product, index) => (
                  <motion.article
                    key={`grid-${product.id}`}
                    layout
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: 0.45,
                      delay: Math.min(index * 0.05, 0.35),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group relative flex flex-col overflow-hidden rounded-xl border border-line/70 bg-surface shadow-[0_10px_30px_-20px_rgba(28,25,23,0.3)] transition-[box-shadow,border-color] duration-300 hover:border-orange-200/80 dark:hover:border-orange-900/60 hover:shadow-[0_34px_70px_-30px_rgba(194,65,12,0.5)] sm:rounded-2xl"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                      <Link
                        to={`/products/${product.id}`}
                        className="block h-full w-full"
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1c1917]/55 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      </Link>

                      <Tag
                        color="geekblue"
                        className="!absolute left-2 top-2 m-0 max-w-[calc(100%-3.5rem)] overflow-hidden whitespace-nowrap border-0 !bg-orange-600/90 !text-[10px] !font-semibold !text-white backdrop-blur sm:left-3 sm:top-3 sm:!text-xs"
                      >
                        {product.category}
                      </Tag>

                      {!isShop && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          whileHover={{ scale: 1.06 }}
                          onClick={() => handleWishlistToggle(product)}
                          aria-label={
                            wishlistIds.includes(product.id)
                              ? `Remove ${product.title} from wishlist`
                              : `Save ${product.title} to wishlist`
                          }
                          aria-pressed={wishlistIds.includes(product.id)}
                          className="absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/85 text-slate-600 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-300 shadow-lg backdrop-blur transition-colors hover:bg-surface sm:right-3 sm:top-3 sm:h-11 sm:w-11"
                        >
                          <motion.span
                            key={
                              wishlistIds.includes(product.id)
                                ? 'saved'
                                : 'idle'
                            }
                            initial={{ scale: 0.6 }}
                            animate={{ scale: [0.85, 1.25, 1] }}
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 16,
                            }}
                            className="inline-flex"
                          >
                            <Heart
                              size={19}
                              className={
                                wishlistIds.includes(product.id)
                                  ? 'fill-rose-500 text-rose-500'
                                  : ''
                              }
                            />
                          </motion.span>
                        </motion.button>
                      )}

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        whileHover={{ scale: 1.08 }}
                        onClick={() => openQuickView(product)}
                        className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-700 dark:bg-slate-900/90 dark:text-slate-200 opacity-100 shadow-lg backdrop-blur transition-all duration-300 hover:bg-orange-600 hover:text-white sm:bottom-auto sm:right-3 sm:top-[4.75rem] sm:h-11 sm:w-11 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
                        aria-label={`Quick view ${product.title}`}
                      >
                        <Eye size={16} />
                      </motion.button>

                      <div className="absolute bottom-3 left-3 flex flex-col items-start gap-1.5">
                        {(product.averageRating || 0) >= 4.7 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-lg">
                            <Star size={11} className="fill-white" />
                            Bestseller
                          </span>
                        )}
                        {topPricedIds.has(product.id) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-600/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-lg">
                            <Sparkles size={11} />
                            Editor&apos;s Pick
                          </span>
                        )}
                        {product.stock > 0 && product.stock <= 3 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-lg">
                            <Flame size={11} />
                            Only {product.stock} left
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-2.5 sm:p-4">
                      <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                        <p className="truncate text-[11px] font-semibold text-slate-400 sm:text-xs">
                          Sold by {product.owner?.name || 'ShopEase Official'}
                        </p>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 sm:px-2 sm:text-xs">
                          <Star size={11} className="fill-amber-400 text-amber-400" />
                          {(product.averageRating || 0).toFixed(1)}
                        </span>
                      </div>

                      <Link
                        to={`/products/${product.id}`}
                        className="mt-1.5 line-clamp-2 text-xs font-bold leading-snug text-ink transition-colors hover:text-orange-600 dark:hover:text-orange-400 sm:mt-2 sm:text-sm"
                      >
                        {product.title}
                      </Link>

                      <div className="mt-1 hidden items-center gap-1.5 sm:flex">
                        <Rate
                          allowHalf
                          disabled
                          value={product.averageRating || 0}
                          style={{ fontSize: 13 }}
                        />
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          ({product.reviewCount || 0})
                        </span>
                      </div>

                      <p className="mt-1 line-clamp-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400 sm:mt-2 sm:line-clamp-2 sm:text-xs sm:leading-5">
                        {product.description}
                      </p>

                      <div className="mt-auto pt-2.5 sm:pt-4">
                        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                          <span className="text-gradient text-sm font-bold tabular-nums sm:text-base">
                            ${product.price.toFixed(2)}
                          </span>
                          {product.stock === 0 ? (
                            <Tag
                              color="red"
                              className="m-0 !px-1.5 !text-[10px] sm:!px-2 sm:!text-xs"
                            >
                              Out of Stock
                            </Tag>
                          ) : product.stock <= 3 ? (
                            <Tag
                              color="orange"
                              className="m-0 !px-1.5 !text-[10px] sm:!px-2 sm:!text-xs"
                            >
                              Low Stock
                            </Tag>
                          ) : (
                            <Tag
                              color="green"
                              className="m-0 !px-1.5 !text-[10px] sm:!px-2 sm:!text-xs"
                            >
                              In Stock
                            </Tag>
                          )}
                        </div>

                        <motion.div
                          whileTap={{ scale: 0.97 }}
                          className="mt-2.5 sm:mt-3"
                        >
                          <Button
                            type="primary"
                            block
                            icon={<ShoppingCart size={16} />}
                            disabled={isShop || product.stock <= 0}
                            onClick={() => handleAddToCart(product)}
                            className="!h-10 !rounded-lg !px-2 !text-xs !font-semibold !shadow-lg !shadow-orange-500/25 sm:!h-11 sm:!rounded-xl sm:!px-4 sm:!text-sm"
                          >
                            Add to cart
                          </Button>
                        </motion.div>
                        {isShop && (
                          <p className="mt-2 text-center text-xs font-medium text-amber-600 dark:text-amber-400">
                            Shop accounts cannot order
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.article>
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="list"
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {products.map((product, index) => (
                  <motion.article
                    key={`list-${product.id}`}
                    layout
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: 0.45,
                      delay: Math.min(index * 0.05, 0.3),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group relative flex flex-col gap-5 overflow-hidden rounded-3xl border border-line/70 bg-surface p-4 shadow-[0_10px_30px_-22px_rgba(28,25,23,0.3)] transition-[box-shadow,border-color] duration-300 hover:border-orange-200/80 dark:hover:border-orange-900/60 hover:shadow-[0_34px_70px_-32px_rgba(194,65,12,0.45)] sm:flex-row sm:p-5"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <div className="relative h-56 w-full shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-44 sm:w-60">
                      <Link
                        to={`/products/${product.id}`}
                        className="block h-full w-full"
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c1917]/45 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      </Link>
                      <Tag
                        color="geekblue"
                        className="!absolute left-2 top-2 m-0 max-w-[calc(100%-3.5rem)] overflow-hidden whitespace-nowrap border-0 !bg-orange-600/90 !text-[10px] !font-semibold !text-white backdrop-blur sm:left-3 sm:top-3 sm:!text-xs"
                      >
                        {product.category}
                      </Tag>

                      {!isShop && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          whileHover={{ scale: 1.06 }}
                          onClick={() => handleWishlistToggle(product)}
                          aria-label={
                            wishlistIds.includes(product.id)
                              ? `Remove ${product.title} from wishlist`
                              : `Save ${product.title} to wishlist`
                          }
                          aria-pressed={wishlistIds.includes(product.id)}
                          className="absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/85 text-slate-600 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-300 shadow-lg backdrop-blur transition-colors hover:bg-surface sm:right-3 sm:top-3 sm:h-11 sm:w-11"
                        >
                          <motion.span
                            key={
                              wishlistIds.includes(product.id)
                                ? 'saved'
                                : 'idle'
                            }
                            initial={{ scale: 0.6 }}
                            animate={{ scale: [0.85, 1.25, 1] }}
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 16,
                            }}
                            className="inline-flex"
                          >
                            <Heart
                              size={19}
                              className={
                                wishlistIds.includes(product.id)
                                  ? 'fill-rose-500 text-rose-500'
                                  : ''
                              }
                            />
                          </motion.span>
                        </motion.button>
                      )}

                      <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                        {(product.averageRating || 0) >= 4.7 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-lg">
                            <Star size={11} className="fill-white" />
                            Bestseller
                          </span>
                        )}
                        {topPricedIds.has(product.id) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-600/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-lg">
                            <Sparkles size={11} />
                            Editor&apos;s Pick
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-slate-400">
                            Sold by {product.owner?.name || 'ShopEase Official'}
                          </p>
                          <Link
                            to={`/products/${product.id}`}
                            className="mt-1 line-clamp-1 text-lg font-extrabold tracking-tight text-ink transition-colors hover:text-orange-600 dark:hover:text-orange-400"
                          >
                            {product.title}
                          </Link>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <Rate
                              allowHalf
                              disabled
                              value={product.averageRating || 0}
                              style={{ fontSize: 14 }}
                            />
                            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                              {(product.averageRating || 0).toFixed(1)}
                            </span>
                            <span className="text-xs text-slate-400">
                              ({product.reviewCount || 0} reviews)
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-gradient text-2xl font-extrabold tabular-nums">
                            ${product.price.toFixed(2)}
                          </p>
                          {product.stock === 0 ? (
                            <Tag color="red" className="m-0 mt-1">
                              Out of Stock
                            </Tag>
                          ) : (
                            <Tag
                              color={product.stock <= 3 ? 'orange' : 'green'}
                              className="m-0 mt-1"
                            >
                              {product.stock <= 3
                                ? `Only ${product.stock} left`
                                : 'In Stock'}
                            </Tag>
                          )}
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                        {product.description}
                      </p>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                          <span>Stock availability</span>
                          <span>{product.stock} units</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{
                              width:
                                product.stock === 0
                                  ? '0%'
                                  : `${Math.min(100, Math.max(6, (product.stock / 20) * 100))}%`,
                            }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-orange-500 to-amber-500"
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-auto sm:pt-4">
                        <motion.div whileTap={{ scale: 0.97 }}>
                          <Button
                            type="primary"
                            icon={<ShoppingCart size={16} />}
                            disabled={isShop || product.stock <= 0}
                            onClick={() => handleAddToCart(product)}
                            className="!h-11 !rounded-xl !font-semibold !shadow-lg !shadow-orange-500/25"
                          >
                            Add to cart
                          </Button>
                        </motion.div>
                        <motion.div whileTap={{ scale: 0.97 }}>
                          <Button
                            icon={<Eye size={16} />}
                            onClick={() => openQuickView(product)}
                            className="!h-11 !rounded-xl !font-semibold"
                          >
                            Quick view
                          </Button>
                        </motion.div>
                        <Link
                          to={`/products/${product.id}`}
                          className="inline-flex items-center gap-1 px-2 text-sm font-semibold text-orange-600 dark:text-orange-400 transition-colors hover:text-orange-700 dark:hover:text-orange-400"
                        >
                          Details
                          <ArrowRight size={14} />
                        </Link>
                        {isShop && (
                          <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
                            Shop accounts cannot order
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.article>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </section>

      <Modal
        open={isQuickViewOpen}
        onCancel={closeQuickView}
        afterClose={() => setQuickViewProduct(null)}
        footer={null}
        centered
        width={920}
        destroyOnHidden
        styles={{ body: { padding: 0 } }}
      >
        {quickViewProduct && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-0 md:grid-cols-[1.02fr_1fr]"
          >
            <div className="relative min-h-64 overflow-hidden rounded-t-2xl bg-surface md:rounded-l-2xl md:rounded-tr-none">
              <img
                src={quickViewProduct.image}
                alt={quickViewProduct.title}
                className="h-full max-h-[420px] w-full object-cover"
              />
              <Tag
                color="geekblue"
                className="absolute left-4 top-4 m-0 border-0 !bg-orange-600/90 !font-semibold !text-white backdrop-blur"
              >
                {quickViewProduct.category}
              </Tag>
              <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#1c1917]/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                <Star size={12} className="fill-amber-300 text-amber-300" />
                {(quickViewProduct.averageRating || 0).toFixed(1)} verified
                rating
              </span>
            </div>

            <div className="flex flex-col p-5 sm:p-7">
              <p className="text-xs font-semibold text-slate-400">
                Sold by{' '}
                {quickViewProduct.owner?.name || 'ShopEase Official'}
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
                {quickViewProduct.title}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Rate
                  allowHalf
                  disabled
                  value={quickViewProduct.averageRating || 0}
                  style={{ fontSize: 16 }}
                />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {(quickViewProduct.averageRating || 0).toFixed(1)}
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  ({quickViewProduct.reviewCount || 0} reviews)
                </span>
              </div>

              <p className="text-gradient mt-4 text-3xl font-extrabold tabular-nums">
                ${quickViewProduct.price.toFixed(2)}
              </p>

              <p className="mt-3 max-h-36 overflow-y-auto whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
                {quickViewProduct.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Stock:</span>
                {quickViewProduct.stock > 0 ? (
                  <Tag color={quickViewProduct.stock <= 3 ? 'orange' : 'green'}>
                    {quickViewProduct.stock} available
                  </Tag>
                ) : (
                  <Tag color="red">Out of stock</Tag>
                )}
              </div>

              <div className="mt-5 flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Quantity
                </span>
                <div className="inline-flex items-center overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() =>
                      setQuickViewQty((value) => Math.max(1, value - 1))
                    }
                    disabled={quickViewQty <= 1}
                    className="flex h-11 w-11 items-center justify-center text-slate-600 dark:text-slate-300 transition-colors hover:bg-canvas disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </motion.button>
                  <span className="w-10 text-center text-sm font-bold text-ink">
                    {quickViewQty}
                  </span>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() =>
                      setQuickViewQty((value) =>
                        Math.min(
                          Math.max(1, quickViewProduct.stock),
                          value + 1,
                        ),
                      )
                    }
                    disabled={quickViewQty >= Math.max(1, quickViewProduct.stock)}
                    className="flex h-11 w-11 items-center justify-center text-slate-600 dark:text-slate-300 transition-colors hover:bg-canvas disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </motion.button>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <motion.div
                  whileTap={{ scale: 0.97 }}
                  className="sm:flex-1"
                >
                  <Button
                    type="primary"
                    size="large"
                    block
                    icon={<ShoppingCart size={17} />}
                    disabled={isShop || quickViewProduct.stock <= 0}
                    onClick={() => {
                      handleAddToCart(quickViewProduct, quickViewQty)
                      closeQuickView()
                    }}
                    className="!h-11 !rounded-xl !font-bold !shadow-lg !shadow-orange-500/25"
                  >
                    Add to cart
                  </Button>
                </motion.div>
                <Link
                  to={`/products/${quickViewProduct.id}`}
                  onClick={closeQuickView}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:border-orange-300 dark:hover:border-orange-800 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-700 dark:hover:text-orange-400"
                >
                  View Full Details
                  <ArrowRight size={14} />
                </Link>
              </div>

              {isShop && (
                <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                  Shop accounts cannot order
                </p>
              )}
            </div>
          </motion.div>
        )}
      </Modal>
    </div>
  )
}

export default HomePage
