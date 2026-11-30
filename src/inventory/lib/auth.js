import { useEffect } from 'react'

export const ADMIN_SESSION_KEY = 'zeyura_admin_session'

/**
 * Fallback placeholder credentials used only when VITE_ADMIN_EMAIL / VITE_ADMIN_PASSWORD
 * are not set in `.env`. Configure real values in `.env` for production.
 */
export const FALLBACK_ADMIN_EMAIL = 'admin@zeyura.com'
export const FALLBACK_ADMIN_PASSWORD = 'ZeyuraAdmin@2026'

function getConfiguredCredentials() {
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {}
  const email = (env.VITE_ADMIN_EMAIL || FALLBACK_ADMIN_EMAIL).trim().toLowerCase()
  const password = env.VITE_ADMIN_PASSWORD || FALLBACK_ADMIN_PASSWORD
  return { email, password }
}

export function isAdminAuthenticated() {
  if (typeof sessionStorage === 'undefined') return false
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw)
    return Boolean(parsed && parsed.authenticated === true && parsed.email)
  } catch {
    return false
  }
}

export function getAdminSessionEmail() {
  if (typeof sessionStorage === 'undefined') return ''
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY)
    if (!raw) return ''
    return JSON.parse(raw)?.email || ''
  } catch {
    return ''
  }
}

export function loginAdmin(email, password) {
  const configured = getConfiguredCredentials()
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const rawPassword = String(password || '')

  if (!normalizedEmail || !rawPassword) {
    return { ok: false, error: 'Please enter both admin email and password.' }
  }

  if (normalizedEmail !== configured.email || rawPassword !== configured.password) {
    return { ok: false, error: 'Invalid administrator credentials.' }
  }

  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.setItem(
      ADMIN_SESSION_KEY,
      JSON.stringify({
        authenticated: true,
        email: configured.email,
        authenticatedAt: new Date().toISOString(),
      })
    )
  }

  return { ok: true }
}

export function logoutAdmin() {
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(ADMIN_SESSION_KEY)
  }
}

/**
 * Dynamically injects `<meta name="robots" content="noindex, nofollow" />` while
 * an admin route (login or portal) is active, and restores previous state on unmount.
 */
export function useNoIndexMeta() {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    let meta = document.querySelector('meta[name="robots"]')
    const existed = Boolean(meta)
    const prevContent = meta ? meta.getAttribute('content') : null

    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'robots')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', 'noindex, nofollow')

    return () => {
      if (!meta) return
      if (existed) {
        if (prevContent === null) meta.removeAttribute('content')
        else meta.setAttribute('content', prevContent)
      } else {
        meta.remove()
      }
    }
  }, [])
}
