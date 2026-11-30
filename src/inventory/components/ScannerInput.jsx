import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Keyboard, ScanLine } from 'lucide-react'

/**
 * Dual-mode Barcode/QR Scanner:
 * 1. USB / Bluetooth Keyboard-Wedge Scanner (Enter-terminated input + optional global capture)
 * 2. Live Device Camera Scanner using native BarcodeDetector API (Chrome/Edge/Android)
 * 3. Quick-pick SKU selector for instant testing without hardware
 */
export default function ScannerInput({
  onScan,
  items = [],
  placeholder = 'Scan barcode / QR or type SKU and press Enter…',
  buttonLabel = 'Lookup SKU',
  enableGlobalWedge = true,
}) {
  const [inputValue, setInputValue] = useState('')
  const [wedgeActive, setWedgeActive] = useState(enableGlobalWedge)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [lastScanned, setLastScanned] = useState('')

  const inputRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const lastScanTimeRef = useRef(0)

  const submitCode = (raw) => {
    const cleaned = String(raw || '').trim()
    if (!cleaned) return
    // If QR payload has pipe delimiters (e.g., SKU|...), extract SKU first
    const sku = cleaned.includes('|') ? cleaned.split('|')[0].trim() : cleaned
    setLastScanned(sku)
    onScan(sku)
    setInputValue('')
  }

  // Global USB barcode scanner keyboard-wedge listener
  useEffect(() => {
    if (!wedgeActive) return
    let buffer = ''
    let lastKeyTime = 0

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return

      const now = Date.now()
      if (now - lastKeyTime > 120) {
        buffer = ''
      }
      lastKeyTime = now

      if (e.key === 'Enter' && buffer.length >= 4) {
        e.preventDefault()
        submitCode(buffer)
        buffer = ''
      } else if (e.key.length === 1) {
        buffer += e.key
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [wedgeActive, onScan])

  // Camera lifecycle
  useEffect(() => {
    if (!cameraOpen) return

    let cancelled = false

    async function startCamera() {
      setCameraError('')
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API is not available in this browser context (requires HTTPS or localhost).')
        return
      }

      const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window
      if (!hasDetector) {
        setCameraError(
          'Live camera decoding requires Chrome/Edge/Android BarcodeDetector support. Use USB scanner or SKU entry above.'
        )
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }

        const detector = new window.BarcodeDetector({
          formats: ['code_128', 'qr_code', 'ean_13', 'code_39', 'data_matrix'],
        })

        const scanLoop = async () => {
          if (cancelled || !videoRef.current) return
          try {
            if (videoRef.current.readyState >= 2) {
              const barcodes = await detector.detect(videoRef.current)
              if (barcodes.length > 0) {
                const now = Date.now()
                if (now - lastScanTimeRef.current > 1200) {
                  lastScanTimeRef.current = now
                  submitCode(barcodes[0].rawValue)
                }
              }
            }
          } catch {
            // Ignore transient frame decode errors
          }
          rafRef.current = requestAnimationFrame(scanLoop)
        }
        rafRef.current = requestAnimationFrame(scanLoop)
      } catch (err) {
        setCameraError(err?.message || 'Unable to access camera. Check browser permissions.')
      }
    }

    startCamera()

    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
    }
  }, [cameraOpen])

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submitCode(inputValue)
        }}
        style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}
      >
        <div className="zinv-search-wrap" style={{ flex: '1 1 240px' }}>
          <ScanLine size={16} className="zinv-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="zinv-input zinv-mono"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder}
            aria-label="Barcode or SKU input"
          />
        </div>

        <button type="submit" className="zinv-btn zinv-btn-primary">
          {buttonLabel}
        </button>

        <button
          type="button"
          className={`zinv-btn ${cameraOpen ? 'zinv-btn-danger' : 'zinv-btn-outline'}`}
          onClick={() => setCameraOpen((v) => !v)}
        >
          {cameraOpen ? <CameraOff size={15} /> : <Camera size={15} />}
          {cameraOpen ? 'Stop Camera' : 'Camera Scan'}
        </button>

        <button
          type="button"
          className={`zinv-btn zinv-btn-sm ${wedgeActive ? 'zinv-btn-gold' : 'zinv-btn-outline'}`}
          onClick={() => setWedgeActive((v) => !v)}
          title="When active, USB barcode scanners work anywhere on this tab without clicking the input box"
        >
          <Keyboard size={14} />
          USB Wedge: {wedgeActive ? 'ON' : 'OFF'}
        </button>
      </form>

      {items.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginTop: '10px' }}>
          <span style={{ fontSize: '12px', color: 'var(--zinv-muted)' }}>Quick-pick SKU:</span>
          <select
            className="zinv-select zinv-select-inline"
            value=""
            onChange={(e) => {
              if (e.target.value) submitCode(e.target.value)
            }}
            aria-label="Quick pick SKU"
          >
            <option value="">Select an item to simulate scan…</option>
            {items.map((item) => (
              <option key={item.id} value={item.sku}>
                {item.sku} — {item.name} ({item.status})
              </option>
            ))}
          </select>
          {lastScanned && (
            <span style={{ fontSize: '12px', color: 'var(--zinv-muted)' }}>
              Last scanned: <strong className="zinv-mono">{lastScanned}</strong>
            </span>
          )}
        </div>
      )}

      {cameraOpen && (
        <div>
          {cameraError ? (
            <div className="zinv-error" style={{ marginTop: '10px' }}>
              {cameraError}
            </div>
          ) : (
            <div className="zinv-camera-box">
              <video ref={videoRef} muted playsInline />
              <div className="zinv-camera-reticle" />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
