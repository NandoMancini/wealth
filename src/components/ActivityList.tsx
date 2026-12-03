import { useState, type ReactElement } from 'react'
import type { ActivityItem, ActivityKind } from '../data'
import { Card, Coins, Swap, Trend, ArrowDown } from '../icons'
import { useStore } from '../store'
import { dayLabel, fmt, fullDate, signedMoney, timeLabel } from '../utils'
import { Sheet } from './ui'

const ICON: Record<ActivityKind, ReactElement> = {
  spend: <Card size={20} />,
  deposit: <ArrowDown size={20} />,
  buy: <Trend size={20} />,
  sell: <Trend size={20} />,
  transfer: <Swap size={20} />,
  dividend: <Coins size={20} />,
  interest: <Coins size={20} />,
}

export function amountText(a: ActivityItem, hide: boolean) {
  if (hide) return '••••'
  return a.kind === 'transfer' ? fmt(a.amount) : signedMoney(a.amount)
}

export function ActivityList({ items, limit }: { items: ActivityItem[]; limit?: number }) {
  const { s } = useStore()
  const [sel, setSel] = useState<ActivityItem | null>(null)
  const list = limit ? items.slice(0, limit) : items

  const groups: { label: string; rows: ActivityItem[] }[] = []
  for (const it of list) {
    const label = dayLabel(it.ts)
    const g = groups[groups.length - 1]
    if (g && g.label === label) g.rows.push(it)
    else groups.push({ label, rows: [it] })
  }

  return (
    <>
      {groups.map((g) => (
        <section key={g.label} className="act-group">
          <h3>{g.label}</h3>
          <div className="card flush">
            {g.rows.map((a) => (
              <button key={a.id} className="act-row" onClick={() => setSel(a)}>
                <span className={`act-ic ${a.kind}`}>{ICON[a.kind]}</span>
                <span className="row-main">
                  <b>{a.title}</b>
                  <small>{a.subtitle}</small>
                </span>
                <span className={`act-amt ${a.amount > 0 && a.kind !== 'transfer' ? 'pos' : ''}`}>{amountText(a, s.hide)}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <Sheet open={!!sel} onClose={() => setSel(null)} title="Transaction">
        {sel && (
          <div className="detail">
            <div className="detail-top">
              <span className={`act-ic big ${sel.kind}`}>{ICON[sel.kind]}</span>
              <h3>{sel.title}</h3>
              <div className="big sm">{amountText(sel, s.hide)}</div>
            </div>
            <dl>
              <dt>Status</dt>
              <dd>Completed</dd>
              <dt>Date</dt>
              <dd>
                {fullDate(sel.ts)}, {timeLabel(sel.ts)}
              </dd>
              <dt>Details</dt>
              <dd>{sel.subtitle}</dd>
              <dt>Reference</dt>
              <dd>WS-{sel.id.replace(/\D/g, '').slice(-8).padStart(8, '0')}</dd>
            </dl>
          </div>
        )}
      </Sheet>
    </>
  )
}
