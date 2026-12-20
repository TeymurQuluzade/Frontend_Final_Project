import { AnimatePresence } from 'framer-motion'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import AdminRoute from './components/AdminRoute'
import AuthBootstrap from './components/AuthBootstrap'
import CartSync from './components/CartSync'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import PageTransition from './components/PageTransition'
import ProtectedRoute from './components/ProtectedRoute'
import ShopRoute from './components/ShopRoute'
import AdminDashboardPage from './pages/AdminDashboardPage'
import CartPage from './pages/CartPage'
import ContactPage from './pages/ContactPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MyOrdersPage from './pages/MyOrdersPage'
import NotFoundPage from './pages/NotFoundPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import ShopDashboardPage from './pages/ShopDashboardPage'

const AnimatedPage = ({ children }: { children: ReactNode }) => (
  <PageTransition>{children}</PageTransition>
)

const AnimatedRoutes = () => {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <AnimatedPage>
              <HomePage />
            </AnimatedPage>
          }
        />
        <Route
          path="/products/:id"
          element={
            <AnimatedPage>
              <ProductDetailsPage />
            </AnimatedPage>
          }
        />
        <Route
          path="/cart"
          element={
            <AnimatedPage>
              <CartPage />
            </AnimatedPage>
          }
        />
        <Route
          path="/login"
          element={
            <AnimatedPage>
              <LoginPage />
            </AnimatedPage>
          }
        />
        <Route
          path="/register"
          element={
            <AnimatedPage>
              <RegisterPage />
            </AnimatedPage>
          }
        />
        <Route
          path="/contact"
          element={
            <AnimatedPage>
              <ContactPage />
            </AnimatedPage>
          }
        />

        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <AnimatedPage>
                <MyOrdersPage />
              </AnimatedPage>
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <AnimatedPage>
                <ProfilePage />
              </AnimatedPage>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <AnimatedPage>
                  <AdminDashboardPage />
                </AnimatedPage>
              </AdminRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/shop"
          element={
            <ProtectedRoute>
              <ShopRoute>
                <AnimatedPage>
                  <ShopDashboardPage />
                </AnimatedPage>
              </ShopRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <AnimatedPage>
              <NotFoundPage />
            </AnimatedPage>
          }
        />
      </Routes>
    </AnimatePresence>
  )
}

function App() {
  return (
    <BrowserRouter>
      <div className="relative flex min-h-screen flex-col overflow-x-clip bg-canvas text-ink transition-colors duration-300">
        <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_15%_-10%,rgba(194,65,12,0.12),transparent_45%),radial-gradient(circle_at_85%_0%,rgba(180,83,9,0.08),transparent_40%)]" />
        <AuthBootstrap />
        <CartSync />
        <Navbar />

        <main className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <AnimatedRoutes />
          </div>
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  )
}

export default App
