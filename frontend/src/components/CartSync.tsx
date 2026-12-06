import { useEffect, useRef } from 'react'
import {
  useGetServerCartQuery,
  useSyncServerCartMutation,
} from '../store/api/apiSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { loadUserCart } from '../store/slices/cartSlice'

/**
 * Keeps the logged-in user's cart in sync with the server.
 * - Hydrates Redux from GET /api/cart once per login when the server has items.
 * - Pushes local cart changes to PUT /api/cart while the user is logged in.
 */
const CartSync = () => {
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const items = useAppSelector((state) => state.cart.items)

  const { data, isSuccess, isFetching } = useGetServerCartQuery(undefined, {
    skip: !user,
    refetchOnFocus: false,
  })
  const [syncServerCart] = useSyncServerCartMutation()
  const hydratedUserId = useRef<number | null>(null)

  useEffect(() => {
    if (!user) {
      hydratedUserId.current = null
      return
    }

    if (!isSuccess || isFetching) {
      return
    }

    if (hydratedUserId.current === user.id) {
      return
    }

    hydratedUserId.current = user.id

    if (data && Array.isArray(data.items) && data.items.length > 0) {
      dispatch(loadUserCart(data.items))
    }
  }, [user, isSuccess, isFetching, data, dispatch])

  useEffect(() => {
    if (!user || !isSuccess) {
      return
    }

    const timeout = window.setTimeout(() => {
      syncServerCart(items)
        .unwrap()
        .catch(() => {
          // Best-effort sync; local storage remains the fallback.
        })
    }, 400)

    return () => window.clearTimeout(timeout)
  }, [items, user, isSuccess, syncServerCart])

  return null
}

export default CartSync
