import { Badge, Button, Drawer, Dropdown } from 'antd'
import type { MenuProps } from 'antd'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Heart,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Menu as MenuIcon,
  Moon,
  Package,
  ShoppingCart,
  Store,
  Sun,
  User as UserIcon,
  UserPlus,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import {
  apiSlice,
  useGetMyContactMessagesQuery,
  useLogoutMutation,
} from '../store/api/apiSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { logout } from '../store/slices/authSlice'

interface ThemeToggleProps {
  withLabel?: boolean
}

const ThemeToggle = ({ withLabel = false }: ThemeToggleProps) => {
  const { isDark, toggleTheme } = useTheme()
  const shouldReduceMotion = useReducedMotion()

  if (withLabel) {
    return (
      <motion.button
        type="button"
        onClick={toggleTheme}
        whileTap={{ scale: 0.97 }}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={isDark}
        className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-surface"
      >
        <motion.span
          key={isDark ? 'sun' : 'moon'}
          initial={shouldReduceMotion ? false : { rotate: -90, scale: 0.6, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 420, damping: 18 }
          }
          className="inline-flex h-[18px] w-[18px] items-center justify-center text-orange-600 dark:text-amber-300"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </motion.span>
        <span className="flex-1">{isDark ? 'Light mode' : 'Dark mode'}</span>
        <motion.span
          aria-hidden="true"
          className={`relative inline-flex h-6 w-11 items-center rounded-full border px-0.5 transition-colors ${
            isDark
              ? 'border-orange-500/60 bg-orange-500/25'
              : 'border-line bg-surface'
          }`}
        >
          <motion.span
            animate={{ x: isDark ? 20 : 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 520, damping: 30 }
            }
            className={`h-[18px] w-[18px] rounded-full shadow-sm ${
              isDark ? 'bg-amber-300' : 'bg-orange-600'
            }`}
          />
        </motion.span>
      </motion.button>
    )
  }

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileTap={{ scale: 0.88, rotate: -12 }}
      whileHover={{ scale: 1.06 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm transition-colors hover:border-orange-300 hover:text-orange-600 dark:hover:border-orange-800 dark:hover:text-orange-400"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'sun' : 'moon'}
          initial={shouldReduceMotion ? false : { rotate: -90, scale: 0.6, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={
            shouldReduceMotion
              ? undefined
              : { rotate: 90, scale: 0.6, opacity: 0 }
          }
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="inline-flex"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  )
}

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400'
      : 'text-slate-700 dark:text-slate-200 hover:bg-surface'
  }`

interface PressableProps {
  children: ReactNode
  className?: string
}

const Pressable = ({ children, className }: PressableProps) => (
  <motion.div
    whileTap={{ scale: 0.96 }}
    whileHover={{ y: -1 }}
    transition={{ type: 'spring', stiffness: 480, damping: 24 }}
    className={className}
  >
    {children}
  </motion.div>
)

interface DesktopNavLinkProps {
  to: string
  label: string
  end?: boolean
  count?: number
}

const DesktopNavLink = ({ to, label, end, count = 0 }: DesktopNavLinkProps) => {
  const shouldReduceMotion = useReducedMotion()

  return (
    <NavLink
      to={to}
      end={end}
      className="group relative inline-flex items-center rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:text-ink"
    >
      {({ isActive }) => (
        <>
          <span className={isActive ? 'text-orange-700 dark:text-orange-400' : undefined}>
            {label}
          </span>
          {count > 0 && (
            <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-rose-500 px-1 text-[10px] font-bold tabular-nums text-white shadow-sm">
              {count > 9 ? '9+' : count}
            </span>
          )}
          {isActive ? (
            <motion.span
              layoutId="desktopNavUnderline"
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 380, damping: 30 }
              }
              className="pointer-events-none absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 shadow-[0_2px_10px_rgba(194,65,12,0.5)]"
            />
          ) : (
            <span className="pointer-events-none absolute inset-x-3 -bottom-0.5 h-0.5 origin-left scale-x-0 rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 transition-transform duration-300 group-hover:scale-x-100" />
          )}
        </>
      )}
    </NavLink>
  )
}

const Navbar = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isDark } = useTheme()
  const user = useAppSelector((state) => state.auth.user)
  const [logoutRequest] = useLogoutMutation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const isShop = user?.role === 'shop'
  const cartCount = useAppSelector((state) =>
    state.cart.items.reduce((total, item) => total + item.quantity, 0),
  )
  const wishlistCount = user?.wishlist?.length || 0

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10)

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const { data: myMessages = [] } = useGetMyContactMessagesQuery(undefined, {
    skip: !user,
    pollingInterval: 10000,
    refetchOnFocus: true,
  })

  const unreadReplies = myMessages.filter(
    (contactMessage) =>
      Boolean(contactMessage.adminReply) && !contactMessage.replySeenByUser,
  ).length

  const closeMobileMenu = () => setIsMobileMenuOpen(false)

  const handleLogout = async () => {
    try {
      await logoutRequest().unwrap()
    } catch {
      // Even if the request fails, clear the client session below.
    }

    dispatch(logout())
    dispatch(apiSlice.util.resetApiState())
    closeMobileMenu()
    navigate('/')
  }

  const menuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserIcon size={14} />,
      label: <Link to="/profile">My Profile</Link>,
    },
    ...(user && !isShop
      ? [{ key: 'orders', label: <Link to="/orders">My Orders</Link> }]
      : []),
    ...(isShop
      ? [{ key: 'shop', label: <Link to="/shop">Shop Dashboard</Link> }]
      : []),
    ...(user?.role === 'admin'
      ? [{ key: 'admin', label: <Link to="/admin">Admin Dashboard</Link> }]
      : []),
    { type: 'divider' as const },
    {
      key: 'logout',
      danger: true,
      icon: <LogOut size={14} />,
      label: 'Logout',
    },
  ]

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      void handleLogout()
    }
  }

  return (
    <>
      <div className="animated-gradient relative overflow-hidden bg-gradient-to-r from-orange-600 via-rose-600 to-orange-600 px-4 py-1.5 text-center text-xs font-semibold tracking-wide text-white">
        <span className="relative z-10">
          Free Express Shipping on orders over $75 • New 2026 Collection Live
        </span>
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/10 blur-2xl" />
      </div>

      <motion.header
        initial={false}
        animate={{
          backgroundColor: isDark
            ? scrolled
              ? 'rgba(2, 6, 23, 0.82)'
              : 'rgba(2, 6, 23, 0.9)'
            : scrolled
              ? 'rgba(255, 255, 255, 0.74)'
              : 'rgba(255, 255, 255, 0.9)',
          boxShadow: isDark
            ? scrolled
              ? '0 18px 44px -34px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(251, 146, 60, 0.12)'
              : '0 1px 2px rgba(0, 0, 0, 0.4)'
            : scrolled
              ? '0 18px 44px -34px rgba(28, 25, 23, 0.55), 0 1px 0 rgba(194, 65, 12, 0.08)'
              : '0 1px 2px rgba(28, 25, 23, 0.04)',
        }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-colors duration-300 ${
          scrolled ? 'border-orange-100 dark:border-orange-900/60' : 'border-line/60'
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-orange-400/40 to-transparent" />

        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="group flex min-h-11 shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-ink"
          >
            <motion.span
              whileHover={{ rotate: -8, scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-600 via-amber-600 to-rose-600 text-white shadow-lg shadow-orange-500/35"
            >
              <Store size={18} />
            </motion.span>
            <span className="bg-gradient-to-r from-ink to-slate-600 bg-clip-text text-transparent dark:from-slate-100 dark:to-slate-300">
              ShopEase
            </span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            <DesktopNavLink to="/" label="Home" end />
            <DesktopNavLink
              to="/contact"
              label="Contact"
              count={unreadReplies}
            />
            {user && !isShop && (
              <DesktopNavLink to="/orders" label="My Orders" />
            )}
            {user?.role === 'user' && (
              <DesktopNavLink
                to="/profile?tab=wishlist"
                label="Wishlist"
                count={wishlistCount}
              />
            )}
            {user?.role === 'admin' && (
              <DesktopNavLink to="/admin" label="Admin Dashboard" />
            )}
            {user?.role === 'shop' && (
              <DesktopNavLink to="/shop" label="Shop Dashboard" />
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <div className="hidden md:inline-flex">
              <ThemeToggle />
            </div>

            {user && !isShop && (
              <Link to="/orders" aria-label="My orders" className="md:hidden">
                <Pressable>
                  <Button
                    type="text"
                    shape="circle"
                    icon={<Package size={20} />}
                    aria-label="My orders"
                    className="!h-11 !w-11"
                  />
                </Pressable>
              </Link>
            )}

            {!isShop && (
              <Link to="/cart" aria-label="Cart" className="group relative">
                <motion.span
                  whileTap={{ scale: 0.9 }}
                  whileHover={{ scale: 1.06 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-slate-700 dark:text-slate-200 transition-colors group-hover:bg-orange-50 dark:group-hover:bg-orange-950/40 group-hover:text-orange-700 dark:group-hover:text-orange-400"
                >
                  <ShoppingCart size={20} />
                </motion.span>

                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 1.35, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{
                        type: 'spring',
                        stiffness: 520,
                        damping: 16,
                      }}
                      className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-orange-600 to-rose-600 px-1 text-[10px] font-bold text-white shadow-lg shadow-orange-500/40"
                    >
                      {cartCount > 99 ? '99+' : cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            )}

            {user ? (
              <div className="hidden md:block">
                <Pressable>
                  <Dropdown
                    menu={{ items: menuItems, onClick: handleMenuClick }}
                    trigger={['click']}
                    placement="bottomRight"
                  >
                    <Button
                      icon={<UserIcon size={16} />}
                      className="!font-semibold"
                    >
                      <span className="hidden max-w-32 truncate sm:inline">
                        {user.name}
                      </span>
                    </Button>
                  </Dropdown>
                </Pressable>
              </div>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Pressable>
                  <Link to="/login">
                    <Button>Login</Button>
                  </Link>
                </Pressable>
                <Pressable>
                  <Link to="/register">
                    <Button type="primary">Register</Button>
                  </Link>
                </Pressable>
              </div>
            )}

            <Pressable className="md:hidden">
              <Button
                type="text"
                shape="circle"
                icon={<MenuIcon size={22} />}
                aria-label="Open navigation menu"
                className="!h-11 !w-11"
                onClick={() => setIsMobileMenuOpen(true)}
              />
            </Pressable>
          </div>
        </nav>
      </motion.header>

      <Drawer
        title={
          <span className="flex items-center gap-2 text-ink">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-600 to-amber-600 text-white">
              <Store size={16} />
            </span>
            ShopEase
          </span>
        }
        placement="right"
        size={300}
        open={isMobileMenuOpen}
        onClose={closeMobileMenu}
      >
        <nav className="flex flex-col gap-1">
          <NavLink to="/" className={mobileLinkClass} end onClick={closeMobileMenu}>
            <Home size={18} />
            Home
          </NavLink>

          <NavLink
            to="/contact"
            className={mobileLinkClass}
            onClick={closeMobileMenu}
          >
            <Mail size={18} />
            <span className="flex-1">Contact</span>
            {unreadReplies > 0 && (
              <Badge count={unreadReplies} size="small" />
            )}
          </NavLink>

          {!isShop && (
            <NavLink
              to="/cart"
              className={mobileLinkClass}
              onClick={closeMobileMenu}
            >
              <ShoppingCart size={18} />
              <span className="flex-1">Cart</span>
              {cartCount > 0 && (
                <Badge count={cartCount} size="small" color="#c2410c" />
              )}
            </NavLink>
          )}

          {user && !isShop && (
            <NavLink
              to="/orders"
              className={mobileLinkClass}
              onClick={closeMobileMenu}
            >
              <Package size={18} />
              My Orders
            </NavLink>
          )}

          {user?.role === 'user' && (
            <NavLink
              to="/profile?tab=wishlist"
              className={(args) => `${mobileLinkClass(args)} min-h-11`}
              onClick={closeMobileMenu}
            >
              <Heart size={18} />
              <span className="flex-1">Wishlist</span>
              {wishlistCount > 0 && (
                <Badge count={wishlistCount} size="small" color="#e11d48" />
              )}
            </NavLink>
          )}

          {user && (
            <NavLink
              to="/profile"
              className={mobileLinkClass}
              onClick={closeMobileMenu}
            >
              <UserIcon size={18} />
              My Profile
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={mobileLinkClass}
              onClick={closeMobileMenu}
            >
              <LayoutDashboard size={18} />
              Admin Dashboard
            </NavLink>
          )}

          {user?.role === 'shop' && (
            <NavLink
              to="/shop"
              className={mobileLinkClass}
              onClick={closeMobileMenu}
            >
              <Store size={18} />
              Shop Dashboard
            </NavLink>
          )}

          <div className="my-2 border-t border-line" />

          <ThemeToggle withLabel />

          <div className="my-2 border-t border-line" />

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 dark:text-red-400 transition-colors hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <LogOut size={18} />
              <span className="flex-1">Logout</span>
              <span className="max-w-28 truncate text-xs font-normal text-slate-400">
                {user.name}
              </span>
            </button>
          ) : (
            <>
              <NavLink
                to="/login"
                className={mobileLinkClass}
                onClick={closeMobileMenu}
              >
                <LogIn size={18} />
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={mobileLinkClass}
                onClick={closeMobileMenu}
              >
                <UserPlus size={18} />
                Register
              </NavLink>
            </>
          )}
        </nav>
      </Drawer>
    </>
  )
}

export default Navbar
