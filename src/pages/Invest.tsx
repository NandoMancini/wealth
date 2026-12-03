import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AddAccountSheet, OpenAccountSheet } from '../components/Sheets'
import { TopBar } from '../components/ui'
import { ValueChart } from '../components/ValueChart'
import { ACCOUNTS, makeSeries, type AccountId, type Product } from '../data'
import { Chevron, Close, Plus } from '../icons'
import { openWallets, sumWallets, useStore } from '../store'
import { changeOf, pct } from '../utils'

export default function Invest() {
  const nav = useNavigate()
  const { s, money, dismissNews } = useStore()
  const [filter, setFilter] = useState<Product | null>(null)
  const [opening, setOpening] = useState<AccountId | null>(null)
  const [adding, setAdding] = useState(false)

  const wallets = openWallets(s, 'invest')
  const trading = wallets.filter((w) => w.product === 'trading').map((w) => w.id)
  const portfolios = wallets.filter((w) => w.product === 'portfolio').map((w) => w.id)
  const tradingVal = sumWallets(s, trading)
  const portVal = sumWallets(s, portfolios)
  const shown = filter === 'trading' ? trading : filter === 'portfolio' ? portfolios : wallets.map((w) => w.id)
  const total = sumWallets(s, shown)

  const tChange = useMemo(() => changeOf(makeSeries('trading', '1M', tradingVal)), [tradingVal])
  const pChange = useMemo(() => changeOf(makeSeries('portfolio', '1M', portVal)), [portVal])
  const unopened = ACCOUNTS.filter((a) => a.group === 'invest' && !s.opened[a.id])

  return (
    <div>
      <TopBar title="Invest" />
      <ValueChart id={`invest-${filter}`} value={total} height={230} eye />

      <div className="pad">
        {!s.newsDismissed && (
          <div className="card news">
            <div>
              <b>Year-end tip: check your TFSA room</b>
              <small>Contribution room resets on Jan 1. Top up before it does.</small>
            </div>
            <button className="icon-btn" onClick={dismissNews} aria-label="Dismiss">
              <Close size={18} />
            </button>
          </div>
        )}

        <div className="two-cards">
          <button className={`card tile ${filter === 'trading' ? 'selected' : ''}`} onClick={() => setFilter(filter === 'trading' ? null : 'trading')}>
            <small>Trading</small>
            <b>{money(tradingVal)}</b>
            <small className="foot">{pct(tChange.pct)} past month</small>
          </button>
          <button className={`card tile ${filter === 'portfolio' ? 'selected' : ''}`} onClick={() => setFilter(filter === 'portfolio' ? null : 'portfolio')}>
            <small>Portfolios</small>
            <b>{money(portVal)}</b>
            <small className="foot">{pct(pChange.pct)} past month</small>
          </button>
        </div>

        <div className="section-head">
          <h2>Accounts</h2>
        </div>
        <div className="stack">
          {wallets
            .filter((w) => !filter || w.product === filter)
            .map((w) => (
              <button key={w.id} className="card account row-link" onClick={() => nav(`/account/${w.id}`)}>
                <span className="row-main">
                  <b>{ACCOUNTS.find((a) => a.id === w.accountId)!.name}</b>
                  <small>{w.sub}</small>
                </span>
                <span className="acc-amt">{money(sumWallets(s, [w.id]))}</span>
                <Chevron size={18} className="muted-icon" />
              </button>
            ))}
          {!filter &&
            unopened.map((a) => (
              <button key={a.id} className="card account ghost" onClick={() => setOpening(a.id)}>
                <span className="row-main">
                  <b>{a.name}</b>
                  <small>{a.blurb}</small>
                </span>
                <span className="plus-ring">
                  <Plus size={16} />
                </span>
              </button>
            ))}
        </div>
        <button className="link-btn" onClick={() => setAdding(true)}>
          <Plus size={16} /> Open another account
        </button>
      </div>

      <AddAccountSheet open={adding} onClose={() => setAdding(false)} onPick={setOpening} />
      <OpenAccountSheet id={opening} onClose={() => setOpening(null)} />
    </div>
  )
}
