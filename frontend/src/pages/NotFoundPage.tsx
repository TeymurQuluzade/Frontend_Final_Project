import { Button } from 'antd'
import { motion } from 'framer-motion'
import { Compass, Home } from 'lucide-react'
import { Link } from 'react-router-dom'

const NotFoundPage = () => (
  <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden rounded-3xl border border-line bg-surface px-4 py-16">
    <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-orange-200/40 blur-3xl" />
    <div className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-rose-200/40 blur-3xl" />

    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative max-w-xl text-center"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-rose-500 text-white shadow-xl shadow-orange-500/25"
      >
        <Compass size={30} />
      </motion.div>

      <motion.p
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.08, duration: 0.45 }}
        className="text-gradient mt-6 text-7xl font-black tracking-tighter sm:text-8xl"
      >
        404
      </motion.p>

      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16, duration: 0.4 }}
        className="mt-2 text-2xl font-bold tracking-tight text-ink"
      >
        This page drifted off the map
      </motion.h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        The link may be broken or the page may have moved. Let&apos;s get you
        back to the good stuff.
      </p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.24, duration: 0.4 }}
        className="mt-6"
      >
        <Link to="/">
          <Button
            type="primary"
            size="large"
            icon={<Home size={17} />}
            className="!h-12 !rounded-xl !font-bold !shadow-lg !shadow-orange-500/25"
          >
            Back to home
          </Button>
        </Link>
      </motion.div>
    </motion.div>
  </div>
)

export default NotFoundPage
