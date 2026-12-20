import {
  Alert,
  App,
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Rate,
  Spin,
  Tag,
} from 'antd'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BadgeCheck,
  Heart,
  Lock,
  MessageSquare,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  Truck,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductImageZoom from '../components/ProductImageZoom'
import { DotPattern } from '@/components/ui/dot-pattern'
import { ShimmerButton } from '../components/ui/shimmer-button'
import {
  useCreateProductReviewMutation,
  useDeleteProductReviewMutation,
  useGetProductByIdQuery,
  useGetProductReviewsQuery,
  useGetProductsQuery,
  useReplyToReviewMutation,
  useToggleReviewHelpfulMutation,
  useToggleWishlistMutation,
} from '../store/api/apiSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { addToCart } from '../store/slices/cartSlice'
import type { Product, Review } from '../types'
import { getErrorMessage } from '../utils/getErrorMessage'

interface ProductDetailsContentProps {
  product: Product
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

type ProductView = 'overview' | 'shipping' | 'reviews'

const productViews = [
  { key: 'overview' as const, label: 'Overview & Highlights', icon: Sparkles },
  { key: 'shipping' as const, label: 'Shipping & Guarantee', icon: Truck },
  { key: 'reviews' as const, label: 'Customer Reviews', icon: Star },
]

const overviewHighlights = [
  {
    icon: BadgeCheck,
    title: 'Verified quality',
    description: 'Backed by real customer reviews and ratings.',
    tone: 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400',
  },
  {
    icon: Package,
    title: 'Ready to ship',
    description: 'Stock is checked live so you never wait in vain.',
    tone: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400',
  },
  {
    icon: Truck,
    title: 'Fast dispatch',
    description: 'Orders are packed and handed to couriers within 24h.',
    tone: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400',
  },
  {
    icon: ShieldCheck,
    title: 'Buyer protection',
    description: 'Secure payments and a simple 30-day return window.',
    tone: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400',
  },
]

const shippingHighlights = [
  {
    icon: Truck,
    title: 'Free express shipping',
    description: 'Complimentary on orders over $75. Otherwise a flat $9.99.',
  },
  {
    icon: Package,
    title: 'Tracked delivery',
    description: 'A tracking number is added to your order as soon as it ships.',
  },
  {
    icon: RotateCcw,
    title: '30-day easy returns',
    description: 'Changed your mind? Return eligible items within 30 days.',
  },
  {
    icon: Lock,
    title: 'Secure checkout',
    description: 'Card, wallet, and cash-on-delivery options are fully protected.',
  },
]

interface ReviewFormValues {
  rating: number
  comment?: string
}

const ratingMoods: Record<number, { label: string; className: string }> = {
  1: { label: 'Poor', className: 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300' },
  2: { label: 'Fair', className: 'bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-400' },
  3: { label: 'Good', className: 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300' },
  4: { label: 'Great', className: 'bg-lime-100 dark:bg-lime-950/50 text-lime-700 dark:text-lime-300' },
  5: { label: 'Outstanding!', className: 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400' },
}

const avatarGradients = [
  'from-orange-500 to-amber-500',
  'from-emerald-500 to-teal-500',
  'from-rose-500 to-pink-500',
  'from-amber-500 to-orange-500',
  'from-sky-500 to-cyan-500',
  'from-rose-500 to-rose-500',
]

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'U'

const getAvatarGradient = (seed: number) =>
  avatarGradients[Math.abs(seed) % avatarGradients.length]

const formatReviewDate = (value: string) => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const diffDays = Math.floor((Date.now() - date.getTime()) / 86400000)

  if (diffDays <= 0) {
    return 'Today'
  }

  if (diffDays === 1) {
    return 'Yesterday'
  }

  if (diffDays < 7) {
    return `${diffDays} days ago`
  }

  return formatDate(value)
}

const AnimatedRatingStars = ({ value }: { value: number }) => (
  <div
    className="flex items-center gap-0.5"
    aria-label={`${value.toFixed(1)} out of 5 stars`}
  >
    {[1, 2, 3, 4, 5].map((star) => {
      const fill = Math.max(0, Math.min(1, value - (star - 1)))

      return (
        <motion.span
          key={star}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 420,
            damping: 22,
            delay: star * 0.05,
          }}
          className="relative inline-flex"
        >
          <Star size={20} className="text-line" fill="currentColor" />
          <span
            className="absolute inset-y-0 left-0 overflow-hidden"
            style={{ width: `${fill * 100}%` }}
          >
            <Star size={20} className="text-amber-400" fill="currentColor" />
          </span>
        </motion.span>
      )
    })}
  </div>
)

const ProductReviews = ({ product }: { product: Product }) => {
  const productId = product.id
  const user = useAppSelector((state) => state.auth.user)
  const navigate = useNavigate()
  const { message } = App.useApp()
  const [form] = Form.useForm<ReviewFormValues>()
  const {
    data: reviews = [],
    isLoading,
    isError,
  } = useGetProductReviewsQuery(productId)
  const [createProductReview, { isLoading: isSubmitting }] =
    useCreateProductReviewMutation()
  const [deleteProductReview] = useDeleteProductReviewMutation()
  const [toggleReviewHelpful] = useToggleReviewHelpfulMutation()
  const [replyToReview, { isLoading: isReplying }] = useReplyToReviewMutation()

  const [ratingFilter, setRatingFilter] = useState<number | null>(null)
  const [hoverRating, setHoverRating] = useState(0)
  const [helpfulPendingId, setHelpfulPendingId] = useState<number | null>(null)
  const [replyingReview, setReplyingReview] = useState<Review | null>(null)
  const [replyDraft, setReplyDraft] = useState('')

  const watchedRating = Form.useWatch('rating', form)
  const activeRating = hoverRating || watchedRating || 0
  const activeMood = activeRating > 0 ? ratingMoods[activeRating] ?? null : null

  const canManageReplies =
    user?.role === 'admin' ||
    (user?.role === 'shop' && product.ownerId === user.id)

  const openReplyModal = (review: Review) => {
    setReplyingReview(review)
    setReplyDraft(review.ownerReply ?? '')
  }

  const closeReplyModal = () => {
    setReplyingReview(null)
    setReplyDraft('')
  }

  const handleReply = async () => {
    if (!replyingReview) {
      return
    }

    const reply = replyDraft.trim()

    if (!reply) {
      message.warning('Please write a reply first')
      return
    }

    try {
      await replyToReview({ id: replyingReview.id, reply }).unwrap()
      message.success('Reply posted!')
      closeReplyModal()
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not post your reply'))
    }
  }

  const handleSubmit = async (values: ReviewFormValues) => {
    try {
      await createProductReview({
        productId,
        rating: values.rating,
        comment: values.comment ?? '',
      }).unwrap()
      message.success('Thanks for rating this product!')
      form.resetFields()
      setHoverRating(0)
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not submit your review'))
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteProductReview(id).unwrap()
      message.success('Review deleted')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not delete the review'))
    }
  }

  const handleHelpful = async (review: Review) => {
    if (!user) {
      message.info('Please log in to mark reviews as helpful')
      navigate('/login')
      return
    }

    if (helpfulPendingId !== null) {
      return
    }

    setHelpfulPendingId(review.id)

    try {
      await toggleReviewHelpful(review.id).unwrap()
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update your vote'))
    } finally {
      setHelpfulPendingId(null)
    }
  }

  const ratingBuckets = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => Math.round(review.rating) === star)
      .length,
  }))
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0
  const verifiedCount = reviews.filter(
    (review) => review.verifiedPurchase,
  ).length
  const filteredReviews =
    ratingFilter === null
      ? reviews
      : reviews.filter(
          (review) => Math.round(review.rating) === ratingFilter,
        )

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink">
          Customer Reviews &amp; Ratings
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {reviews.length} review{reviews.length === 1 ? '' : 's'}
        </p>
      </div>

      {!isLoading && !isError && reviews.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-white via-canvas to-orange-50/60 p-5 shadow-sm dark:from-surface dark:to-orange-950/30 sm:p-7"
        >
          <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-white/80 p-4 text-center shadow-sm ring-1 ring-line dark:bg-surface/80">
              <p className="text-5xl font-black tracking-tighter text-ink">
                {averageRating.toFixed(1)}
                <span className="ml-1 text-lg font-semibold text-slate-400">
                  / 5
                </span>
              </p>
              <AnimatedRatingStars value={averageRating} />
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Based on {reviews.length} review
                {reviews.length === 1 ? '' : 's'}
              </p>
              {verifiedCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <BadgeCheck size={12} /> {verifiedCount} verified purchase
                  {verifiedCount === 1 ? '' : 's'}
                </span>
              )}
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-ink">
                    Rating breakdown
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tap a row to filter reviews
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRatingFilter(null)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                    ratingFilter === null
                      ? 'bg-[#1c1917] text-white shadow-sm'
                      : 'bg-surface text-slate-600 dark:text-slate-300 ring-1 ring-line hover:bg-surface'
                  }`}
                >
                  All Ratings
                </button>
              </div>

              <div className="space-y-2">
                {ratingBuckets.map((bucket, index) => {
                  const percent =
                    reviews.length > 0
                      ? (bucket.count / reviews.length) * 100
                      : 0
                  const isActive = ratingFilter === bucket.star

                  return (
                    <button
                      key={bucket.star}
                      type="button"
                      onClick={() =>
                        setRatingFilter(isActive ? null : bucket.star)
                      }
                      aria-pressed={isActive}
                      className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left transition ${
                        isActive
                          ? 'bg-surface shadow-sm ring-1 ring-orange-200 dark:ring-orange-900/60'
                          : 'hover:bg-white/70 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span
                        className={`w-12 shrink-0 text-xs font-bold ${
                          isActive ? 'text-orange-700 dark:text-orange-400' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {bucket.star} star
                      </span>
                      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-line/80">
                        <motion.span
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{
                            duration: 0.7,
                            delay: index * 0.06,
                            ease: 'easeOut',
                          }}
                          className={`block h-full rounded-full ${
                            isActive
                              ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                              : 'bg-gradient-to-r from-amber-400 to-orange-500'
                          }`}
                        />
                      </span>
                      <span className="w-8 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        {bucket.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {ratingFilter !== null && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-orange-100 dark:border-orange-900/60 bg-orange-50/80 dark:bg-orange-950/40 px-4 py-2.5 text-sm text-orange-800 dark:text-orange-300">
                  <span className="font-medium">
                    Showing {filteredReviews.length} {ratingFilter}-star review
                    {filteredReviews.length === 1 ? '' : 's'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRatingFilter(null)}
                    className="font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-300"
                  >
                    Clear filter
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {user?.role === 'user' ? (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-ink">
                Share your experience
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                A star rating is enough — written reviews are optional.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 dark:bg-orange-950/40 px-3 py-1 text-[11px] font-semibold text-orange-700 dark:text-orange-400">
              <Sparkles size={12} /> Instant publish
            </span>
          </div>

          <Form<ReviewFormValues>
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={handleSubmit}
            className="mt-4"
          >
            <div className="flex flex-wrap items-end gap-3">
              <Form.Item
                name="rating"
                label="Your rating"
                rules={[
                  {
                    required: true,
                    message: 'Select a star rating to continue',
                  },
                ]}
                className="!mb-0"
              >
                <Rate
                  style={{ fontSize: 30 }}
                  onHoverChange={(value) => setHoverRating(value)}
                />
              </Form.Item>

              <div className="pb-1.5">
                <AnimatePresence mode="wait">
                  {activeMood && (
                    <motion.span
                      key={activeMood.label}
                      initial={{ opacity: 0, y: 6, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.9 }}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${activeMood.className}`}
                    >
                      <Star size={12} fill="currentColor" />
                      {activeMood.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <Form.Item
              name="comment"
              label="Written Review (Optional)"
              className="mt-4"
            >
              <Input.TextArea
                rows={3}
                maxLength={1500}
                showCount
                placeholder="Tell other shoppers what stood out (optional)..."
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              loading={isSubmitting}
              icon={<Sparkles size={15} />}
              className="!h-11 !rounded-xl !font-bold !shadow-lg !shadow-orange-500/20"
            >
              Submit review
            </Button>
          </Form>
        </motion.div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-canvas p-4 text-sm text-slate-600 dark:text-slate-300">
          <span>
            {user
              ? 'Only customer accounts can rate products.'
              : 'Log in to rate this product.'}
          </span>
          {!user && (
            <Link
              to="/login"
              className="font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-400"
            >
              Log in to review
            </Link>
          )}
        </div>
      )}

      <div className="mt-8">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Spin />
          </div>
        ) : isError ? (
          <Alert
            type="error"
            showIcon
            message="Could not load reviews"
            description="Please refresh the page and try again."
          />
        ) : reviews.length === 0 ? (
          <Empty description="No reviews yet. Be the first to review this product." />
        ) : filteredReviews.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-surface p-8 text-center"
          >
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No {ratingFilter}-star reviews yet.
            </p>
            <Button className="mt-3" onClick={() => setRatingFilter(null)}>
              Show all reviews
            </Button>
          </motion.div>
        ) : (
          <ul className="space-y-4">
            {filteredReviews.map((review, index) => {
              const comment = review.comment?.trim()
              const canDelete = Boolean(
                user &&
                  (user.id === review.userId || user.role === 'admin'),
              )
              const helpfulCount =
                review.helpfulCount ?? review.helpfulUserIds?.length ?? 0
              const hasVoted = Boolean(
                user && review.helpfulUserIds?.includes(user.id),
              )
              const isPendingHelpful = helpfulPendingId === review.id

              return (
                <motion.li
                  key={review.id}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.4,
                    delay: Math.min(index * 0.05, 0.3),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group relative overflow-hidden rounded-3xl border border-line bg-surface p-4 shadow-sm transition-shadow hover:shadow-lg sm:p-5"
                >
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${getAvatarGradient(
                        review.userId,
                      )} text-sm font-bold text-white shadow-sm`}
                    >
                      {getInitials(review.user.name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-ink">
                          {review.user.name}
                        </p>
                        {review.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-100">
                            <BadgeCheck size={12} /> Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Rate
                          disabled
                          value={review.rating}
                          style={{ fontSize: 13 }}
                        />
                        <span className="text-xs font-medium text-slate-400">
                          {formatReviewDate(review.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                      {canManageReplies && (
                        <Button
                          type="text"
                          size="small"
                          icon={<MessageSquare size={14} />}
                          onClick={() => openReplyModal(review)}
                        >
                          {review.ownerReply ? 'Edit reply' : 'Reply'}
                        </Button>
                      )}

                      {canDelete && (
                        <Popconfirm
                          title="Delete this review?"
                          description="This action cannot be undone."
                          okText="Delete"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleDelete(review.id)}
                        >
                          <Button
                            type="text"
                            danger
                            size="small"
                            icon={<Trash2 size={14} />}
                          >
                            Delete
                          </Button>
                        </Popconfirm>
                      )}
                    </div>
                  </div>

                  {comment ? (
                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">
                      {comment}
                    </p>
                  ) : (
                    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <MessageSquare size={12} />
                      Rated without a written comment
                    </span>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleHelpful(review)}
                      disabled={isPendingHelpful}
                      aria-pressed={hasVoted}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        hasVoted
                          ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                          : 'border-line bg-surface text-slate-600 dark:text-slate-300 hover:border-orange-200 dark:hover:border-orange-900/60 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-700 dark:hover:text-orange-400'
                      }`}
                    >
                      {isPendingHelpful ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      ) : (
                        <ThumbsUp size={13} />
                      )}
                      Helpful ({helpfulCount})
                    </motion.button>
                  </div>

                  {review.ownerReply && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: 0.08 }}
                      className="mt-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 sm:p-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        Seller response
                        {review.repliedAt
                          ? ` • ${formatDate(review.repliedAt)}`
                          : ''}
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm text-emerald-950 dark:text-emerald-100">
                        {review.ownerReply}
                      </p>
                    </motion.div>
                  )}
                </motion.li>
              )
            })}
          </ul>
        )}
      </div>

      <Modal
        title={
          replyingReview?.ownerReply ? 'Edit seller reply' : 'Reply to review'
        }
        open={Boolean(replyingReview)}
        onCancel={closeReplyModal}
        onOk={handleReply}
        okText={replyingReview?.ownerReply ? 'Update reply' : 'Post reply'}
        confirmLoading={isReplying}
        destroyOnHidden
      >
        {replyingReview && (
          <div className="space-y-4">
            <div className="rounded-xl bg-canvas p-3 text-sm text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-ink">
                {replyingReview.user.name}
              </span>{' '}
              wrote: {replyingReview.comment?.trim() || 'Star rating only'}
            </div>
            <Input.TextArea
              rows={4}
              value={replyDraft}
              placeholder="Write a public reply to this customer..."
              onChange={(event) => setReplyDraft(event.target.value)}
            />
          </div>
        )}
      </Modal>
    </motion.section>
  )
}

const ProductDetailsContent = ({ product }: ProductDetailsContentProps) => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { message } = App.useApp()
  const user = useAppSelector((state) => state.auth.user)
  const isShop = user?.role === 'shop'
  const [quantity, setQuantity] = useState(1)
  const [activeView, setActiveView] = useState<ProductView>('overview')
  const [toggleWishlist] = useToggleWishlistMutation()
  const { data: categoryProducts = [] } = useGetProductsQuery({
    category: product.category,
  })
  const inStock = product.stock > 0
  const isWishlisted = Boolean(user?.wishlist?.includes(product.id))
  const relatedPicks = categoryProducts
    .filter((item) => item.id !== product.id)
    .slice(0, 4)

  const handleWishlistToggle = async () => {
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
      message.success(
        isWishlisted ? 'Removed from wishlist' : 'Saved to wishlist',
      )
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update your wishlist'))
    }
  }

  const handleAddToCart = () => {
    if (!inStock || isShop) {
      return
    }

    if (!user) {
      message.info('Please log in to add items to your cart')
      navigate('/login')
      return
    }

    dispatch(addToCart({ product, quantity }))
    message.success('Added to cart')
  }

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-400"
      >
        ← Back to Shop
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-3 overflow-hidden rounded-[2rem]"
          >
            <DotPattern
              width={24}
              height={24}
              cr={1}
              className="text-orange-400 opacity-[0.18] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]"
            />
          </div>
          <div className="relative z-10">
            <ProductImageZoom
              src={product.image}
              alt={product.title}
              category={product.category}
              stock={product.stock}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-8"
        >
          <Tag color="geekblue" className="w-fit">
            {product.category}
          </Tag>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink">
            {product.title}
          </h1>

          <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
            Sold by {product.owner?.name || 'ShopEase Official'}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Rate
              allowHalf
              disabled
              value={product.averageRating || 0}
              style={{ fontSize: 16 }}
            />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {(product.averageRating || 0).toFixed(1)}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              ({product.reviewCount || 0} review
              {product.reviewCount === 1 ? '' : 's'})
            </span>
          </div>

          <p className="text-gradient mt-4 text-3xl font-extrabold tabular-nums">
            ${product.price.toFixed(2)}
          </p>

          <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {product.description}
          </p>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Availability:
            </span>
            {inStock ? (
              <Tag color="green">
                In stock ({product.stock} available)
              </Tag>
            ) : (
              <Tag color="red">Out of stock</Tag>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Quantity</span>
            <motion.div whileTap={{ scale: 0.97 }}>
              <InputNumber
                min={1}
                max={Math.max(1, product.stock)}
                value={quantity}
                disabled={!inStock || isShop}
                onChange={(value) =>
                  setQuantity(typeof value === 'number' ? value : 1)
                }
                className="w-24"
              />
            </motion.div>
            <motion.span
              key={quantity}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="rounded-full bg-orange-50 dark:bg-orange-950/40 px-2.5 py-1 text-xs font-bold text-orange-600 dark:text-orange-400"
            >
              {quantity} × ${product.price.toFixed(2)}
            </motion.span>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <motion.div whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
              <ShimmerButton
                type="button"
                onClick={handleAddToCart}
                disabled={!inStock || isShop}
                background="#c2410c"
                shimmerColor="#c7d2fe"
                borderRadius="12px"
                className="!h-12 w-full !px-6 !text-sm !font-bold shadow-lg shadow-orange-500/25 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  <ShoppingCart size={18} />
                  {inStock ? 'Add to cart' : 'Out of stock'}
                </span>
              </ShimmerButton>
            </motion.div>

            {!isShop && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleWishlistToggle}
                aria-pressed={isWishlisted}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                  isWishlisted
                    ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                    : 'border-line bg-surface text-slate-700 dark:text-slate-200 hover:border-rose-200 dark:hover:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400'
                }`}
              >
                <motion.span
                  key={isWishlisted ? 'saved' : 'unsaved'}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: [0.85, 1.25, 1] }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  className="inline-flex"
                >
                  <Heart
                    size={18}
                    className={
                      isWishlisted ? 'fill-rose-500 text-rose-500' : ''
                    }
                  />
                </motion.span>
                {isWishlisted ? 'Saved' : 'Save to wishlist'}
              </motion.button>
            )}
          </div>

          {isShop && (
            <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
              Shop accounts cannot order
            </p>
          )}

          <div className="mt-auto flex flex-wrap gap-2 pt-6 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 transition-colors hover:border-emerald-200 dark:hover:border-emerald-900/60 hover:text-emerald-700 dark:hover:text-emerald-400">
              <Lock size={12} className="text-emerald-500" /> Secure checkout
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 transition-colors hover:border-orange-200 dark:hover:border-orange-900/60 hover:text-orange-700 dark:hover:text-orange-400">
              <Truck size={12} className="text-orange-500" /> Tracked delivery
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 transition-colors hover:border-sky-200 dark:hover:border-sky-900/60 hover:text-sky-700 dark:hover:text-sky-400">
              <RotateCcw size={12} className="text-sky-500" /> 30-day returns
            </span>
          </div>
        </motion.div>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
      >
        <div
          role="tablist"
          aria-label="Product information"
          className="flex flex-wrap gap-2"
        >
          {productViews.map((view) => {
            const Icon = view.icon
            const isActive = activeView === view.key

            return (
              <button
                key={view.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveView(view.key)}
                className={`relative inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-ink'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="productViewPill"
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-rose-600 shadow-lg shadow-orange-500/30"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <Icon size={15} />
                  {view.label}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-6">
          <AnimatePresence mode="wait" initial={false}>
            {activeView === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    About this product
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">
                    {product.description}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {overviewHighlights.map((highlight, index) => {
                    const Icon = highlight.icon

                    return (
                      <motion.div
                        key={highlight.title}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: index * 0.05 }}
                        whileHover={{ y: -3 }}
                        className="flex items-start gap-3 rounded-2xl border border-line bg-canvas/70 p-4"
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${highlight.tone}`}
                        >
                          <Icon size={18} />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {highlight.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                            {highlight.description}
                          </p>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {activeView === 'shipping' && (
              <motion.div
                key="shipping"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  {shippingHighlights.map((highlight, index) => {
                    const Icon = highlight.icon

                    return (
                      <motion.div
                        key={highlight.title}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: index * 0.05 }}
                        whileHover={{ y: -3 }}
                        className="flex items-start gap-3 rounded-2xl border border-line bg-canvas/70 p-4"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-orange-600 dark:text-orange-400 shadow-sm">
                          <Icon size={18} />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {highlight.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                            {highlight.description}
                          </p>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>

                <div className="rounded-2xl border border-orange-100 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/40 p-4 text-sm text-orange-900 dark:text-orange-200">
                  <p className="font-semibold">Estimated delivery</p>
                  <p className="mt-1 text-orange-700 dark:text-orange-400">
                    Most orders arrive within 2–4 business days. You will
                    receive a tracking link by email as soon as your parcel is
                    on its way.
                  </p>
                </div>
              </motion.div>
            )}

            {activeView === 'reviews' && (
              <motion.div
                key="reviews"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <ProductReviews product={product} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.section>

      {relatedPicks.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-orange-600 dark:text-orange-400">
                Curated from {product.category}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
                You May Also Like
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Hand-picked pieces that pair well with this find.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-orange-600 dark:text-orange-400 transition-colors hover:border-orange-200 dark:hover:border-orange-900/60 hover:bg-orange-50 dark:hover:bg-orange-950/40"
            >
              Browse all
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {relatedPicks.map((item) => (
              <Link
                key={item.id}
                to={`/products/${item.id}`}
                className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange-200 dark:hover:border-orange-900/60 hover:shadow-xl"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c1917]/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                </div>
                <div className="p-3.5">
                  <p className="truncate text-[11px] font-semibold text-slate-400">
                    {item.category}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-ink transition-colors group-hover:text-orange-600 dark:group-hover:text-orange-400">
                    {item.title}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-base font-extrabold tabular-nums text-ink">
                      ${item.price.toFixed(2)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold tabular-nums text-amber-600 dark:text-amber-400">
                      <Star
                        size={11}
                        className="fill-amber-400 text-amber-400"
                      />
                      {(item.averageRating || 0).toFixed(1)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.section>
      )}
    </div>
  )
}

const ProductDetailsPage = () => {
  const { id } = useParams<{ id: string }>()
  const productId = Number(id)

  const { data: product, isLoading, isError } = useGetProductByIdQuery(
    productId,
    {
      skip: !Number.isInteger(productId) || productId <= 0,
    },
  )

  if (isLoading) {
    return (
      <div className="flex justify-center rounded-2xl border border-line bg-surface py-24">
        <Spin size="large" />
      </div>
    )
  }

  if (isError || !product) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-surface py-16">
        <Empty description="Product not found">
          <Link to="/">
            <Button type="primary">Back to shop</Button>
          </Link>
        </Empty>
      </div>
    )
  }

  return <ProductDetailsContent key={product.id} product={product} />
}

export default ProductDetailsPage
