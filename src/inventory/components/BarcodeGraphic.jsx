import { useMemo } from 'react'
import { encodeCode128 } from '../lib/code128'
import { encodeQRCode } from '../lib/qrcode'

export function Code128Svg({ value, height = 38, barWidth = 1.4, showText = false }) {
  const encoded = useMemo(() => encodeCode128(value), [value])
  if (!encoded.totalModules) return null

  const quietZone = 8
  const totalWidth = (encoded.totalModules + quietZone * 2) * barWidth

  return (
    <svg
      viewBox={`0 0 ${totalWidth} ${height + (showText ? 14 : 0)}`}
      style={{ width: '100%', maxWidth: `${Math.max(150, totalWidth)}px`, height: 'auto', display: 'block' }}
      role="img"
      aria-label={`Code 128 barcode for ${encoded.text}`}
    >
      <rect x="0" y="0" width={totalWidth} height={height + (showText ? 14 : 0)} fill="#ffffff" />
      {encoded.bars.map((bar, idx) => (
        <rect
          key={idx}
          x={(bar.x + quietZone) * barWidth}
          y={2}
          width={bar.w * barWidth}
          height={height - 4}
          fill="#111111"
        />
      ))}
      {showText && (
        <text
          x={totalWidth / 2}
          y={height + 10}
          textAnchor="middle"
          fontSize="9"
          fontFamily="ui-monospace, monospace"
          fill="#111111"
        >
          {encoded.text}
        </text>
      )}
    </svg>
  )
}

export function QrCodeSvg({ value, size = 56 }) {
  const qr = useMemo(() => encodeQRCode(value), [value])
  if (!qr.size) return null

  const quiet = 2
  const total = qr.size + quiet * 2

  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      style={{ display: 'block', shapeRendering: 'crispEdges', flexShrink: 0 }}
      role="img"
      aria-label={`QR code for ${value}`}
    >
      <rect x="0" y="0" width={total} height={total} fill="#ffffff" />
      {qr.modules.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1} height={1} fill="#111111" /> : null
        )
      )}
    </svg>
  )
}

/**
 * Compact print-ready jewellery label/tag layout showing SKU, Purity, and Net Weight.
 */
export function JewelleryTagCard({
  item,
  format = 'dual', // 'code128' | 'qr' | 'dual'
  compact = true,
  showProductName = true,
  shopName = 'ZEYURA',
}) {
  const qrPayload = item.sku

  return (
    <div className={`zinv-tag-card ${compact ? 'is-compact' : ''}`}>
      <div className="zinv-tag-head">
        <span>{shopName}</span>
        <span>
          {item.metalType} · <strong>{item.purity}</strong>
        </span>
      </div>

      {showProductName && (
        <div
          style={{
            fontSize: compact ? '11px' : '12.5px',
            fontWeight: 500,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={item.name}
        >
          {item.name}
        </div>
      )}

      <div className="zinv-tag-metrics">
        <span>
          Purity: <strong>{item.purity}</strong>
        </span>
        <span>
          Net Wt: <strong>{Number(item.netWeight).toFixed(2)}g</strong>
        </span>
        {!compact && (
          <span>
            Gross: <strong>{Number(item.grossWeight).toFixed(2)}g</strong>
          </span>
        )}
      </div>

      <div className="zinv-tag-codes">
        {(format === 'code128' || format === 'dual') && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <Code128Svg value={item.sku} height={compact ? 30 : 38} barWidth={1.3} />
          </div>
        )}
        {(format === 'qr' || format === 'dual') && (
          <QrCodeSvg value={qrPayload} size={compact ? 42 : 54} />
        )}
      </div>

      <div className="zinv-tag-sku">{item.sku}</div>
    </div>
  )
}
