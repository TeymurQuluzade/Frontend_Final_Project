import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { CartItem } from '../../types'
import { logout, setCredentials } from './authSlice'

const LEGACY_CART_STORAGE_KEY = 'cart'
const LEGACY_SHARED_CART_STORAGE_KEY = 'ecommerce-cart'

const cartStorageKey = (userId: number) => `shopease_cart_${userId}`

const loadCartForUser = (userId: number): CartItem[] => {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const raw = window.localStorage.getItem(cartStorageKey(userId))
    if (!raw) {
      return []
    }

    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CartItem[]) : []
  } catch {
    return []
  }
}

const persistCartForUser = (userId: number, items: CartItem[]) => {
  if (typeof window === 'undefined') {
    return
  }

  if (items.length === 0) {
    window.localStorage.removeItem(cartStorageKey(userId))
    return
  }

  window.localStorage.setItem(cartStorageKey(userId), JSON.stringify(items))
}

export interface CartState {
  userId: number | null
  items: CartItem[]
}

const initialState: CartState = {
  userId: null,
  items: [],
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    loadUserCart: (state, action: PayloadAction<CartItem[]>) => {
      state.items = action.payload

      if (state.userId !== null) {
        persistCartForUser(state.userId, state.items)
      }
    },
    addToCart: (state, action: PayloadAction<CartItem>) => {
      const existing = state.items.find(
        (item) => item.product.id === action.payload.product.id,
      )

      if (existing) {
        existing.quantity += action.payload.quantity
      } else {
        state.items.push(action.payload)
      }

      if (state.userId !== null) {
        persistCartForUser(state.userId, state.items)
      }
    },
    removeFromCart: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter(
        (item) => item.product.id !== action.payload,
      )

      if (state.userId !== null) {
        persistCartForUser(state.userId, state.items)
      }
    },
    updateQuantity: (
      state,
      action: PayloadAction<{ productId: number; quantity: number }>,
    ) => {
      const { productId, quantity } = action.payload
      const item = state.items.find((entry) => entry.product.id === productId)

      if (!item) {
        return
      }

      if (quantity <= 0) {
        state.items = state.items.filter(
          (entry) => entry.product.id !== productId,
        )
      } else {
        item.quantity = quantity
      }

      if (state.userId !== null) {
        persistCartForUser(state.userId, state.items)
      }
    },
    clearCart: (state) => {
      state.items = []

      if (state.userId !== null) {
        persistCartForUser(state.userId, state.items)
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(setCredentials, (state, action) => {
        state.userId = action.payload.user.id
        state.items = loadCartForUser(action.payload.user.id)
      })
      .addCase(logout, (state) => {
        state.items = []
        state.userId = null

        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(LEGACY_CART_STORAGE_KEY)
          window.localStorage.removeItem(LEGACY_SHARED_CART_STORAGE_KEY)
        }
      })
  },
})

export const {
  loadUserCart,
  addToCart,
  removeFromCart,
  updateQuantity,
  clearCart,
} = cartSlice.actions
export default cartSlice.reducer
