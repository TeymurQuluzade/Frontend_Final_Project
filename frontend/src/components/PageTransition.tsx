import { motion, useScroll, useSpring } from 'framer-motion'
import type { ReactNode } from 'react'

interface PageTransitionProps {
  children: ReactNode
}

const PageTransition = ({ children }: PageTransitionProps) => {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  })

  return (
    <>
      <motion.div
        aria-hidden
        className="fixed inset-x-0 top-0 z-[120] h-[3px] origin-left bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 shadow-[0_0_18px_rgba(139,92,246,0.75)]"
        style={{ scaleX }}
      />
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      >
        {children}
      </motion.div>
    </>
  )
}

export default PageTransition
