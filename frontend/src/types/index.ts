export type UserRole = 'user' | 'shop' | 'admin'

export interface SavedAddress {
  id: string
  label: string
  fullName: string
  phone: string
  street: string
  city: string
  postalCode: string
  country: string
  isDefault: boolean
}

export interface SavedCard {
  id: string
  nickname?: string
  brand: string
  last4: string
  maskedNumber: string
  cardholderName: string
  expiry: string
  isDefault: boolean
}

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  phone?: string | null
  avatar?: string | null
  bio?: string | null
  wishlist?: number[]
  savedAddresses?: SavedAddress[]
  savedCards?: SavedCard[]
  createdAt?: string
}

export interface Product {
  id: number
  title: string
  description: string
  price: number
  category: string
  image: string
  stock: number
  ownerId?: number | null
  owner?: { id: number; name: string } | null
  averageRating?: number
  reviewCount?: number
}

export interface Category {
  id: number
  name: string
  createdAt?: string
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface OrderItem {
  productId: number
  title: string
  price: number
  quantity: number
  image: string
}

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export type PaymentMethod = 'card' | 'wallet' | 'cod'

export interface OrderHistoryEntry {
  status: OrderStatus
  timestamp: string
  note: string
}

export interface Order {
  id: number
  userId: number
  items: OrderItem[]
  totalAmount: number
  status: OrderStatus
  createdAt: string
  trackingNumber?: string | null
  shippingAddress?: string | null
  shippingCity?: string | null
  shippingPhone?: string | null
  paymentMethod?: PaymentMethod
  paymentStatus?: string
  statusHistory?: OrderHistoryEntry[]
  user?: {
    id?: number
    name: string
    email: string
  }
}

export interface ChatReply {
  id: number
  messageId: number
  senderRole: 'user' | 'admin'
  senderName: string
  text: string
  createdAt: string
}

export interface ContactMessage {
  id: number
  name: string
  email: string
  subject: string
  message: string
  isRead: boolean
  adminReply?: string | null
  repliedAt?: string | null
  replySeenByUser?: boolean
  replies?: ChatReply[]
  createdAt: string
}

export interface Review {
  id: number
  rating: number
  comment: string
  verifiedPurchase?: boolean
  helpfulCount?: number
  helpfulUserIds?: number[]
  userId: number
  productId: number
  createdAt: string
  ownerReply?: string | null
  repliedAt?: string | null
  user: {
    id: number
    name: string
  }
  product?: {
    id: number
    title: string
    image: string
  }
}
