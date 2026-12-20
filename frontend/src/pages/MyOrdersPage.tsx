import {
  Alert,
  App,
  Button,
  Empty,
  Modal,
  Popconfirm,
  Spin,
  Tag,
  Timeline,
} from 'antd'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  ChevronRight,
  Copy,
  MapPin,
  ReceiptText,
  ShieldCheck,
  Store,
  Truck,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useCancelOrderMutation,
  useGetMyOrdersQuery,
} from '../store/api/apiSlice'
import type { Order, OrderStatus } from '../types'
import { getErrorMessage } from '../utils/getErrorMessage'

const statusColors: Record<OrderStatus, string> = {
  pending: 'gold',
  processing: 'blue',
  shipped: 'cyan',
  delivered: 'green',
  cancelled: 'red',
}

const paymentStatusColors: Record<string, string> = {
  paid: 'green',
  pending_cod: 'gold',
  refunded: 'purple',
}

const paymentStatusLabels: Record<string, string> = {
  paid: 'Payment complete',
  pending_cod: 'Pay on delivery',
  refunded: 'Refunded',
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

const shipmentStages: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
]

const getStageIndex = (status: OrderStatus) => {
  switch (status) {
    case 'processing':
      return 1
    case 'shipped':
      return 2
    case 'delivered':
      return 3
    default:
      return 0
  }
}

const getPaymentLabel = (order: Order) => {
  if (order.paymentStatus === 'refunded') {
    return 'Refunded'
  }

  if (order.paymentMethod === 'cod') {
    return 'Cash on Delivery'
  }

  if (order.paymentMethod === 'wallet') {
    return 'Paid via Wallet'
  }

  return 'Paid via Card'
}

const getHistoryEntries = (order: Order) => {
  if (order.statusHistory && order.statusHistory.length > 0) {
    return order.statusHistory
  }

  return [
    {
      status: order.status,
      timestamp: order.createdAt,
      note: 'Order status updated',
    },
  ]
}

const TrackingPill = ({ trackingNumber }: { trackingNumber: string }) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackingNumber)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = trackingNumber
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }

    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-surface pl-3 shadow-sm">
      <span className="max-w-[9.5rem] truncate font-mono text-[11px] font-semibold tracking-wide text-slate-600 dark:text-slate-300">
        {trackingNumber}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold text-orange-600 dark:text-orange-400 transition-colors hover:bg-orange-50 dark:hover:bg-orange-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 sm:min-h-9"
      >
        <motion.span
          key={copied ? 'copied' : 'copy'}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
          className="inline-flex"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </motion.span>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </span>
  )
}

const ShipmentProgress = ({ status }: { status: OrderStatus }) => {
  const current = getStageIndex(status)
  const progressWidth = (current / (shipmentStages.length - 1)) * 75

  return (
    <div className="relative py-1">
      <div className="absolute left-[12.5%] right-[12.5%] top-3.5 h-0.5 rounded-full bg-line" />
      <motion.div
        initial={false}
        animate={{ width: `${progressWidth}%` }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="absolute left-[12.5%] top-3.5 h-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500"
      />

      <div className="relative grid grid-cols-4">
        {shipmentStages.map((stage, index) => {
          const isDone = index < current
          const isCurrent = index === current

          return (
            <div
              key={stage.key}
              className="flex flex-col items-center gap-1.5 text-center"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-colors ${
                  isDone || isCurrent
                    ? 'border-orange-600 bg-orange-600 text-white'
                    : 'border-line bg-surface text-slate-400'
                } ${isCurrent ? 'ring-4 ring-orange-100' : ''}`}
              >
                {isDone ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={`text-[10px] font-semibold sm:text-[11px] ${
                  isCurrent
                    ? 'text-orange-700 dark:text-orange-400'
                    : isDone
                      ? 'text-slate-700 dark:text-slate-200'
                      : 'text-slate-400'
                }`}
              >
                {stage.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const OrderReceiptModal = ({
  order,
  open,
  onClose,
}: {
  order: Order | null
  open: boolean
  onClose: () => void
}) => {
  if (!order) {
    return null
  }

  const itemsSubtotal = order.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  )
  const adjustment = order.totalAmount - itemsSubtotal
  const paymentStatus = order.paymentStatus ?? 'paid'
  const invoiceYear = new Date(order.createdAt).getFullYear()
  const invoiceNumber = `SE-${invoiceYear}-${String(order.id).padStart(5, '0')}`

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={720}
      centered
      destroyOnHidden
      title={null}
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-gradient-to-br from-canvas via-white to-orange-50/60 dark:via-surface dark:to-orange-950/30 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-600 text-white shadow-lg shadow-orange-600/25">
              <Store size={20} />
            </span>
            <div>
              <p className="text-base font-extrabold tracking-tight text-ink">
                ShopEase
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-600 dark:text-orange-400">
                Commercial receipt
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-sm font-bold tabular-nums text-ink">
              {invoiceNumber}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Issued {formatDate(order.createdAt)}
            </p>
            <Tag
              color={paymentStatusColors[paymentStatus] ?? 'default'}
              className="m-0 mt-1.5"
            >
              {paymentStatusLabels[paymentStatus] ?? paymentStatus}
            </Tag>
          </div>
        </div>

        <div className="grid gap-4 border-b border-line px-5 py-5 sm:grid-cols-2 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Order details
            </p>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Order ID</dt>
                <dd className="font-mono font-semibold tabular-nums text-ink">
                  #{order.id}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Tracking</dt>
                <dd className="max-w-[11rem] truncate font-mono text-xs font-semibold text-ink">
                  {order.trackingNumber || 'Not assigned yet'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Placed</dt>
                <dd className="text-ink">
                  {formatDateTime(order.createdAt)}
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Ship to
            </p>
            <div className="mt-2 flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
              <MapPin size={15} className="mt-0.5 shrink-0 text-orange-500" />
              <div className="min-w-0">
                <p className="font-semibold text-ink">
                  {order.shippingAddress || 'No street address provided'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {order.shippingCity || 'No city provided'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {order.shippingPhone || 'No phone provided'}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Payment method:{' '}
              <span className="font-semibold text-ink">
                {getPaymentLabel(order)}
              </span>
            </p>
          </div>
        </div>

        <div className="px-5 py-5 sm:px-6">
          <ul className="divide-y divide-line sm:hidden">
            {order.items.map((item, index) => (
              <li
                key={`${order.id}-receipt-mobile-${item.productId}-${index}`}
                className="flex items-start justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    Qty {item.quantity} × ${item.price.toFixed(2)}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                  ${(item.price * item.quantity).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>

          <table className="hidden w-full border-collapse text-sm sm:table">
            <thead>
              <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <th className="pb-2 pr-3 font-semibold">Item</th>
                <th className="pb-2 pr-3 text-center font-semibold">Qty</th>
                <th className="pb-2 pr-3 text-right font-semibold">
                  Unit price
                </th>
                <th className="pb-2 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {order.items.map((item, index) => (
                <tr key={`${order.id}-receipt-${item.productId}-${index}`}>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold text-ink">
                      {item.title}
                    </p>
                  </td>
                  <td className="py-2.5 pr-3 text-center tabular-nums text-slate-600 dark:text-slate-300">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    ${item.price.toFixed(2)}
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums text-ink">
                    ${(item.price * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="mt-4 ml-auto w-full max-w-xs space-y-2 text-sm">
            <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
              <dt>Items subtotal</dt>
              <dd className="font-medium tabular-nums text-ink">
                ${itemsSubtotal.toFixed(2)}
              </dd>
            </div>
            {Math.abs(adjustment) > 0.005 && (
              <div className="flex items-center justify-between gap-4 text-slate-600 dark:text-slate-300">
                <dt>Shipping &amp; discounts</dt>
                <dd
                  className={`font-medium tabular-nums ${
                    adjustment < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-ink'
                  }`}
                >
                  {adjustment < 0 ? '-' : ''}$
                  {Math.abs(adjustment).toFixed(2)}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-4 border-t border-line pt-2">
              <dt className="font-bold text-ink">Grand total</dt>
              <dd className="text-lg font-extrabold tabular-nums text-ink">
                ${order.totalAmount.toFixed(2)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col gap-3 border-t border-line bg-canvas/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck size={14} className="text-emerald-500" />
            Thank you for shopping with ShopEase. Questions? support@shopease.com
          </p>
          <Button
            onClick={onClose}
            className="min-h-11 !rounded-xl !font-semibold"
          >
            Close receipt
          </Button>
        </div>
      </div>
    </Modal>
  )
}

type OrderFilter = 'all' | OrderStatus

const filterOptions: { key: OrderFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
]

const OrderTrackingHistory = ({ order }: { order: Order }) => {
  const [isOpen, setIsOpen] = useState(false)
  const historyEntries = getHistoryEntries(order)

  return (
    <div className="border-t border-line">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-canvas sm:px-5"
      >
        <span className="inline-flex items-center gap-2">
          <Truck size={15} className="text-orange-500" />
          Tracking History ({historyEntries.length})
        </span>
        <motion.span
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-slate-400"
        >
          <ChevronRight size={16} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="history"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 sm:px-5">
              <Timeline
                className="mt-1"
                items={historyEntries.map((entry, index) => ({
                  key: `${entry.status}-${index}`,
                  color:
                    entry.status === 'cancelled'
                      ? 'red'
                      : entry.status === 'delivered'
                        ? 'green'
                        : 'blue',
                  children: (
                    <div>
                      <p className="text-sm font-semibold capitalize text-slate-800 dark:text-slate-100">
                        {entry.status}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateTime(entry.timestamp)}
                      </p>
                      {entry.note && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  ),
                }))}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const MyOrdersPage = () => {
  const { message } = App.useApp()
  const { data: orders = [], isLoading, isError } = useGetMyOrdersQuery()
  const [cancelOrder] = useCancelOrderMutation()
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null)
  const [statusFilter, setStatusFilter] = useState<OrderFilter>('all')
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null)

  const sortedOrders = useMemo(
    () => [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [orders],
  )

  const counts = useMemo(() => {
    const result: Record<OrderFilter, number> = {
      all: orders.length,
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    }

    orders.forEach((order) => {
      result[order.status] += 1
    })

    return result
  }, [orders])

  const filteredOrders =
    statusFilter === 'all'
      ? sortedOrders
      : sortedOrders.filter((order) => order.status === statusFilter)

  const handleCancelOrder = async (id: number) => {
    setCancellingOrderId(id)

    try {
      await cancelOrder(id).unwrap()
      message.success('Order cancelled')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not cancel the order'))
    } finally {
      setCancellingOrderId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center rounded-2xl border border-line bg-surface py-24">
        <Spin size="large" />
      </div>
    )
  }

  if (isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="Could not load your orders"
        description="Please try again in a moment."
      />
    )
  }

  return (
    <div className="space-y-6 px-3 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          My orders
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track your purchases, delivery progress, and payment details.
        </p>
      </div>

      {sortedOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-surface py-16">
          <Empty description="You haven't placed any orders yet">
            <Link to="/">
              <Button type="primary">Start shopping</Button>
            </Link>
          </Empty>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-surface p-2 shadow-sm">
            {filterOptions.map((option) => {
              const isActive = statusFilter === option.key

              return (
                <motion.button
                  key={option.key}
                  type="button"
                  onClick={() => setStatusFilter(option.key)}
                  whileTap={{ scale: 0.96 }}
                  aria-pressed={isActive}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-ink'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="ordersStatusPill"
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-rose-600 shadow-lg shadow-orange-500/25"
                      transition={{
                        type: 'spring',
                        stiffness: 400,
                        damping: 30,
                      }}
                    />
                  )}
                  <span className="relative z-10">{option.label}</span>
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-surface text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {counts[option.key]}
                  </span>
                </motion.button>
              )
            })}
          </div>

          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Showing {filteredOrders.length} of {sortedOrders.length} order
            {sortedOrders.length === 1 ? '' : 's'}
          </p>

          <div className="space-y-5">
            <AnimatePresence mode="popLayout" initial={false}>
            {filteredOrders.length === 0 && (
              <motion.div
                key="filter-empty"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-surface py-12 text-center"
              >
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  No {statusFilter} orders right now.
                </p>
                <Button className="mt-3" onClick={() => setStatusFilter('all')}>
                  View all orders
                </Button>
              </motion.div>
            )}

            {filteredOrders.map((order, index) => {
            const orderItemCount = order.items.reduce(
              (total, item) => total + item.quantity,
              0,
            )
            const paymentStatus = order.paymentStatus ?? 'paid'
            const isCancelled = order.status === 'cancelled'

            return (
              <motion.article
                key={order.id}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(index * 0.07, 0.4),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-shadow hover:shadow-lg"
              >
                <header className="flex flex-col gap-3 border-b border-line bg-canvas/70 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">
                        Order #{order.id}
                      </p>
                      <Tag
                        color={statusColors[order.status] ?? 'default'}
                        className="m-0 capitalize"
                      >
                        {order.status}
                      </Tag>
                    </div>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Placed on {formatDate(order.createdAt)}
                    </p>

                    {order.trackingNumber && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>Tracking number</span>
                        <TrackingPill trackingNumber={order.trackingNumber} />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <span className="text-lg font-bold tabular-nums text-ink">
                      ${order.totalAmount.toFixed(2)}
                    </span>

                    <div className="flex flex-col gap-2 sm:items-end">
                      <Button
                        icon={<ReceiptText size={15} />}
                        onClick={() => setReceiptOrder(order)}
                        className="min-h-11 w-full !rounded-xl !font-semibold sm:w-auto"
                      >
                        View Receipt
                      </Button>

                      {order.status === 'pending' && (
                        <Popconfirm
                          title="Are you sure you want to cancel this order?"
                          okText="Yes, cancel"
                          cancelText="Keep order"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleCancelOrder(order.id)}
                        >
                          <Button
                            danger
                            size="small"
                            loading={cancellingOrderId === order.id}
                            className="w-full sm:w-auto"
                          >
                            Cancel Order
                          </Button>
                        </Popconfirm>
                      )}
                    </div>
                  </div>
                </header>

                <div className="border-b border-line px-4 py-5 sm:px-5">
                  {isCancelled ? (
                    <Alert
                      type="error"
                      showIcon
                      icon={<XCircle size={18} />}
                      message="Order cancelled"
                      description="This order was cancelled. Any eligible payment has been refunded."
                    />
                  ) : (
                    <ShipmentProgress status={order.status} />
                  )}
                </div>

                <div className="grid gap-4 border-b border-line px-4 py-4 sm:grid-cols-2 sm:px-5">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      <MapPin size={14} />
                      Shipping destination
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-100">
                      {order.shippingAddress || 'No street address provided'}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {order.shippingCity || 'No city provided'}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {order.shippingPhone || 'No phone provided'}
                    </p>
                  </div>

                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      <Truck size={14} />
                      Payment
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Tag color="geekblue" className="m-0">
                        {getPaymentLabel(order)}
                      </Tag>
                      <Tag
                        color={paymentStatusColors[paymentStatus] ?? 'default'}
                        className="m-0"
                      >
                        {paymentStatusLabels[paymentStatus] ?? paymentStatus}
                      </Tag>
                    </div>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {orderItemCount} item
                      {orderItemCount === 1 ? '' : 's'} in this order
                    </p>
                  </div>
                </div>

                <ul className="divide-y divide-line">
                  {order.items.map((item, index) => (
                    <li
                      key={`${order.id}-${item.productId}-${index}`}
                      className="flex items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5 sm:py-4"
                    >
                      <Link
                        to={`/products/${item.productId}`}
                        className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface sm:h-14 sm:w-14"
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/products/${item.productId}`}
                          className="line-clamp-1 text-sm font-medium text-ink hover:text-orange-600 dark:hover:text-orange-400"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Qty {item.quantity} × ${item.price.toFixed(2)}
                        </p>
                      </div>

                      <span className="text-sm font-semibold tabular-nums text-ink">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>

                <OrderTrackingHistory order={order} />
              </motion.article>
            )
          })}
          </AnimatePresence>
          </div>
        </>
      )}

      <OrderReceiptModal
        order={receiptOrder}
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  )
}

export default MyOrdersPage
