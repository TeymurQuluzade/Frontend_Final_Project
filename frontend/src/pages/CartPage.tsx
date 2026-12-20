import {
  App,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Result,
  Tag,
} from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BadgePercent,
  Banknote,
  Check,
  CreditCard,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Wallet,
  Wifi,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  useAddSavedAddressMutation,
  useAddSavedCardMutation,
  useCreateOrderMutation,
} from '../store/api/apiSlice'
import { BorderBeam } from '@/components/ui/border-beam'
import { DotPattern } from '@/components/ui/dot-pattern'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import {
  clearCart,
  removeFromCart,
  updateQuantity,
} from '../store/slices/cartSlice'
import { updateUser } from '../store/slices/authSlice'
import type { PaymentMethod, SavedAddress, SavedCard } from '../types'
import { getErrorMessage } from '../utils/getErrorMessage'
import PhoneInputField, {
  PHONE_VALIDATION_ERROR,
  isValidPhoneValue,
} from '../components/PhoneInputField'

interface CheckoutFormValues {
  fullName: string
  phone: string
  address: string
  city: string
  postalCode: string
  country: string
  paymentMethod: PaymentMethod
  cardNumber?: string
  cardholderName?: string
  expiry?: Dayjs | null
  cvv?: string
}

const CardPaymentIcon = () => (
  <svg
    viewBox="0 0 48 32"
    className="h-8 w-12"
    role="img"
    aria-label="Credit or debit card"
  >
    <rect
      x="1.5"
      y="4"
      width="45"
      height="24"
      rx="4"
      fill="#eef2ff"
      stroke="#fbbf24"
      strokeWidth="1.5"
    />
    <rect x="1.5" y="9" width="45" height="4.5" fill="#c2410c" opacity="0.9" />
    <rect x="7" y="18" width="7" height="4.5" rx="1" fill="#c7d2fe" />
    <circle cx="21" cy="20.5" r="5" fill="#ef4444" opacity="0.9" />
    <circle cx="29" cy="20.5" r="5" fill="#f59e0b" opacity="0.9" />
    <path
      d="M25 16.2a5 5 0 0 1 0 8.6 5 5 0 0 1 0-8.6Z"
      fill="#f97316"
      opacity="0.9"
    />
  </svg>
)

const WalletPaymentIcon = () => (
  <svg
    viewBox="0 0 48 32"
    className="h-8 w-12"
    role="img"
    aria-label="Digital wallet"
  >
    <rect
      x="3"
      y="7"
      width="42"
      height="21"
      rx="4"
      fill="#f0fdf4"
      stroke="#86efac"
      strokeWidth="1.5"
    />
    <path d="M3 12h42" stroke="#86efac" strokeWidth="1.5" />
    <circle cx="12" cy="20" r="3" fill="#22c55e" />
    <path
      d="M29.5 17a7 7 0 0 1 0 9"
      fill="none"
      stroke="#16a34a"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M34 14a11 11 0 0 1 0 15"
      fill="none"
      stroke="#16a34a"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity="0.65"
    />
  </svg>
)

const CashPaymentIcon = () => (
  <svg
    viewBox="0 0 48 32"
    className="h-8 w-12"
    role="img"
    aria-label="Cash on delivery"
  >
    <rect
      x="2.5"
      y="8"
      width="43"
      height="18"
      rx="3"
      fill="#fffbeb"
      stroke="#fcd34d"
      strokeWidth="1.5"
    />
    <circle cx="14" cy="17" r="5" fill="#fbbf24" opacity="0.85" />
    <circle cx="14" cy="17" r="2.5" fill="#fffbeb" />
    <path
      d="m24 17.5 3 3 7-7"
      fill="none"
      stroke="#16a34a"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const renderPaymentIcon = (value: PaymentMethod) => {
  if (value === 'card') {
    return <CardPaymentIcon />
  }

  if (value === 'wallet') {
    return <WalletPaymentIcon />
  }

  return <CashPaymentIcon />
}

const paymentOptions: {
  value: PaymentMethod
  title: string
  description: string
}[] = [
  {
    value: 'card',
    title: 'Credit / Debit Card',
    description: 'Visa, Mastercard, Amex',
  },
  {
    value: 'wallet',
    title: 'Digital Wallet',
    description: 'Apple Pay & Google Pay',
  },
  {
    value: 'cod',
    title: 'Cash on Delivery',
    description: 'Pay upon courier arrival',
  },
]

const formatCardNumber = (value: string) =>
  value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')

const CartPage = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { message } = App.useApp()
  const items = useAppSelector((state) => state.cart.items)
  const user = useAppSelector((state) => state.auth.user)
  const [form] = Form.useForm<CheckoutFormValues>()
  const [createOrder, { isLoading: isPlacingOrder }] = useCreateOrderMutation()
  const [addSavedAddress] = useAddSavedAddressMutation()
  const [addSavedCard] = useAddSavedCardMutation()
  const [promoInput, setPromoInput] = useState('')
  const [promoApplied, setPromoApplied] = useState(false)

  const savedAddresses = user?.savedAddresses ?? []
  const savedCards = user?.savedCards ?? []
  const defaultAddress =
    savedAddresses.find((address) => address.isDefault) ?? savedAddresses[0]
  const defaultCard =
    savedCards.find((card) => card.isDefault) ?? savedCards[0]

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    defaultAddress?.id ?? null,
  )
  const [saveAddress, setSaveAddress] = useState(false)
  const [selectedCardId, setSelectedCardId] = useState<string | null>(
    defaultCard?.id ?? null,
  )
  const [useNewCard, setUseNewCard] = useState(savedCards.length === 0)
  const [saveCard, setSaveCard] = useState(false)

  const paymentMethod = Form.useWatch('paymentMethod', form) ?? 'card'
  const cardNumber = Form.useWatch('cardNumber', form) ?? ''
  const cardholderName = Form.useWatch('cardholderName', form) ?? ''
  const expiry = Form.useWatch('expiry', form) as Dayjs | undefined

  const selectedCard =
    savedCards.find((card) => card.id === selectedCardId) ?? null
  const usingSavedCard =
    paymentMethod === 'card' && !useNewCard && Boolean(selectedCard)
  const previewCardNumber =
    usingSavedCard && selectedCard
      ? selectedCard.maskedNumber
      : cardNumber || '•••• •••• •••• ••••'
  const previewCardholder =
    usingSavedCard && selectedCard
      ? selectedCard.cardholderName
      : cardholderName || 'YOUR NAME'
  const previewExpiry =
    usingSavedCard && selectedCard
      ? selectedCard.expiry
      : expiry
        ? expiry.format('MM/YY')
        : 'MM/YY'

  useEffect(() => {
    if (!defaultAddress) {
      return
    }

    setSelectedAddressId(defaultAddress.id)
    form.setFieldsValue({
      fullName: defaultAddress.fullName,
      phone: defaultAddress.phone,
      address: defaultAddress.street,
      city: defaultAddress.city,
      postalCode: defaultAddress.postalCode,
      country: defaultAddress.country,
    })
  }, [defaultAddress?.id, form])

  const handleSelectAddress = (address: SavedAddress) => {
    setSelectedAddressId(address.id)
    setSaveAddress(false)
    form.setFieldsValue({
      fullName: address.fullName,
      phone: address.phone,
      address: address.street,
      city: address.city,
      postalCode: address.postalCode,
      country: address.country,
    })
  }

  const handleUseNewAddress = () => {
    setSelectedAddressId(null)
    form.setFieldsValue({
      fullName: user?.name ?? '',
      phone: '',
      address: '',
      city: '',
      postalCode: '',
      country: '',
    })
  }

  const handleSelectCard = (card: SavedCard) => {
    setSelectedCardId(card.id)
    setUseNewCard(false)
    setSaveCard(false)
  }

  const itemCount = items.reduce((total, item) => total + item.quantity, 0)
  const subtotal = items.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  )
  const shippingFee = subtotal >= 75 ? 0 : 9.99
  const discount = promoApplied ? subtotal * 0.15 : 0
  const grandTotal = Math.max(0, subtotal + shippingFee - discount)
  const freeShippingThreshold = 75
  const shippingRemaining = Math.max(0, freeShippingThreshold - subtotal)
  const shippingProgress = Math.min(
    100,
    (subtotal / freeShippingThreshold) * 100,
  )
  const hasFreeShipping = subtotal >= freeShippingThreshold

  const handleApplyPromo = () => {
    if (promoInput.trim().toUpperCase() === 'SAVE15') {
      setPromoApplied(true)
      message.success('Promo code applied — 15% off!')
      return
    }

    message.error('Invalid promo code')
  }

  const handleRemovePromo = () => {
    setPromoApplied(false)
    setPromoInput('')
    message.success('Promo code removed')
  }

  const handlePlaceOrder = async (values: CheckoutFormValues) => {
    if (!user) {
      message.info('Please log in to place an order')
      navigate('/login', { state: { from: '/cart' } })
      return
    }

    if (!isValidPhoneValue(values.phone)) {
      message.error(PHONE_VALIDATION_ERROR)
      return
    }

    try {
      if (!selectedAddressId && saveAddress) {
        try {
          const updatedAddresses = await addSavedAddress({
            label: 'Home',
            fullName: values.fullName,
            phone: values.phone,
            street: values.address,
            city: values.city,
            postalCode: values.postalCode,
            country: values.country,
            isDefault: savedAddresses.length === 0,
          }).unwrap()

          dispatch(updateUser({ savedAddresses: updatedAddresses }))
        } catch {
          message.warning('Order placed, but the address could not be saved')
        }
      }

      if (
        values.paymentMethod === 'card' &&
        useNewCard &&
        saveCard &&
        values.cardNumber &&
        values.expiry
      ) {
        try {
          const updatedCards = await addSavedCard({
            cardholderName: values.cardholderName ?? values.fullName,
            cardNumber: values.cardNumber,
            expiry: values.expiry.format('MM/YY'),
            nickname: '',
            isDefault: savedCards.length === 0,
          }).unwrap()

          dispatch(updateUser({ savedCards: updatedCards }))
        } catch {
          message.warning('Order placed, but the card could not be saved')
        }
      }

      await createOrder({
        items: items.map((item) => ({
          productId: item.product.id,
          title: item.product.title,
          price: item.product.price,
          quantity: item.quantity,
          image: item.product.image,
        })),
        totalAmount: Number(grandTotal.toFixed(2)),
        shippingAddress: values.address,
        shippingCity: values.city,
        shippingPhone: values.phone,
        paymentMethod: values.paymentMethod,
        promoCode: promoApplied ? 'SAVE15' : undefined,
      }).unwrap()

      dispatch(clearCart())
      message.success('Order placed successfully!')
      navigate('/orders')
    } catch (error) {
      message.error(
        getErrorMessage(error, 'Could not place your order. Please try again.'),
      )
    }
  }

  if (user?.role === 'shop') {
    return (
      <div className="mx-auto max-w-2xl">
        <Result
          status="warning"
          title="Shop accounts cannot place orders"
          subTitle="You are signed in as a shop owner. Use a customer account to purchase items."
          extra={
            <Link to="/shop">
              <Button type="primary">Go to Shop Dashboard</Button>
            </Link>
          }
        />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="relative overflow-hidden rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-surface py-16">
          <DotPattern
            width={20}
            height={20}
            cr={1}
            className="text-orange-400 opacity-[0.08]"
          />
          <div className="relative">
            <Empty description="Your cart is empty">
              <Link to="/">
                <Button type="primary">Continue shopping</Button>
              </Link>
            </Empty>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {itemCount} item{itemCount === 1 ? '' : 's'} in your cart. Complete
          delivery and payment below.
        </p>
      </div>

      <Form<CheckoutFormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{
          fullName: user?.name ?? '',
          paymentMethod: 'card',
        }}
        onFinish={handlePlaceOrder}
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="space-y-6">
            <section
              aria-live="polite"
              className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm transition-colors sm:p-5 ${
                hasFreeShipping
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40'
                  : 'border-line bg-surface'
              }`}
            >
              <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-orange-400/10 blur-2xl" />
              <div className="relative flex items-start gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                    hasFreeShipping
                      ? 'bg-emerald-500 text-white'
                      : 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                  }`}
                >
                  {hasFreeShipping ? <Check size={18} /> : <Truck size={18} />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p
                      className={`text-sm font-semibold ${
                        hasFreeShipping
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-ink'
                      }`}
                    >
                      {hasFreeShipping
                        ? "You've unlocked Free Express Shipping!"
                        : `Add $${shippingRemaining.toFixed(2)} more to unlock Free Express Shipping`}
                    </p>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        hasFreeShipping
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-orange-600 dark:text-orange-400'
                      }`}
                    >
                      ${subtotal.toFixed(2)} / ${freeShippingThreshold.toFixed(2)}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label="Free Express Shipping progress"
                    aria-valuemin={0}
                    aria-valuemax={freeShippingThreshold}
                    aria-valuenow={Math.min(subtotal, freeShippingThreshold)}
                    className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface"
                  >
                    <motion.div
                      initial={false}
                      animate={{ width: `${shippingProgress}%` }}
                      transition={{
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={`h-full rounded-full ${
                        hasFreeShipping
                          ? 'bg-gradient-to-r from-emerald-400 to-emerald-600'
                          : 'bg-gradient-to-r from-orange-600 to-amber-600'
                      }`}
                    />
                  </div>

                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {hasFreeShipping
                      ? 'Express delivery is on us on this order.'
                      : 'Orders over $75 ship free via express courier.'}
                  </p>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              <ul className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.li
                      key={item.product.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -28, scale: 0.98 }}
                      transition={{ duration: 0.28, ease: 'easeOut' }}
                      className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                    >
                    <Link
                      to={`/products/${item.product.id}`}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/products/${item.product.id}`}
                        className="line-clamp-2 font-semibold text-ink hover:text-orange-600 dark:hover:text-orange-400"
                      >
                        {item.product.title}
                      </Link>
                      <p className="mt-1 text-sm tabular-nums text-slate-500 dark:text-slate-400">
                        ${item.product.price.toFixed(2)} each
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <InputNumber
                        min={1}
                        max={Math.max(1, item.product.stock)}
                        value={item.quantity}
                        onChange={(value) => {
                          if (typeof value === 'number') {
                            dispatch(
                              updateQuantity({
                                productId: item.product.id,
                                quantity: value,
                              }),
                            )
                          }
                        }}
                        className="w-20 !h-11"
                        aria-label={`Quantity for ${item.product.title}`}
                      />

                      <span className="w-20 text-right font-semibold tabular-nums text-ink">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </span>

                      <Button
                        type="text"
                        danger
                        icon={<Trash2 size={16} />}
                        className="!h-11 !w-11"
                        aria-label={`Remove ${item.product.title}`}
                        onClick={() =>
                          dispatch(removeFromCart(item.product.id))
                        }
                      />
                    </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </section>

            <Card variant="outlined" className="shadow-sm">
              <h2 className="text-lg font-semibold text-ink">
                Delivery details
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Where should we deliver your order?
              </p>

              {savedAddresses.length > 0 && (
                <div className="mt-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      Saved addresses
                    </p>
                    <Button
                      type="link"
                      size="small"
                      icon={<Plus size={14} />}
                      onClick={handleUseNewAddress}
                    >
                      Use a new address
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {savedAddresses.map((address) => {
                      const isSelected = selectedAddressId === address.id

                      return (
                        <button
                          key={address.id}
                          type="button"
                          onClick={() => handleSelectAddress(address)}
                          aria-pressed={isSelected}
                          className={`rounded-2xl border-2 p-3 text-left transition-all ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 shadow-sm'
                              : 'border-line bg-surface hover:border-orange-300 dark:hover:border-orange-800 hover:bg-canvas'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                              <MapPin size={14} className="text-orange-500" />
                              {address.label}
                            </span>
                            {address.isDefault && (
                              <Tag color="green" className="m-0">
                                Default
                              </Tag>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                            {address.fullName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {address.street}, {address.city} {address.postalCode}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {address.country} · {address.phone}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Form.Item
                  name="fullName"
                  label="Full name"
                  rules={[
                    { required: true, message: 'Please enter your full name' },
                  ]}
                >
                  <Input placeholder="Jane Doe" autoComplete="name" />
                </Form.Item>

                <Form.Item
                  name="phone"
                  label="Phone number"
                  rules={[
                    { required: true, message: 'Please enter your phone number' },
                  ]}
                >
                  <PhoneInputField placeholder="+1 (555) 123-4567" />
                </Form.Item>

                <Form.Item
                  name="address"
                  label="Street address"
                  className="sm:col-span-2"
                  rules={[
                    {
                      required: true,
                      message: 'Please enter your street address',
                    },
                  ]}
                >
                  <Input
                    placeholder="123 Market Street, Apt 4B"
                    autoComplete="street-address"
                  />
                </Form.Item>

                <Form.Item
                  name="city"
                  label="City"
                  rules={[{ required: true, message: 'Please enter your city' }]}
                >
                  <Input placeholder="San Francisco" autoComplete="address-level2" />
                </Form.Item>

                <Form.Item
                  name="postalCode"
                  label="Postal code"
                  rules={[
                    { required: true, message: 'Please enter your postal code' },
                  ]}
                >
                  <Input placeholder="94103" autoComplete="postal-code" />
                </Form.Item>

                <Form.Item
                  name="country"
                  label="Country"
                  rules={[
                    { required: true, message: 'Please enter your country' },
                  ]}
                >
                  <Input placeholder="United States" autoComplete="country-name" />
                </Form.Item>
              </div>

              {selectedAddressId === null && (
                <div className="mt-2">
                  <Checkbox
                    checked={saveAddress}
                    onChange={(event) => setSaveAddress(event.target.checked)}
                  >
                    Save this address to my Profile
                  </Checkbox>
                </div>
              )}

              <h3 className="mt-4 text-lg font-semibold text-ink">
                Payment method
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Choose how you would like to pay.
              </p>

              <Form.Item name="paymentMethod" hidden>
                <Input />
              </Form.Item>

              <div className="mt-6 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-3">
                {paymentOptions.map((option) => {
                  const isSelected = paymentMethod === option.value

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        form.setFieldValue('paymentMethod', option.value)
                      }
                      aria-pressed={isSelected}
                      className={`h-44 w-full rounded-2xl border-2 p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all select-none ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 shadow-sm'
                          : 'border-line bg-surface hover:border-orange-300 dark:hover:border-orange-800 hover:bg-canvas'
                      }`}
                    >
                      <span
                        className={`mb-2.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          isSelected
                            ? 'border-orange-600 bg-orange-600'
                            : 'border-slate-300 dark:border-slate-700 bg-surface'
                        }`}
                      >
                        {isSelected && (
                          <Check
                            size={12}
                            strokeWidth={3}
                            className="text-white"
                          />
                        )}
                      </span>

                      <span className="w-14 h-9 flex items-center justify-center mx-auto mb-2">
                        {renderPaymentIcon(option.value)}
                      </span>

                      <span className="text-sm font-semibold text-ink">
                        {option.title}
                      </span>
                      <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {option.description}
                      </span>
                    </button>
                  )
                })}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {paymentMethod === 'card' && (
                  <motion.div
                    key="card"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="mt-6 space-y-6"
                  >
                  {savedCards.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          Saved cards
                        </p>
                        <Button
                          type="link"
                          size="small"
                          onClick={() => {
                            setUseNewCard(true)
                            setSaveCard(false)
                          }}
                        >
                          Use a new card
                        </Button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {savedCards.map((card) => {
                          const isSelected =
                            !useNewCard && selectedCardId === card.id

                          return (
                            <button
                              key={card.id}
                              type="button"
                              onClick={() => handleSelectCard(card)}
                              aria-pressed={isSelected}
                              className={`rounded-2xl border-2 p-3 text-left transition-all ${
                                isSelected
                                  ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 shadow-sm'
                                  : 'border-line bg-surface hover:border-orange-300 dark:hover:border-orange-800 hover:bg-canvas'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-ink">
                                  {card.brand}
                                </span>
                                {card.isDefault && (
                                  <Tag color="green" className="m-0">
                                    Default
                                  </Tag>
                                )}
                              </div>
                              <p className="mt-1.5 font-mono text-sm tracking-wider text-slate-700 dark:text-slate-200">
                                {card.maskedNumber}
                              </p>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {card.cardholderName} · {card.expiry}
                              </p>
                            </button>
                          )
                        })}
                      </div>

                      {useNewCard && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Enter your new card details below.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid gap-6 lg:grid-cols-2">
                    <motion.div
                      whileHover={{ y: -4, scale: 1.01 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                      className="card-shimmer group relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-600 via-orange-700 to-amber-800 p-5 text-white shadow-lg ring-1 ring-white/10"
                    >
                      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
                      <div className="pointer-events-none absolute -bottom-12 left-6 h-28 w-28 rounded-full bg-rose-400/20 blur-2xl" />
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,255,255,0.18),transparent_45%)]" />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-[180%] -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[360%]"
                      />

                      <div className="relative flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-200">
                          ShopEase Pay
                        </span>
                        <CreditCard size={24} />
                      </div>

                      <div className="relative mt-5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="relative h-8 w-11 overflow-hidden rounded-md bg-gradient-to-br from-amber-200 via-yellow-300 to-amber-500 shadow-inner ring-1 ring-amber-700/40">
                            <svg
                              viewBox="0 0 44 32"
                              aria-hidden="true"
                              className="h-full w-full"
                            >
                              <path
                                d="M14 0v32M30 0v32M0 11h44M0 21h44"
                                stroke="rgba(120,53,15,0.32)"
                                strokeWidth="1.2"
                              />
                              <rect
                                x="0.6"
                                y="0.6"
                                width="42.8"
                                height="30.8"
                                rx="4"
                                fill="none"
                                stroke="rgba(120,53,15,0.35)"
                                strokeWidth="1.2"
                              />
                            </svg>
                          </span>
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/25 text-white/75">
                            <Wifi size={12} className="rotate-90" />
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-orange-200">
                          Debit
                        </span>
                      </div>

                      <p className="relative mt-4 font-mono text-lg tracking-wider tabular-nums sm:text-xl">
                        {previewCardNumber}
                      </p>

                      <div className="relative mt-5 flex items-end justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="uppercase tracking-wide text-orange-300">
                            Cardholder
                          </p>
                          <p className="truncate font-medium uppercase">
                            {previewCardholder}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="uppercase tracking-wide text-orange-300">
                            Expires
                          </p>
                          <p className="font-medium tabular-nums">
                            {previewExpiry}
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <div className="space-y-5">
                      {usingSavedCard && selectedCard ? (
                        <>
                          <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-4">
                            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                              Paying with {selectedCard.brand} ending in{' '}
                              {selectedCard.last4}
                            </p>
                            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                              For your security, only your 3-digit CVV is
                              required.
                            </p>
                          </div>

                          <Form.Item
                            name="cvv"
                            label="CVV"
                            rules={[
                              { required: true, message: 'Please enter the CVV' },
                              {
                                pattern: /^\d{3}$/,
                                message: 'CVV must be 3 digits',
                              },
                            ]}
                          >
                            <Input
                              placeholder="123"
                              inputMode="numeric"
                              maxLength={3}
                              autoComplete="cc-csc"
                              prefix={<Lock size={14} />}
                            />
                          </Form.Item>
                        </>
                      ) : (
                        <>
                          <Form.Item
                            name="cardNumber"
                            label="Card number"
                            normalize={(value: string) =>
                              formatCardNumber(value ?? '')
                            }
                            rules={[
                              {
                                required: true,
                                message: 'Please enter your card number',
                              },
                              {
                                pattern: /^\d{4} \d{4} \d{4} \d{4}$/,
                                message: 'Enter a valid 16-digit card number',
                              },
                            ]}
                          >
                            <Input
                              placeholder="1234 5678 9012 3456"
                              inputMode="numeric"
                              maxLength={19}
                              autoComplete="cc-number"
                              prefix={<CreditCard size={16} />}
                            />
                          </Form.Item>

                          <Form.Item
                            name="cardholderName"
                            label="Cardholder name"
                            rules={[
                              {
                                required: true,
                                message: 'Please enter the cardholder name',
                              },
                            ]}
                          >
                            <Input
                              placeholder="JANE DOE"
                              autoComplete="cc-name"
                            />
                          </Form.Item>

                          <div className="grid grid-cols-2 gap-4">
                            <Form.Item
                              name="expiry"
                              label="Expiry (MM/YY)"
                              rules={[
                                {
                                  required: true,
                                  message: 'Please select the expiry date',
                                },
                              ]}
                            >
                              <DatePicker
                                className="w-full h-11"
                                style={{ width: '100%' }}
                                format="MM/YY"
                                picker="month"
                                placeholder="Select MM/YY"
                                getPopupContainer={() => document.body}
                                styles={{ popup: { root: { zIndex: 9999 } } }}
                                disabledDate={(current) =>
                                  current && current < dayjs().startOf('month')
                                }
                              />
                            </Form.Item>

                            <Form.Item
                              name="cvv"
                              label="CVV"
                              rules={[
                                {
                                  required: true,
                                  message: 'Please enter the CVV',
                                },
                                {
                                  pattern: /^\d{3}$/,
                                  message: 'CVV must be 3 digits',
                                },
                              ]}
                            >
                              <Input
                                placeholder="123"
                                inputMode="numeric"
                                maxLength={3}
                                autoComplete="cc-csc"
                                prefix={<Lock size={14} />}
                              />
                            </Form.Item>
                          </div>

                          <Checkbox
                            checked={saveCard}
                            onChange={(event) =>
                              setSaveCard(event.target.checked)
                            }
                          >
                            Save this card to my Profile
                          </Checkbox>
                        </>
                      )}
                    </div>
                  </div>
                  </motion.div>
                )}

                {paymentMethod === 'wallet' && (
                  <motion.div
                    key="wallet"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="mt-6 flex items-start gap-3 rounded-2xl border border-orange-100 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/40 p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-orange-600 dark:text-orange-400 shadow-sm">
                      <Wallet size={20} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Express digital wallet checkout
                      </p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        You will confirm this payment with Apple Pay or Google
                        Pay on the next step. No card details are stored.
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Tag color="default" className="m-0">
                          Apple Pay
                        </Tag>
                        <Tag color="default" className="m-0">
                          Google Pay
                        </Tag>
                      </div>
                    </div>
                  </motion.div>
                )}

                {paymentMethod === 'cod' && (
                  <motion.div
                    key="cod"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-100 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-amber-600 dark:text-amber-400 shadow-sm">
                      <Banknote size={20} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Cash on Delivery
                      </p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        Pay the courier in cash when your order arrives. Please
                        have the exact amount ready.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          </div>

          <aside className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-[0_30px_70px_-45px_rgba(194,65,12,0.45)] lg:sticky lg:top-24">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 h-40 w-40 overflow-hidden [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_72%)]"
            >
              <DotPattern
                width={16}
                height={16}
                cr={1}
                className="text-orange-500 opacity-[0.14]"
              />
            </div>
            <BorderBeam
              size={240}
              duration={9}
              colorFrom="#c2410c"
              colorTo="#b45309"
              borderWidth={1.5}
            />
            <h2 className="text-lg font-semibold text-ink">
              Order summary
            </h2>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <dt>Subtotal</dt>
                <dd className="font-medium tabular-nums text-ink">
                  ${subtotal.toFixed(2)}
                </dd>
              </div>

              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <dt className="flex items-center gap-1.5">
                  <Truck size={14} />
                  Shipping
                </dt>
                <dd
                  className={
                    shippingFee === 0
                      ? 'font-medium tabular-nums text-emerald-600 dark:text-emerald-400'
                      : 'font-medium tabular-nums text-ink'
                  }
                >
                  {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                </dd>
              </div>

              <AnimatePresence initial={false}>
                {promoApplied && (
                  <motion.div
                    key="discount"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex items-center justify-between text-emerald-600 dark:text-emerald-400"
                  >
                    <dt>Discount (SAVE15)</dt>
                    <dd className="font-medium tabular-nums">
                      -${discount.toFixed(2)}
                    </dd>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <dt>Items</dt>
                <dd className="font-medium tabular-nums text-ink">
                  {itemCount}
                </dd>
              </div>

              <div className="flex items-center justify-between border-t border-line pt-3 text-base">
                <dt className="font-semibold text-ink">Grand total</dt>
                <dd className="font-bold tabular-nums text-ink">
                  <motion.span
                    key={grandTotal.toFixed(2)}
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    className="inline-block"
                  >
                    ${grandTotal.toFixed(2)}
                  </motion.span>
                </dd>
              </div>
            </dl>

            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className={`relative mt-6 overflow-hidden rounded-2xl border p-4 transition-colors ${
                promoApplied
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40'
                  : 'border-orange-100 dark:border-orange-900/60 bg-gradient-to-br from-canvas via-white to-orange-50/70 dark:via-surface dark:to-orange-950/30'
              }`}
            >
              <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-orange-400/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-rose-400/10 blur-2xl" />

              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                      promoApplied
                        ? 'bg-emerald-500 text-white'
                        : 'bg-surface text-orange-600 dark:text-orange-400 ring-1 ring-orange-100'
                    }`}
                  >
                    {promoApplied ? (
                      <Check size={18} />
                    ) : (
                      <BadgePercent size={18} />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {promoApplied ? 'Promo applied' : 'Have a promo code?'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {promoApplied
                        ? `SAVE15 · you save $${discount.toFixed(2)}`
                        : 'Try SAVE15 for 15% off your order'}
                    </p>
                  </div>
                </div>

                <AnimatePresence>
                  {promoApplied && (
                    <motion.span
                      key="promo-badge"
                      initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
                      animate={{ scale: 1, opacity: 1, rotate: 0 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 22,
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-md shadow-emerald-500/30"
                    >
                      <Sparkles size={12} />
                      -15%
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {promoApplied ? (
                  <motion.div
                    key="applied"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="relative mt-3 flex items-center justify-between rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-white/70 px-3 py-2 dark:bg-slate-900/70"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <Check size={14} />
                      SAVE15 active — 15% off
                    </span>
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<X size={13} />}
                      onClick={handleRemovePromo}
                    >
                      Remove
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="input"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="relative mt-3"
                  >
                    <label
                      htmlFor="promo-code"
                      className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      Promo code
                    </label>
                    <div className="mt-2 flex gap-2">
                      <Input
                        id="promo-code"
                        value={promoInput}
                        placeholder="SAVE15"
                        onChange={(event) => setPromoInput(event.target.value)}
                        onPressEnter={(event) => {
                          event.preventDefault()
                          handleApplyPromo()
                        }}
                        className="!h-11 !rounded-xl"
                      />
                      <motion.div whileTap={{ scale: 0.96 }}>
                        <Button
                          type="primary"
                          onClick={handleApplyPromo}
                          className="!h-11 !rounded-xl !px-4 !font-semibold"
                        >
                          Apply
                        </Button>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            <motion.div whileTap={{ scale: 0.98 }} className="mt-6">
              <Button
                type="primary"
                size="large"
                block
                htmlType="submit"
                icon={<ShoppingBag size={18} />}
                loading={isPlacingOrder}
                className="!h-12 !rounded-xl !font-bold !shadow-lg !shadow-orange-500/25"
              >
                Confirm &amp; Pay
              </Button>
            </motion.div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck size={14} className="text-emerald-500" />
              Secure checkout — your details are protected
            </p>

            <Link
              to="/"
              className="mt-3 block text-center text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-400"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      </Form>
    </div>
  )
}

export default CartPage
