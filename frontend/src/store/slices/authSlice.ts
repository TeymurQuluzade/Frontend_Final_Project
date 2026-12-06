import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { User } from '../../types'

const LEGACY_AUTH_STORAGE_KEY = 'ecommerce-auth'

// Auth now lives in an httpOnly cookie set by the API, so clear any token
// persisted by older versions of the app.
if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY)
  } catch {
    // Ignore storage access errors (e.g. privacy mode).
  }
}

export interface AuthState {
  user: User | null
  initialized: boolean
}

const initialState: AuthState = {
  user: null,
  initialized: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<{ user: User }>) => {
      state.user = action.payload.user
      state.initialized = true
    },
    setAuthInitialized: (state) => {
      state.initialized = true
    },
    logout: (state) => {
      state.user = null
      state.initialized = true
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (!state.user) {
        return
      }

      state.user = { ...state.user, ...action.payload }
    },
  },
})

export const { setCredentials, setAuthInitialized, logout, updateUser } =
  authSlice.actions
export default authSlice.reducer
