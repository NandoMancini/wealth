const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol' })

export const fmt = (n: number) => money.format(Math.abs(n) < 0.005 ? 0 : n)

export const signedMoney = (n: number) => `${n < 0 ? '−' : '+'}${fmt(Math.abs(n))}`

export const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}%`

export const changeOf = (series: number[]) => {
  const a = series[0]
  const b = series[series.length - 1]
  return { abs: b - a, pct: a ? ((b - a) / a) * 100 : 0 }
}

export const GREEN = '#2f9455'
export const RED = '#d4483f'
export const trendColor = (n: number) => (n < 0 ? RED : GREEN)

export function dayLabel(ts: number): string {
  const d = new Date(ts)
  const today = new Date()
  const y = new Date()
  y.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === y.toDateString()) return 'Yesterday'
  return d.toLocaleDateString('en-CA', { weekday: 'long', month: 'short', day: 'numeric' })
}

export const timeLabel = (ts: number) => new Date(ts).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })

export const fullDate = (ts: number) =>
  new Date(ts).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })
