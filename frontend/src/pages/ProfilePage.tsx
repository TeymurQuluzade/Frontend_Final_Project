import {
  App,
  Avatar,
  Button,
  Card,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Spin,
  Switch,
  Tabs,
  Tag,
} from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { motion, useMotionValue, useSpring } from 'framer-motion'
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Heart,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  User as UserIcon,
} from 'lucide-react'
import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  apiSlice,
  useAddSavedAddressMutation,
  useAddSavedCardMutation,
  useChangePasswordMutation,
  useDeleteAccountMutation,
  useDeleteSavedAddressMutation,
  useDeleteSavedCardMutation,
  useGetProductsQuery,
  useToggleWishlistMutation,
  useUpdateProfileMutation,
  useUpdateSavedAddressMutation,
  useUpdateSavedCardMutation,
} from '../store/api/apiSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { addToCart } from '../store/slices/cartSlice'
import { logout, updateUser } from '../store/slices/authSlice'
import type { Product, SavedAddress, SavedCard, UserRole } from '../types'
import { getErrorMessage } from '../utils/getErrorMessage'
import PhoneInputField, {
  PHONE_VALIDATION_ERROR,
  isValidPhoneValue,
} from '../components/PhoneInputField'

interface ProfileFormValues {
  name: string
  email: string
  phone?: string
  avatar?: string
  bio?: string
}

interface AddressFormValues {
  label: string
  fullName: string
  phone: string
  street: string
  city: string
  postalCode: string
  country: string
  isDefault?: boolean
}

interface CardFormValues {
  cardholderName: string
  cardNumber?: string
  expiry: Dayjs
  nickname?: string
  isDefault?: boolean
}

interface PasswordFormValues {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

interface DeleteAccountFormValues {
  password: string
}

const roleLabels: Record<UserRole, string> = {
  user: 'Customer',
  shop: 'Shop Owner',
  admin: 'Administrator',
}

const roleColors: Record<UserRole, string> = {
  user: 'blue',
  shop: 'gold',
  admin: 'purple',
}

const formatDate = (value?: string) => {
  if (!value) {
    return '—'
  }

  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

const brandGradient = (brand: string) => {
  switch (brand) {
    case 'Visa':
      return 'from-orange-600 via-blue-700 to-[#1c1917]'
    case 'Mastercard':
      return 'from-orange-500 via-red-500 to-rose-700'
    case 'Amex':
      return 'from-sky-500 via-cyan-600 to-blue-800'
    default:
      return 'from-slate-600 via-slate-700 to-[#1c1917]'
  }
}

const TabPanel = ({ children }: { children: ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
)

const SavedCardVisual = ({ card }: { card: SavedCard }) => {
  const tiltX = useMotionValue(0)
  const tiltY = useMotionValue(0)
  const rotateX = useSpring(tiltX, { stiffness: 160, damping: 18 })
  const rotateY = useSpring(tiltY, { stiffness: 160, damping: 18 })

  const handleMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height

    tiltY.set((px - 0.5) * 16)
    tiltX.set((0.5 - py) * 16)
  }

  const handleLeave = () => {
    tiltX.set(0)
    tiltY.set(0)
  }

  return (
    <motion.div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      whileHover={{ scale: 1.02 }}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className={`card-shimmer group relative overflow-hidden rounded-2xl bg-gradient-to-br ${brandGradient(
        card.brand,
      )} p-5 text-white shadow-lg`}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,255,255,0.2),transparent_50%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

      <div className="relative flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
          {card.nickname || 'ShopEase Card'}
        </span>
        <CreditCard size={24} />
      </div>
      <p className="relative mt-6 font-mono text-lg tracking-wider">
        {card.maskedNumber}
      </p>
      <div className="relative mt-5 flex items-end justify-between gap-3 text-xs">
        <div className="min-w-0">
          <p className="uppercase tracking-wide text-white/60">Cardholder</p>
          <p className="truncate font-medium uppercase">
            {card.cardholderName}
          </p>
        </div>
        <div className="text-right">
          <p className="uppercase tracking-wide text-white/60">Expires</p>
          <p className="font-medium">{card.expiry}</p>
        </div>
        <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
          {card.brand}
        </span>
      </div>
    </motion.div>
  )
}

const detectBrand = (digits: string) => {
  if (/^4/.test(digits)) {
    return 'Visa'
  }

  if (/^3[47]/.test(digits)) {
    return 'Amex'
  }

  const prefix2 = Number(digits.slice(0, 2))
  if ((prefix2 >= 51 && prefix2 <= 55) || (prefix2 >= 22 && prefix2 <= 27)) {
    return 'Mastercard'
  }

  return 'Card'
}

const parseExpiry = (value: string) => {
  const [month, year] = value.split('/')

  if (!month || !year) {
    return undefined
  }

  const fullYear = year.length === 2 ? 2000 + Number(year) : Number(year)

  return dayjs()
    .year(fullYear)
    .month(Number(month) - 1)
    .date(1)
}

const ProfilePage = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { message } = App.useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const user = useAppSelector((state) => state.auth.user)
  const [toggleWishlist] = useToggleWishlistMutation()
  const { data: wishlistCatalog = [], isLoading: isWishlistLoading } =
    useGetProductsQuery(undefined, { skip: user?.role === 'shop' })

  const [profileForm] = Form.useForm<ProfileFormValues>()
  const [passwordForm] = Form.useForm<PasswordFormValues>()
  const [deleteForm] = Form.useForm<DeleteAccountFormValues>()
  const [addressForm] = Form.useForm<AddressFormValues>()
  const [cardForm] = Form.useForm<CardFormValues>()

  const [updateProfile, { isLoading: isSavingProfile }] =
    useUpdateProfileMutation()
  const [changePassword, { isLoading: isChangingPassword }] =
    useChangePasswordMutation()
  const [deleteAccount, { isLoading: isDeletingAccount }] =
    useDeleteAccountMutation()
  const [addSavedAddress, { isLoading: isAddingAddress }] =
    useAddSavedAddressMutation()
  const [updateSavedAddress, { isLoading: isUpdatingAddress }] =
    useUpdateSavedAddressMutation()
  const [deleteSavedAddress] = useDeleteSavedAddressMutation()
  const [addSavedCard, { isLoading: isAddingCard }] = useAddSavedCardMutation()
  const [updateSavedCard, { isLoading: isUpdatingCard }] =
    useUpdateSavedCardMutation()
  const [deleteSavedCard] = useDeleteSavedCardMutation()

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<SavedAddress | null>(
    null,
  )
  const [isCardModalOpen, setIsCardModalOpen] = useState(false)
  const [editingCard, setEditingCard] = useState<SavedCard | null>(null)

  const cardNumber = Form.useWatch('cardNumber', cardForm) ?? ''
  const cardholderName = Form.useWatch('cardholderName', cardForm) ?? ''
  const cardExpiry = Form.useWatch('expiry', cardForm) as Dayjs | undefined

  const addresses = user?.savedAddresses ?? []
  const cards = user?.savedCards ?? []
  const isShop = user?.role === 'shop'
  const isAdmin = user?.role === 'admin'
  const wishlistIds = user?.wishlist ?? []
  const wishlistProducts = wishlistCatalog.filter((product) =>
    wishlistIds.includes(product.id),
  )

  useEffect(() => {
    if (!isAddressModalOpen) {
      return
    }

    if (editingAddress) {
      addressForm.setFieldsValue({
        label: editingAddress.label,
        fullName: editingAddress.fullName,
        phone: editingAddress.phone,
        street: editingAddress.street,
        city: editingAddress.city,
        postalCode: editingAddress.postalCode,
        country: editingAddress.country,
        isDefault: editingAddress.isDefault,
      })
    } else {
      addressForm.resetFields()
      addressForm.setFieldsValue({ isDefault: addresses.length === 0 })
    }
  }, [isAddressModalOpen, editingAddress, addressForm, addresses.length])

  useEffect(() => {
    if (!isCardModalOpen) {
      return
    }

    if (editingCard) {
      cardForm.setFieldsValue({
        cardholderName: editingCard.cardholderName,
        expiry: parseExpiry(editingCard.expiry),
        nickname: editingCard.nickname ?? '',
        isDefault: editingCard.isDefault,
      })
    } else {
      cardForm.resetFields()
      cardForm.setFieldsValue({ isDefault: cards.length === 0 })
    }
  }, [isCardModalOpen, editingCard, cardForm, cards.length])

  if (!user) {
    return null
  }

  const permissions =
    user.role === 'admin'
      ? [
          'Full store administration access',
          'Manage products, orders, users, and categories',
          'Reply to customer support conversations',
          'No saved payment cards (admin policy)',
        ]
      : user.role === 'shop'
        ? [
            'Publish and manage your own products',
            'Fulfil orders containing your products',
            'Reply publicly to customer reviews',
            'Business addresses available — saved cards are disabled',
            'Shop accounts cannot place customer orders',
          ]
        : [
            'Browse the catalog and place orders',
            'Save multiple delivery addresses',
            'Save payment cards with masked numbers only',
            'Write and manage your product reviews',
          ]

  const handleMoveToCart = (product: Product) => {
    if (product.stock <= 0) {
      return
    }

    dispatch(addToCart({ product, quantity: 1 }))
    message.success('Moved to cart')
  }

  const handleWishlistRemove = async (productId: number) => {
    try {
      await toggleWishlist(productId).unwrap()
      message.success('Removed from wishlist')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not remove the item'))
    }
  }

  const handleProfileSubmit = async (values: ProfileFormValues) => {
    if (values.phone && !isValidPhoneValue(values.phone)) {
      message.error(PHONE_VALIDATION_ERROR)
      return
    }

    try {
      const updated = await updateProfile({
        name: values.name,
        email: values.email,
        phone: values.phone ?? '',
        avatar: values.avatar ?? '',
        bio: values.bio ?? '',
      }).unwrap()

      dispatch(updateUser(updated))
      message.success('Profile updated successfully')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update your profile'))
    }
  }

  const handlePasswordSubmit = async (values: PasswordFormValues) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap()

      passwordForm.resetFields()
      message.success('Password updated successfully')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not change your password'))
    }
  }

  const handleDeleteAccount = async (values: DeleteAccountFormValues) => {
    try {
      await deleteAccount({ password: values.password }).unwrap()
      message.success('Account deleted')
      dispatch(logout())
      dispatch(apiSlice.util.resetApiState())
      navigate('/')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not delete your account'))
    }
  }

  const openAddAddress = () => {
    setEditingAddress(null)
    setIsAddressModalOpen(true)
  }

  const openEditAddress = (address: SavedAddress) => {
    setEditingAddress(address)
    setIsAddressModalOpen(true)
  }

  const closeAddressModal = () => {
    setIsAddressModalOpen(false)
    setEditingAddress(null)
    addressForm.resetFields()
  }

  const handleAddressSubmit = async (values: AddressFormValues) => {
    if (!isValidPhoneValue(values.phone)) {
      message.error(PHONE_VALIDATION_ERROR)
      return
    }

    const payload = {
      label: values.label,
      fullName: values.fullName,
      phone: values.phone,
      street: values.street,
      city: values.city,
      postalCode: values.postalCode,
      country: values.country,
      isDefault: Boolean(values.isDefault),
    }

    try {
      const updated = editingAddress
        ? await updateSavedAddress({
            id: editingAddress.id,
            data: payload,
          }).unwrap()
        : await addSavedAddress(payload).unwrap()

      dispatch(updateUser({ savedAddresses: updated }))
      message.success(editingAddress ? 'Address updated' : 'Address added')
      closeAddressModal()
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not save the address'))
    }
  }

  const handleDeleteAddress = async (id: string) => {
    try {
      const updated = await deleteSavedAddress(id).unwrap()
      dispatch(updateUser({ savedAddresses: updated }))
      message.success('Address removed')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not remove the address'))
    }
  }

  const handleSetDefaultAddress = async (id: string) => {
    try {
      const updated = await updateSavedAddress({
        id,
        data: { isDefault: true },
      }).unwrap()

      dispatch(updateUser({ savedAddresses: updated }))
      message.success('Default address updated')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not set the default address'))
    }
  }

  const openAddCard = () => {
    setEditingCard(null)
    setIsCardModalOpen(true)
  }

  const openEditCard = (card: SavedCard) => {
    setEditingCard(card)
    setIsCardModalOpen(true)
  }

  const closeCardModal = () => {
    setIsCardModalOpen(false)
    setEditingCard(null)
    cardForm.resetFields()
  }

  const handleCardSubmit = async (values: CardFormValues) => {
    try {
      if (editingCard) {
        const updated = await updateSavedCard({
          id: editingCard.id,
          data: {
            cardholderName: values.cardholderName,
            expiry: values.expiry.format('MM/YY'),
            nickname: values.nickname ?? '',
            isDefault: Boolean(values.isDefault),
          },
        }).unwrap()

        dispatch(updateUser({ savedCards: updated }))
        message.success('Card updated')
      } else {
        const updated = await addSavedCard({
          cardholderName: values.cardholderName,
          cardNumber: values.cardNumber ?? '',
          expiry: values.expiry.format('MM/YY'),
          nickname: values.nickname ?? '',
          isDefault: Boolean(values.isDefault),
        }).unwrap()

        dispatch(updateUser({ savedCards: updated }))
        message.success('Card saved')
      }

      closeCardModal()
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not save the card'))
    }
  }

  const handleDeleteCard = async (id: string) => {
    try {
      const updated = await deleteSavedCard(id).unwrap()
      dispatch(updateUser({ savedCards: updated }))
      message.success('Card removed')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not remove the card'))
    }
  }

  const handleSetDefaultCard = async (id: string) => {
    try {
      const updated = await updateSavedCard({
        id,
        data: { isDefault: true },
      }).unwrap()

      dispatch(updateUser({ savedCards: updated }))
      message.success('Default card updated')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not set the default card'))
    }
  }

  const previewDigits = cardNumber.replace(/\D/g, '')
  const previewBrand = editingCard
    ? editingCard.brand
    : detectBrand(previewDigits)
  const previewNumber = editingCard
    ? editingCard.maskedNumber
    : previewDigits
      ? previewDigits
          .slice(0, 16)
          .replace(/(\d{4})(?=\d)/g, '$1 ')
          .padEnd(19, '•')
      : '•••• •••• •••• ••••'

  const accountTab = (
    <Card variant="outlined" className="shadow-sm">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-ink">Account Info</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Keep your personal details up to date. Your role can only be changed by
          an administrator.
        </p>
      </div>

      <Form<ProfileFormValues>
        form={profileForm}
        layout="vertical"
        requiredMark={false}
        initialValues={{
          name: user.name,
          email: user.email,
          phone: user.phone ?? '',
          avatar: user.avatar ?? '',
          bio: user.bio ?? '',
        }}
        onFinish={handleProfileSubmit}
      >
        <div className="grid gap-x-6 sm:grid-cols-2">
          <Form.Item
            name="name"
            label={isShop ? 'Shop / Store Name' : 'Full Name'}
            rules={[{ required: true, message: 'Please enter a name' }]}
          >
            <Input placeholder={isShop ? 'Your store name' : 'Jane Doe'} />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email Address"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Please enter a valid email' },
            ]}
          >
            <Input prefix={<Mail size={14} className="text-slate-400" />} />
          </Form.Item>

          <Form.Item name="phone" label="Phone Number">
            <PhoneInputField placeholder="+1 (555) 123-4567" />
          </Form.Item>

          <Form.Item
            name="avatar"
            label="Avatar URL"
            rules={[{ type: 'url', message: 'Please enter a valid URL' }]}
          >
            <Input placeholder="https://example.com/avatar.jpg" />
          </Form.Item>
        </div>

        <Form.Item
          name="bio"
          label={isShop ? 'Store Description' : 'Bio'}
          className="mt-1"
        >
          <Input.TextArea
            rows={4}
            maxLength={500}
            showCount
            placeholder={
              isShop
                ? 'Tell customers about your shop and what you sell'
                : 'Tell us a little about yourself'
            }
          />
        </Form.Item>

        <Button
          type="primary"
          htmlType="submit"
          loading={isSavingProfile}
          icon={<CheckCircle2 size={16} />}
        >
          Save Changes
        </Button>
      </Form>
    </Card>
  )

  const addressesTab = (
    <Card variant="outlined" className="shadow-sm">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            {isShop ? 'Business Addresses' : 'Saved Addresses'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isShop
              ? 'Manage the addresses associated with your business.'
              : 'Reuse your delivery addresses at checkout.'}
          </p>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={openAddAddress}>
          Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <Empty description="No saved addresses yet">
          <Button onClick={openAddAddress}>Add your first address</Button>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((address, index) => (
            <motion.div
              key={address.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.4,
                delay: Math.min(index * 0.06, 0.3),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col rounded-2xl border border-line bg-surface p-4 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400">
                    <MapPin size={17} />
                  </span>
                  <div>
                    <p className="font-semibold text-ink">
                      {address.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {address.fullName}
                    </p>
                  </div>
                </div>
                {address.isDefault && (
                  <Tag color="green" className="m-0">
                    Default
                  </Tag>
                )}
              </div>

              <div className="mt-3 space-y-0.5 text-sm text-slate-600 dark:text-slate-300">
                <p>{address.street}</p>
                <p>
                  {address.city}, {address.postalCode}
                </p>
                <p>{address.country}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{address.phone}</p>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-1 pt-4">
                {!address.isDefault && (
                  <Button
                    size="small"
                    type="link"
                    loading={isUpdatingAddress}
                    onClick={() => handleSetDefaultAddress(address.id)}
                  >
                    Set Default
                  </Button>
                )}
                <Button
                  size="small"
                  type="link"
                  icon={<Pencil size={14} />}
                  onClick={() => openEditAddress(address)}
                >
                  Edit
                </Button>
                <Popconfirm
                  title="Delete this address?"
                  description="This action cannot be undone."
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => handleDeleteAddress(address.id)}
                >
                  <Button
                    size="small"
                    type="link"
                    danger
                    icon={<Trash2 size={14} />}
                  >
                    Delete
                  </Button>
                </Popconfirm>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </Card>
  )

  const cardsTab = (
    <Card variant="outlined" className="shadow-sm">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Saved Cards</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            We only ever store masked card numbers — never your full card number
            or CVV.
          </p>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={openAddCard}>
          Add Card
        </Button>
      </div>

      {cards.length === 0 ? (
        <Empty description="No saved cards yet">
          <Button onClick={openAddCard}>Add your first card</Button>
        </Empty>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {cards.map((card, index) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.4,
                delay: Math.min(index * 0.06, 0.3),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="space-y-3"
            >
              <SavedCardVisual card={card} />

              <div className="flex flex-wrap items-center gap-1">
                {card.isDefault ? (
                  <Tag color="green" className="m-0">
                    Default
                  </Tag>
                ) : (
                  <Button
                    size="small"
                    type="link"
                    onClick={() => handleSetDefaultCard(card.id)}
                  >
                    Set Default
                  </Button>
                )}
                <Button
                  size="small"
                  type="link"
                  icon={<Pencil size={14} />}
                  onClick={() => openEditCard(card)}
                >
                  Edit
                </Button>
                <Popconfirm
                  title="Delete this card?"
                  description="This action cannot be undone."
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => handleDeleteCard(card.id)}
                >
                  <Button
                    size="small"
                    type="link"
                    danger
                    icon={<Trash2 size={14} />}
                  >
                    Delete
                  </Button>
                </Popconfirm>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </Card>
  )

  const securityTab = (
    <div className="space-y-6">
      <Card variant="outlined" className="shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-ink">
            Change Password
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Use at least 8 characters with a letter and a number. You will stay
            signed in after changing it.
          </p>
        </div>

        <Form<PasswordFormValues>
          form={passwordForm}
          layout="vertical"
          requiredMark={false}
          onFinish={handlePasswordSubmit}
          className="max-w-lg"
        >
          <Form.Item
            name="currentPassword"
            label="Current Password"
            rules={[
              { required: true, message: 'Please enter your current password' },
            ]}
          >
            <Input.Password
              prefix={<Lock size={14} className="text-slate-400" />}
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item
            name="newPassword"
            label="New Password"
            rules={[
              { required: true, message: 'Please enter a new password' },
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
              prefix={<Lock size={14} className="text-slate-400" />}
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="Confirm New Password"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Please confirm your new password' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve()
                  }

                  return Promise.reject(
                    new Error('The two passwords do not match'),
                  )
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<Lock size={14} className="text-slate-400" />}
              autoComplete="new-password"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={isChangingPassword}
            icon={<ShieldCheck size={16} />}
          >
            Update Password
          </Button>
        </Form>
      </Card>

      {!isAdmin && (
        <Card
          variant="outlined"
          className="border-red-200 dark:border-red-900/60 shadow-sm"
          styles={{ body: { padding: 24 } }}
        >
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-red-600 dark:text-red-400">Delete Account</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              This permanently deletes your account, saved details, and order
              history. This action cannot be undone.
            </p>
          </div>

          <Form<DeleteAccountFormValues>
            form={deleteForm}
            layout="vertical"
            requiredMark={false}
            onFinish={handleDeleteAccount}
            className="max-w-lg"
          >
            <Form.Item
              name="password"
              label="Confirm your password"
              rules={[
                {
                  required: true,
                  message: 'Please enter your password to continue',
                },
              ]}
            >
              <Input.Password
                prefix={<Lock size={14} className="text-slate-400" />}
                autoComplete="current-password"
              />
            </Form.Item>

            <Popconfirm
              title="Delete your account permanently?"
              description="All your data and order history will be removed."
              okText="Delete account"
              okButtonProps={{ danger: true }}
              onConfirm={() => deleteForm.submit()}
            >
              <Button
                danger
                type="primary"
                loading={isDeletingAccount}
                icon={<Trash2 size={16} />}
              >
                Delete My Account
              </Button>
            </Popconfirm>
          </Form>
        </Card>
      )}
    </div>
  )

  const wishlistTab = (
    <Card variant="outlined" className="shadow-sm">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            Saved Wishlist
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Keep an eye on pieces you love, then move them to your cart when the
            moment is right.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-rose-50 dark:bg-rose-950/40 px-3 py-1.5 text-xs font-bold tabular-nums text-rose-600 dark:text-rose-400">
          <Heart size={13} className="fill-rose-500 text-rose-500" />
          {wishlistProducts.length} saved
        </span>
      </div>

      {isWishlistLoading ? (
        <div className="flex justify-center py-12">
          <Spin />
        </div>
      ) : wishlistProducts.length === 0 ? (
        <Empty description="Your wishlist is empty">
          <Button type="primary" onClick={() => navigate('/')}>
            Browse products
          </Button>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {wishlistProducts.map((product) => (
            <motion.article
              key={product.id}
              layout
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:border-rose-200 dark:hover:border-rose-900/60 hover:shadow-xl"
            >
              <Link
                to={`/products/${product.id}`}
                className="relative block aspect-[4/3] overflow-hidden bg-surface"
              >
                <img
                  src={product.image}
                  alt={product.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-orange-600/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
                  {product.category}
                </span>
              </Link>

              <div className="p-4">
                <Link
                  to={`/products/${product.id}`}
                  className="line-clamp-2 text-sm font-bold leading-snug text-ink transition-colors hover:text-orange-600 dark:hover:text-orange-400"
                >
                  {product.title}
                </Link>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold tabular-nums text-ink">
                    ${product.price.toFixed(2)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      product.stock > 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                        : 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400'
                    }`}
                  >
                    {product.stock > 0 ? 'In stock' : 'Out of stock'}
                  </span>
                </div>

                <div className="mt-3 flex gap-2">
                  <Button
                    type="primary"
                    icon={<ShoppingCart size={14} />}
                    disabled={product.stock <= 0}
                    onClick={() => handleMoveToCart(product)}
                    className="!h-11 flex-1 !rounded-xl !font-semibold"
                  >
                    Move to Cart
                  </Button>
                  <Button
                    icon={
                      <Heart size={14} className="fill-rose-500 text-rose-500" />
                    }
                    onClick={() => handleWishlistRemove(product.id)}
                    aria-label={`Remove ${product.title} from wishlist`}
                    className="!h-11 !rounded-xl !font-semibold"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </Card>
  )

  const tabItems = [
    {
      key: 'account',
      label: (
        <span className="inline-flex items-center gap-2">
          <UserIcon size={15} />
          Account Info
        </span>
      ),
      children: <TabPanel>{accountTab}</TabPanel>,
    },
    {
      key: 'addresses',
      label: (
        <span className="inline-flex items-center gap-2">
          <MapPin size={15} />
          {isShop ? 'Business Addresses' : 'Saved Addresses'}
        </span>
      ),
      children: <TabPanel>{addressesTab}</TabPanel>,
    },
    ...(user.role !== 'shop'
      ? [
          {
            key: 'wishlist',
            label: (
              <span className="inline-flex items-center gap-2">
                <Heart size={15} />
                Saved Wishlist
              </span>
            ),
            children: <TabPanel>{wishlistTab}</TabPanel>,
          },
        ]
      : []),
    ...(user.role === 'user'
      ? [
          {
            key: 'cards',
            label: (
              <span className="inline-flex items-center gap-2">
                <CreditCard size={15} />
                Saved Cards
              </span>
            ),
            children: <TabPanel>{cardsTab}</TabPanel>,
          },
        ]
      : []),
    {
      key: 'security',
      label: (
        <span className="inline-flex items-center gap-2">
          <ShieldCheck size={15} />
          Security &amp; Account
        </span>
      ),
      children: <TabPanel>{securityTab}</TabPanel>,
    },
  ]

  const availableTabKeys = [
    'account',
    'addresses',
    ...(user.role === 'user' ? ['cards'] : []),
    ...(user.role !== 'shop' ? ['wishlist'] : []),
    'security',
  ]
  const requestedTab = searchParams.get('tab') ?? 'account'
  const activeTab = availableTabKeys.includes(requestedTab)
    ? requestedTab
    : 'account'

  const handleTabChange = (key: string) => {
    const next = new URLSearchParams(searchParams)

    if (key === 'account') {
      next.delete('tab')
    } else {
      next.set('tab', key)
    }

    setSearchParams(next, { replace: true })
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card
          variant="outlined"
          className="overflow-hidden shadow-sm"
          styles={{ body: { padding: 0 } }}
        >
        <div className="relative overflow-hidden bg-gradient-to-br from-[#1c1917] via-orange-950 to-amber-900 px-6 py-8 text-white sm:px-8">
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-80"
            style={{
              background:
                'radial-gradient(circle at 18% 18%, rgba(234,88,12,0.38), transparent 45%), radial-gradient(circle at 82% 28%, rgba(180,83,9,0.3), transparent 45%), radial-gradient(circle at 50% 92%, rgba(245,158,11,0.24), transparent 52%)',
              backgroundSize: '150% 150%',
            }}
            animate={{ backgroundPosition: ['0% 0%', '100% 60%', '0% 0%'] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            animate={{ scale: [1, 1.16, 1], opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-amber-500/30 blur-3xl"
          />
          <motion.div
            animate={{ scale: [1.12, 1, 1.12], opacity: [0.4, 0.72, 0.4] }}
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-orange-500/25 blur-3xl"
          />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar
                size={80}
                src={user.avatar || undefined}
                className="!bg-white/15 !text-2xl !font-bold !text-white ring-2 ring-white/30"
              >
                {initialsOf(user.name)}
              </Avatar>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
                    {user.name}
                  </h1>
                  <motion.span
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 22,
                      delay: 0.1,
                    }}
                  >
                    <Tag
                      color={roleColors[user.role]}
                      className="m-0 inline-flex items-center gap-1"
                    >
                      <ShieldCheck size={12} />
                      {roleLabels[user.role]}
                    </Tag>
                  </motion.span>
                </div>
                <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-orange-100">
                  <Mail size={14} className="shrink-0" />
                  <span className="truncate">{user.email}</span>
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-orange-200/80">
                  <Calendar size={13} />
                  Member since {formatDate(user.createdAt)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur sm:max-w-xs">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-100">
                <ShieldCheck size={14} />
                Account Permissions
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-orange-50/90">
                {permissions.map((permission) => (
                  <li key={permission} className="flex items-start gap-1.5">
                    <CheckCircle2
                      size={13}
                      className="mt-0.5 shrink-0 text-emerald-300"
                    />
                    <span>{permission}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="relative mt-5 flex flex-wrap gap-2">
            <motion.span
              whileHover={{ y: -2 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-orange-50 backdrop-blur"
            >
              <MapPin size={13} className="text-orange-300" />
              {addresses.length} saved address
              {addresses.length === 1 ? '' : 'es'}
            </motion.span>
            <motion.span
              whileHover={{ y: -2 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-orange-50 backdrop-blur"
            >
              <CreditCard size={13} className="text-rose-300" />
              {cards.length} saved card{cards.length === 1 ? '' : 's'}
            </motion.span>
            {!isShop && (
              <motion.span
                whileHover={{ y: -2 }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tabular-nums text-orange-50 backdrop-blur"
              >
                <Heart size={13} className="fill-rose-300 text-rose-300" />
                {wishlistIds.length} saved item
                {wishlistIds.length === 1 ? '' : 's'}
              </motion.span>
            )}
            <motion.span
              whileHover={{ y: -2 }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-orange-50 backdrop-blur"
            >
              <CheckCircle2 size={13} className="text-emerald-300" />
              {user.role === 'admin'
                ? 'Administrator'
                : user.role === 'shop'
                  ? 'Verified seller'
                  : 'Active shopper'}
            </motion.span>
          </div>
        </div>

        <div className="grid gap-4 px-6 py-5 sm:grid-cols-3 sm:px-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Role
            </p>
            <p className="mt-1 font-semibold text-ink">
              {roleLabels[user.role]}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Phone
            </p>
            <p className="mt-1 font-semibold text-ink">
              {user.phone || 'Not provided'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {user.role === 'shop' ? 'Store Description' : 'Bio'}
            </p>
            <p className="mt-1 line-clamp-2 font-medium text-slate-600 dark:text-slate-300">
              {user.bio || 'Not provided'}
            </p>
          </div>
        </div>
        </Card>
      </motion.div>

      <Tabs
        activeKey={activeTab}
        onChange={handleTabChange}
        items={tabItems}
        destroyOnHidden
      />

      <Modal
        title={editingAddress ? 'Edit address' : 'Add address'}
        open={isAddressModalOpen}
        onCancel={closeAddressModal}
        onOk={() => addressForm.submit()}
        okText={editingAddress ? 'Save changes' : 'Add address'}
        confirmLoading={isAddingAddress || isUpdatingAddress}
        destroyOnHidden
        width={640}
      >
        <Form<AddressFormValues>
          form={addressForm}
          layout="vertical"
          requiredMark={false}
          onFinish={handleAddressSubmit}
        >
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="label"
              label="Label"
              rules={[{ required: true, message: 'Please enter a label' }]}
            >
              <Input placeholder="Home, Work, Warehouse..." />
            </Form.Item>

            <Form.Item
              name="fullName"
              label="Full Name"
              rules={[{ required: true, message: 'Please enter a full name' }]}
            >
              <Input placeholder="Jane Doe" />
            </Form.Item>

            <Form.Item
              name="phone"
              label="Phone"
              rules={[{ required: true, message: 'Please enter a phone number' }]}
            >
              <PhoneInputField placeholder="+1 (555) 123-4567" />
            </Form.Item>

            <Form.Item
              name="street"
              label="Street"
              rules={[{ required: true, message: 'Please enter a street' }]}
            >
              <Input placeholder="123 Market Street, Apt 4B" />
            </Form.Item>

            <Form.Item
              name="city"
              label="City"
              rules={[{ required: true, message: 'Please enter a city' }]}
            >
              <Input placeholder="San Francisco" />
            </Form.Item>

            <Form.Item
              name="postalCode"
              label="Postal Code"
              rules={[{ required: true, message: 'Please enter a postal code' }]}
            >
              <Input placeholder="94103" />
            </Form.Item>

            <Form.Item
              name="country"
              label="Country"
              rules={[{ required: true, message: 'Please enter a country' }]}
            >
              <Input placeholder="United States" />
            </Form.Item>

            <Form.Item
              name="isDefault"
              label="Set as Default"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
          </div>
        </Form>
      </Modal>

      <Modal
        title={editingCard ? 'Edit card' : 'Add card'}
        open={isCardModalOpen}
        onCancel={closeCardModal}
        onOk={() => cardForm.submit()}
        okText={editingCard ? 'Save changes' : 'Save card'}
        confirmLoading={isAddingCard || isUpdatingCard}
        destroyOnHidden
        width={640}
      >
        <div
          className={`relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br ${brandGradient(
            previewBrand,
          )} p-5 text-white shadow-lg`}
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
              ShopEase Card
            </span>
            <CreditCard size={24} />
          </div>
          <p className="relative mt-6 font-mono text-lg tracking-wider">
            {previewNumber}
          </p>
          <div className="relative mt-5 flex items-end justify-between gap-3 text-xs">
            <div className="min-w-0">
              <p className="uppercase tracking-wide text-white/60">Cardholder</p>
              <p className="truncate font-medium uppercase">
                {cardholderName || 'YOUR NAME'}
              </p>
            </div>
            <div className="text-right">
              <p className="uppercase tracking-wide text-white/60">Expires</p>
              <p className="font-medium">
                {cardExpiry ? cardExpiry.format('MM/YY') : 'MM/YY'}
              </p>
            </div>
            <span className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
              {previewBrand}
            </span>
          </div>
        </div>

        <Form<CardFormValues>
          form={cardForm}
          layout="vertical"
          requiredMark={false}
          onFinish={handleCardSubmit}
        >
          {!editingCard && (
            <Form.Item
              name="cardNumber"
              label="Card Number"
              rules={[
                { required: true, message: 'Please enter the card number' },
                {
                  pattern: /^[\d\s]{12,23}$/,
                  message: 'Enter a valid card number',
                },
              ]}
            >
              <Input
                placeholder="1234 5678 9012 3456"
                inputMode="numeric"
                maxLength={23}
                autoComplete="cc-number"
                prefix={<CreditCard size={14} className="text-slate-400" />}
              />
            </Form.Item>
          )}

          {editingCard && (
            <div className="mb-4 rounded-xl bg-canvas p-3 text-sm text-slate-600 dark:text-slate-300">
              Card ending in{' '}
              <span className="font-semibold text-ink">
                {editingCard.last4}
              </span>{' '}
              — the card number cannot be changed. Remove and re-add a card to
              update it.
            </div>
          )}

          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form.Item
              name="cardholderName"
              label="Cardholder Name"
              rules={[
                { required: true, message: 'Please enter the cardholder name' },
              ]}
            >
              <Input placeholder="JANE DOE" autoComplete="cc-name" />
            </Form.Item>

            <Form.Item
              name="expiry"
              label="Expiry (MM/YY)"
              rules={[
                { required: true, message: 'Please select the expiry date' },
              ]}
            >
              <DatePicker
                className="w-full"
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

            <Form.Item name="nickname" label="Nickname">
              <Input placeholder="Personal, Business..." />
            </Form.Item>

            <Form.Item
              name="isDefault"
              label="Set as Default"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  )
}

export default ProfilePage
