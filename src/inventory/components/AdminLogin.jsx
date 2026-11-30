import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react'
import '../inventory.css'
import { isAdminAuthenticated, loginAdmin, useNoIndexMeta } from '../lib/auth'

export default function AdminLogin() {
  useNoIndexMeta()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  if (isAdminAuthenticated()) {
    return <Navigate to="/zeyura-admin-portal" replace />
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const res = loginAdmin(email, password)
    if (!res.ok) {
      setError(res.error)
      return
    }
    navigate('/zeyura-admin-portal', { replace: true })
  }

  return (
    <section className="zinv-root" aria-label="Zeyura Admin Login">
      <div className="zinv-container">
        <div className="zinv-login-wrap">
          <div className="zinv-login-card">
            <div className="zinv-login-badge">
              <ShieldCheck size={16} />
              <span>Private Maison Portal</span>
            </div>

            <div className="zinv-kicker" style={{ textAlign: 'center', marginTop: '12px' }}>
              ZEYURA BY ANSHIKA
            </div>
            <h1 className="zinv-title" style={{ textAlign: 'center', fontSize: '34px' }}>
              Administrator Sign In
            </h1>
            <p
              className="zinv-subtitle"
              style={{ textAlign: 'center', marginBottom: '22px' }}
            >
              Restricted access to Jewellery Inventory, Barcode &amp; POS Billing.
            </p>

            {error && <div className="zinv-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="zinv-field" style={{ marginBottom: '14px' }}>
                <label className="zinv-label" htmlFor="zinv-admin-email">
                  Admin Email
                </label>
                <input
                  id="zinv-admin-email"
                  type="email"
                  className="zinv-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@zeyura.com"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="zinv-field" style={{ marginBottom: '18px' }}>
                <label className="zinv-label" htmlFor="zinv-admin-password">
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="zinv-admin-password"
                    type={showPassword ? 'text' : 'password'}
                    className="zinv-input"
                    style={{ paddingRight: '40px' }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--zinv-muted)',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="zinv-btn zinv-btn-gold"
                style={{ width: '100%', padding: '11px 16px' }}
              >
                <Lock size={15} />
                Access Inventory Portal
              </button>
            </form>

            <div className="zinv-login-hint">
              Configured via <code>VITE_ADMIN_EMAIL</code> &amp; <code>VITE_ADMIN_PASSWORD</code>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
