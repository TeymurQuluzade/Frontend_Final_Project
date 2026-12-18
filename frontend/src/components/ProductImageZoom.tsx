import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Package, Sparkles, X, ZoomIn } from 'lucide-react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface ProductImageZoomProps {
  src: string
  alt: string
  category: string
  stock: number
}

const ProductImageZoom = ({
  src,
  alt,
  category,
  stock,
}: ProductImageZoomProps) => {
  const [isHovering, setIsHovering] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [lightboxZoom, setLightboxZoom] = useState(1)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const inStock = stock > 0

  useEffect(() => {
    if (!isLightboxOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLightboxOpen(false)
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    const frame = window.requestAnimationFrame(() =>
      closeButtonRef.current?.focus(),
    )

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      window.cancelAnimationFrame(frame)
    }
  }, [isLightboxOpen])

  const handleMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100

    setOrigin(
      `${Math.max(0, Math.min(100, x))}% ${Math.max(0, Math.min(100, y))}%`,
    )
  }

  const openLightbox = () => {
    setLightboxZoom(1)
    setIsLightboxOpen(true)
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        aria-label={`Open fullscreen preview of ${alt}`}
        onClick={openLightbox}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openLightbox()
          }
        }}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => {
          setIsHovering(false)
          setOrigin('50% 50%')
        }}
        onMouseMove={handleMouseMove}
        className="group relative cursor-zoom-in overflow-hidden rounded-2xl border border-[#e7e2da]/80 bg-[#f3efe8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f3efe8]">
          <img
            src={src}
            alt={alt}
            className="h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform"
            style={{
              transformOrigin: origin,
              transform: isHovering ? 'scale(2.15)' : 'scale(1)',
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1c1917]/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </div>

        <div className="pointer-events-none absolute left-4 top-4 flex flex-col items-start gap-2">
          <motion.span
            animate={shouldReduceMotion ? { y: 0 } : { y: [0, -4, 0] }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 4, repeat: Infinity, ease: 'easeInOut' }
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-orange-600/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-lg backdrop-blur"
          >
            <Sparkles size={12} />
            {category}
          </motion.span>

          <motion.span
            animate={shouldReduceMotion ? { y: 0 } : { y: [0, 4, 0] }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 5, repeat: Infinity, ease: 'easeInOut' }
            }
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-white shadow-lg backdrop-blur ${
              inStock ? 'bg-emerald-600/85' : 'bg-rose-600/85'
            }`}
          >
            {inStock ? <Check size={12} /> : <Package size={12} />}
            {inStock
              ? stock <= 3
                ? `Only ${stock} left`
                : 'In stock'
              : 'Out of stock'}
          </motion.span>
        </div>

        <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#1c1917]/55 px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg backdrop-blur">
          <ZoomIn size={12} />
          <span className="hidden sm:inline">
            Hover to zoom • Click to expand
          </span>
          <span className="sm:hidden">Tap to expand</span>
        </span>
      </div>

      {createPortal(
        <AnimatePresence>
          {isLightboxOpen && (
            <motion.div
              key="product-lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={`Fullscreen preview of ${alt}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              onClick={() => setIsLightboxOpen(false)}
              className="fixed inset-0 z-[9999] flex flex-col bg-[#1c1917]/90 backdrop-blur-md"
            >
              <div
                className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6"
                onClick={(event) => event.stopPropagation()}
              >
                <p className="min-w-0 truncate text-sm font-semibold text-white sm:text-base">
                  {alt}
                </p>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxZoom((zoom) => (zoom === 1 ? 2 : 1))
                    }
                    aria-label={
                      lightboxZoom === 1
                        ? 'Zoom in to 2x'
                        : 'Zoom out to 1x'
                    }
                    className="inline-flex h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    {lightboxZoom}x
                  </button>

                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={() => setIsLightboxOpen(false)}
                    aria-label="Close image preview"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div
                className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8"
                onClick={(event) => event.stopPropagation()}
              >
                <motion.img
                  key={lightboxZoom}
                  src={src}
                  alt={alt}
                  onClick={() =>
                    setLightboxZoom((zoom) => (zoom === 1 ? 2 : 1))
                  }
                  initial={{ opacity: 0.65, scale: 0.98 }}
                  animate={{
                    opacity: 1,
                    scale: lightboxZoom === 2 ? 2 : 1,
                  }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="max-h-full max-w-full cursor-zoom-in rounded-2xl object-contain shadow-2xl"
                />
              </div>

              <p
                className="px-4 pb-5 text-center text-xs text-slate-400 sm:px-6"
                onClick={(event) => event.stopPropagation()}
              >
                Press Escape to close · Click the image to toggle 1x / 2x
              </p>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}

export default ProductImageZoom
