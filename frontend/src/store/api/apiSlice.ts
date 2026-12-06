import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { updateUser } from '../slices/authSlice'
import type {
  CartItem,
  Category,
  ContactMessage,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
  SavedAddress,
  SavedCard,
  User,
  UserRole,
} from '../../types'
export interface AuthResponse {
  user: User
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
  role?: 'user' | 'shop'
}

export interface ProductQuery {
  category?: string
  search?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  sort?: string
}

export interface SendContactMessageRequest {
  name: string
  email: string
  subject: string
  message: string
}

export interface ReplyContactMessageRequest {
  id: number
  reply: string
}

export interface CreateProductReviewRequest {
  productId: number
  rating: number
  comment?: string
}

export interface ToggleReviewHelpfulResponse {
  id: number
  helpfulCount: number
  helpfulUserIds: number[]
}

export type CreateProductRequest = Omit<
  Product,
  'id' | 'ownerId' | 'owner' | 'averageRating' | 'reviewCount'
>

export interface UpdateProductRequest {
  id: number
  data: Partial<CreateProductRequest>
}

export interface CreateOrderRequest {
  items: OrderItem[]
  totalAmount: number
  shippingAddress?: string
  shippingCity?: string
  shippingPhone?: string
  paymentMethod?: 'card' | 'wallet' | 'cod'
  promoCode?: string
}

export interface UpdateOrderStatusRequest {
  id: number
  status: OrderStatus
}

export interface UpdateUserRoleRequest {
  id: number
  role: UserRole
}

export interface DeleteResponse {
  message: string
  id: number
}

export interface CartResponse {
  items: CartItem[]
}

export interface CreateCategoryRequest {
  name: string
}

export interface UpdateProfileRequest {
  name?: string
  email?: string
  phone?: string | null
  avatar?: string | null
  bio?: string | null
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface DeleteAccountRequest {
  password: string
}

export type SavedAddressInput = Omit<SavedAddress, 'id'>

export interface UpdateSavedAddressRequest {
  id: string
  data: Partial<SavedAddressInput>
}

export interface SavedCardInput {
  cardholderName: string
  cardNumber: string
  expiry: string
  nickname?: string
  isDefault?: boolean
}

export interface WishlistResponse {
  wishlist: number[]
}

export interface UpdateSavedCardRequest {
  id: string
  data: {
    cardholderName?: string
    expiry?: string
    nickname?: string
    isDefault?: boolean
  }
}

const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
    // Send the httpOnly auth cookie with every request.
    credentials: 'include',
    prepareHeaders: (headers) => {
      // Required by the backend CSRF guard for state-changing requests.
      headers.set('X-Requested-With', 'XMLHttpRequest')
      return headers
    },
  }),
  tagTypes: ['Products', 'Orders', 'Users', 'Messages', 'Reviews', 'Categories'],
  endpoints: (builder) => ({
    // Auth
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => ({
        url: 'auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),
    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (payload) => ({
        url: 'auth/register',
        method: 'POST',
        body: payload,
      }),
    }),
    logout: builder.mutation<{ message: string }, void>({
      query: () => ({
        url: 'auth/logout',
        method: 'POST',
      }),
    }),
    getMe: builder.query<User, void>({
      query: () => 'auth/me',
    }),
    updateProfile: builder.mutation<User, UpdateProfileRequest>({
      query: (payload) => ({
        url: 'auth/profile',
        method: 'PUT',
        body: payload,
      }),
    }),
    changePassword: builder.mutation<
      { message: string },
      ChangePasswordRequest
    >({
      query: (payload) => ({
        url: 'auth/password',
        method: 'PUT',
        body: payload,
      }),
    }),
    deleteAccount: builder.mutation<
      { message: string },
      DeleteAccountRequest
    >({
      query: (payload) => ({
        url: 'auth/account',
        method: 'DELETE',
        body: payload,
      }),
    }),

    // Profile: saved addresses
    addSavedAddress: builder.mutation<SavedAddress[], SavedAddressInput>({
      query: (payload) => ({
        url: 'profile/addresses',
        method: 'POST',
        body: payload,
      }),
    }),
    updateSavedAddress: builder.mutation<
      SavedAddress[],
      UpdateSavedAddressRequest
    >({
      query: ({ id, data }) => ({
        url: `profile/addresses/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),
    deleteSavedAddress: builder.mutation<SavedAddress[], string>({
      query: (id) => ({
        url: `profile/addresses/${id}`,
        method: 'DELETE',
      }),
    }),

    // Profile: customer wishlist
    toggleWishlist: builder.mutation<WishlistResponse, number>({
      query: (productId) => ({
        url: 'profile/wishlist/toggle',
        method: 'POST',
        body: { productId },
      }),
      async onQueryStarted(_productId, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(updateUser({ wishlist: data.wishlist }))
        } catch {
          // Keep the previous wishlist state when the request fails.
        }
      },
    }),

    // Profile: saved cards
    addSavedCard: builder.mutation<SavedCard[], SavedCardInput>({
      query: (payload) => ({
        url: 'profile/cards',
        method: 'POST',
        body: payload,
      }),
    }),
    updateSavedCard: builder.mutation<
      SavedCard[],
      UpdateSavedCardRequest
    >({
      query: ({ id, data }) => ({
        url: `profile/cards/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),
    deleteSavedCard: builder.mutation<SavedCard[], string>({
      query: (id) => ({
        url: `profile/cards/${id}`,
        method: 'DELETE',
      }),
    }),

    // Cart
    getServerCart: builder.query<CartResponse, void>({
      query: () => 'cart',
    }),
    syncServerCart: builder.mutation<CartResponse, CartItem[]>({
      query: (items) => ({
        url: 'cart',
        method: 'PUT',
        body: { items },
      }),
    }),

    // Products
    getProducts: builder.query<Product[], ProductQuery | void>({
      query: (params) => ({
        url: 'products',
        params: params
          ? {
              ...(params.category ? { category: params.category } : {}),
              ...(params.search ? { search: params.search } : {}),
              ...(params.minPrice !== undefined
                ? { minPrice: params.minPrice }
                : {}),
              ...(params.maxPrice !== undefined
                ? { maxPrice: params.maxPrice }
                : {}),
              ...(params.inStock !== undefined
                ? { inStock: params.inStock }
                : {}),
              ...(params.sort ? { sort: params.sort } : {}),
            }
          : undefined,
      }),
      providesTags: ['Products'],
    }),
    getProductById: builder.query<Product, number>({
      query: (id) => `products/${id}`,
      providesTags: ['Products'],
    }),
    createProduct: builder.mutation<Product, CreateProductRequest>({
      query: (payload) => ({
        url: 'products',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Products'],
    }),
    updateProduct: builder.mutation<Product, UpdateProductRequest>({
      query: ({ id, data }) => ({
        url: `products/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Products'],
    }),
    deleteProduct: builder.mutation<DeleteResponse, number>({
      query: (id) => ({
        url: `products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Products'],
    }),

    // Categories
    getCategories: builder.query<Category[], void>({
      query: () => 'categories',
      providesTags: ['Categories'],
    }),
    createCategory: builder.mutation<Category, CreateCategoryRequest>({
      query: (payload) => ({
        url: 'categories',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Categories'],
    }),
    deleteCategory: builder.mutation<DeleteResponse, number>({
      query: (id) => ({
        url: `categories/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Categories'],
    }),

    // Orders
    createOrder: builder.mutation<Order, CreateOrderRequest>({
      query: (payload) => ({
        url: 'orders',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Orders'],
    }),
    getMyOrders: builder.query<Order[], void>({
      query: () => 'orders/my',
      providesTags: ['Orders'],
    }),
    getAllOrders: builder.query<Order[], void>({
      query: () => 'orders',
      providesTags: ['Orders'],
    }),
    getShopOrders: builder.query<Order[], void>({
      query: () => 'orders/shop',
      providesTags: ['Orders'],
    }),
    updateOrderStatus: builder.mutation<Order, UpdateOrderStatusRequest>({
      query: ({ id, status }) => ({
        url: `orders/${id}/status`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: ['Orders'],
    }),
    cancelOrder: builder.mutation<Order, number>({
      query: (id) => ({
        url: `orders/${id}/cancel`,
        method: 'PUT',
      }),
      invalidatesTags: ['Orders'],
    }),

    // Users
    getUsers: builder.query<User[], void>({
      query: () => 'users',
      providesTags: ['Users'],
    }),
    updateUserRole: builder.mutation<User, UpdateUserRoleRequest>({
      query: ({ id, role }) => ({
        url: `users/${id}/role`,
        method: 'PUT',
        body: { role },
      }),
      invalidatesTags: ['Users'],
    }),
    deleteUser: builder.mutation<DeleteResponse, number>({
      query: (id) => ({
        url: `users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Users'],
    }),

    // Contact
    sendContactMessage: builder.mutation<
      ContactMessage,
      SendContactMessageRequest
    >({
      query: (payload) => ({
        url: 'contact',
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Messages'],
    }),
    getContactMessages: builder.query<ContactMessage[], void>({
      query: () => 'contact',
      providesTags: ['Messages'],
    }),
    markMessageRead: builder.mutation<ContactMessage, number>({
      query: (id) => ({
        url: `contact/${id}/read`,
        method: 'PUT',
      }),
      invalidatesTags: ['Messages'],
    }),
    deleteContactMessage: builder.mutation<DeleteResponse, number>({
      query: (id) => ({
        url: `contact/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Messages'],
    }),
    replyContactMessage: builder.mutation<
      ContactMessage,
      ReplyContactMessageRequest
    >({
      query: ({ id, reply }) => ({
        url: `contact/${id}/reply`,
        method: 'PUT',
        body: { reply },
      }),
      invalidatesTags: ['Messages'],
    }),
    getMyContactMessages: builder.query<ContactMessage[], void>({
      query: () => 'contact/my',
      providesTags: ['Messages'],
    }),
    markRepliesSeen: builder.mutation<
      { message: string; count: number },
      void
    >({
      query: () => ({
        url: 'contact/my/seen',
        method: 'PUT',
      }),
      invalidatesTags: ['Messages'],
    }),
    sendChatReply: builder.mutation<
      ContactMessage,
      { id: number; text: string }
    >({
      query: ({ id, text }) => ({
        url: `contact/${id}/messages`,
        method: 'POST',
        body: { text },
      }),
      invalidatesTags: ['Messages'],
    }),

    // Reviews
    getProductReviews: builder.query<Review[], number>({
      query: (productId) => `reviews/product/${productId}`,
      providesTags: ['Reviews'],
    }),
    createProductReview: builder.mutation<Review, CreateProductReviewRequest>({
      query: ({ productId, rating, comment }) => ({
        url: `reviews/product/${productId}`,
        method: 'POST',
        body: { rating, comment },
      }),
      invalidatesTags: ['Reviews', 'Products'],
    }),
    toggleReviewHelpful: builder.mutation<
      ToggleReviewHelpfulResponse,
      number
    >({
      query: (id) => ({
        url: `reviews/${id}/helpful`,
        method: 'POST',
      }),
      invalidatesTags: ['Reviews'],
    }),
    deleteProductReview: builder.mutation<DeleteResponse, number>({
      query: (id) => ({
        url: `reviews/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Reviews', 'Products'],
    }),
    replyToReview: builder.mutation<
      Review,
      { id: number; reply: string }
    >({
      query: ({ id, reply }) => ({
        url: `reviews/${id}/reply`,
        method: 'PUT',
        body: { reply },
      }),
      invalidatesTags: ['Reviews'],
    }),
    getShopReviews: builder.query<Review[], void>({
      query: () => 'reviews/shop/my',
      providesTags: ['Reviews'],
    }),
  }),
})

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetMeQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useDeleteAccountMutation,
  useToggleWishlistMutation,
  useAddSavedAddressMutation,
  useUpdateSavedAddressMutation,
  useDeleteSavedAddressMutation,
  useAddSavedCardMutation,
  useUpdateSavedCardMutation,
  useDeleteSavedCardMutation,
  useGetServerCartQuery,
  useSyncServerCartMutation,
  useGetProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useCreateOrderMutation,
  useGetMyOrdersQuery,
  useGetAllOrdersQuery,
  useGetShopOrdersQuery,
  useUpdateOrderStatusMutation,
  useCancelOrderMutation,
  useGetUsersQuery,
  useUpdateUserRoleMutation,
  useDeleteUserMutation,
  useSendContactMessageMutation,
  useGetContactMessagesQuery,
  useMarkMessageReadMutation,
  useDeleteContactMessageMutation,
  useReplyContactMessageMutation,
  useGetMyContactMessagesQuery,
  useMarkRepliesSeenMutation,
  useSendChatReplyMutation,
  useGetProductReviewsQuery,
  useCreateProductReviewMutation,
  useToggleReviewHelpfulMutation,
  useDeleteProductReviewMutation,
  useReplyToReviewMutation,
  useGetShopReviewsQuery,
} = apiSlice

export { apiSlice }
