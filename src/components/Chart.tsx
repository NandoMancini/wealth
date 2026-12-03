import { useEffect, useId, useRef, useState } from 'react'
import { GREEN } from '../utils'

function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2
    const my = (pts[i][1] + pts[i + 1][1]) / 2
    d += ` Q${pts[i][0]},${pts[i][1]} ${mx},${my}`
  }
  const last = pts[pts.length - 1]
  return d + ` L${last[0]},${last[1]}`
}

interface Props {
  values: number[]
  color?: string
  height?: number
  /** show vertical fade fill under the line */
  fill?: boolean
  strokeWidth?: number
  padTop?: number
  padBottom?: number
  /** index while scrubbing, null when released */
  onScrub?: (idx: number | null) => void
}

export function LineChart({ values, color = GREEN, height = 220, fill = true, strokeWidth = 2, padTop = 16, padBottom = 16, onScrub }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(360)
  const [active, setActive] = useState<number | null>(null)
  const gid = useId().replace(/:/g, '')

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || 360))
    ro.observe(el)
    setW(el.clientWidth || 360)
    return () => ro.disconnect()
  }, [])

  const n = values.length
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const flat = max === min
  const x = (i: number) => (i / (n - 1)) * w
  const y = (v: number) => (flat ? height - padBottom : padTop + (1 - (v - min) / span) * (height - padTop - padBottom))
  const pts = values.map((v, i) => [x(i), y(v)] as [number, number])
  const line = smoothPath(pts)
  const area = `${line} L${w},${height} L0,${height} Z`

  const pick = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect()
    const i = Math.round(((clientX - r.left) / r.width) * (n - 1))
    const c = Math.max(0, Math.min(n - 1, i))
    setActive(c)
    onScrub?.(c)
  }
  const end = () => {
    setActive(null)
    onScrub?.(null)
  }

  return (
    <div
      ref={ref}
      className="chart"
      style={{ height, touchAction: onScrub ? 'pan-y' : undefined }}
      onPointerDown={onScrub ? (e) => (e.currentTarget.setPointerCapture(e.pointerId), pick(e.clientX)) : undefined}
      onPointerMove={onScrub ? (e) => (active !== null || e.pointerType === 'mouse') && pick(e.clientX) : undefined}
      onPointerUp={onScrub ? end : undefined}
      onPointerCancel={onScrub ? end : undefined}
      onPointerLeave={onScrub ? end : undefined}
    >
      <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} style={{ display: 'block' }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity=".22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {fill && <path d={area} fill={`url(#${gid})`} />}
        <path d={line} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {active !== null && (
          <g>
            <line x1={x(active)} x2={x(active)} y1={0} y2={height} stroke="#111" strokeOpacity=".25" strokeWidth="1" />
            <circle cx={x(active)} cy={y(values[active])} r="5.5" fill="#fff" stroke={color} strokeWidth="2.5" />
          </g>
        )}
      </svg>
    </div>
  )
}

export function Sparkline({ values, color = GREEN, height = 64 }: { values: number[]; color?: string; height?: number }) {
  return <LineChart values={values} color={color} height={height} strokeWidth={1.6} padTop={6} padBottom={2} />
}
