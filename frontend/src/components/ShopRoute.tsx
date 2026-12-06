import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAppSelector } from '../store/hooks'

interface ShopRouteProps {
  children: ReactNode
}

const ShopRoute = ({ children }: ShopRouteProps) => {
  const user = useAppSelector((state) => state.auth.user)

  if (user?.role !== 'shop' && user?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

export default ShopRoute
