import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import './LaunchingSoonModal.css'

/**
 * Standalone, self-contained "Launching Soon" overlay modal for the landing page.
 * Closes via the top-right 'X' button, clicking the dark backdrop, or pressing Escape.
 */
export default function LaunchingSoonModal() {
  const [open, setOpen] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.location.pathname === '/'
  })

  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="zlsm-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Launching Soon"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="zlsm-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="zlsm-close"
              onClick={() => setOpen(false)}
              aria-label="Close launching soon popup"
            />

            <img
              src="/images/launching-soon-zeyura.jpg"
              alt="Zeyura by Anshika — Get Ready, Launching Soon. Stay Tuned!"
              className="zlsm-image"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
