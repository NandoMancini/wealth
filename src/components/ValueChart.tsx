import { useMemo, useState } from 'react'
import { makeSeries, seriesDate, type Range } from '../data'
import { Eye, EyeOff } from '../icons'
import { useStore } from '../store'
import { changeOf, fmt, trendColor } from '../utils'
import { LineChart } from './Chart'
import { Change, RangeTabs, rangeLabel } from './ui'
import { ChartSettingsSheet } from './Sheets'

interface Props {
  id: string
  value: number
  height?: number
  /** show the hide-balances eye next to the headline */
  eye?: boolean
  /** private balances are masked unless `plain` */
  plain?: boolean
  vol?: number
  defaultRange?: Range
  align?: 'center' | 'left'
  gear?: boolean
  /** forces the 1D range to match a known day change (in %) */
  dayChangePct?: number
}

export function ValueChart({ id, value, height = 240, eye, plain, vol, defaultRange = '1M', align = 'center', gear = true, dayChangePct }: Props) {
  const { s, money, toggleHide } = useStore()
  const [range, setRange] = useState<Range>(defaultRange)
  const [idx, setIdx] = useState<number | null>(null)
  const [settings, setSettings] = useState(false)
  const series = useMemo(() => makeSeries(id, range, value, vol, range === '1D' && dayChangePct !== undefined ? dayChangePct / 100 : undefined), [id, range, value, vol, dayChangePct])
  const shown = idx === null ? value : series[idx]
  const ch = idx === null ? changeOf(series) : { abs: series[idx] - series[0], pct: series[0] ? ((series[idx] - series[0]) / series[0]) * 100 : 0 }
  const fmtVal = plain ? fmt : money
  const color = trendColor(changeOf(series).abs)

  return (
    <>
      <div className={align === 'center' ? 'hero' : 'hero left'}>
        <div className="hero-amount">
          <span className="big">{fmtVal(shown)}</span>
          {eye && idx === null && (
            <button className="icon-btn" onClick={toggleHide} aria-label={s.hide ? 'Show balances' : 'Hide balances'}>
              {s.hide ? <Eye size={20} /> : <EyeOff size={20} />}
            </button>
          )}
        </div>
        <div className="hero-sub">
          {idx === null ? <Change abs={ch.abs} pctVal={ch.pct} label={rangeLabel(range)} /> : <span>{seriesDate(range, idx, series.length)}</span>}
        </div>
      </div>
      <LineChart values={series} color={color} height={height} onScrub={setIdx} />
      <RangeTabs value={range} onChange={setRange} onGear={gear ? () => setSettings(true) : undefined} />
      <ChartSettingsSheet open={settings} onClose={() => setSettings(false)} />
    </>
  )
}
