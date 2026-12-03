import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AddAccountSheet, OpenAccountSheet } from '../components/Sheets'
import { Sparkline } from '../components/Chart'
import { TopBar } from '../components/ui'
import { ACCOUNTS, makeSeries, type AccountId } from '../data'
import { ArrowUp, Check, Chevron, Eye, EyeOff, Pencil, Plus } from '../icons'
import { investTotal, netWorth, sumWallets, useStore, walletValue } from '../store'
import { changeOf, fmt, pct, trendColor } from '../utils'

export default function Home() {
  const nav = useNavigate()
  const { s, money, toggleHide } = useStore()
  const [expanded, setExpanded] = useState<AccountId | null>('tfsa')
  const [order, setOrder] = useState<AccountId[]>(ACCOUNTS.map((a) => a.id))
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [opening, setOpening] = useState<AccountId | null>(null)

  const invest = investTotal(s)
  const investSeries = useMemo(() => makeSeries('invest', '1M', invest), [invest])
  const investChange = changeOf(investSeries)

  const { spent, spendSeries } = useMemo(() => {
    const start = new Date()
    start.setDate(1)
    start.setHours(0, 0, 0, 0)
    const items = s.activity.filter((a) => a.kind === 'spend' && a.ts >= +start)
    const days = Math.max(2, new Date().getDate())
    const series = Array.from({ length: days }, (_, d) => {
      const end = +start + (d + 1) * 864e5
      return -items.filter((a) => a.ts < end).reduce((t, a) => t + a.amount, 0)
    })
    return { spent: series[series.length - 1], spendSeries: series }
  }, [s.activity])

  const month = new Date().toLocaleDateString('en-CA', { month: 'short' })
  const spendWallets = ACCOUNTS.filter((a) => a.group === 'spend' && s.opened[a.id]).flatMap((a) => a.wallets.map((w) => w.id))
  const spendBal = sumWallets(s, spendWallets)

  const move = (id: AccountId, dir: -1 | 1) =>
    setOrder((o) => {
      const i = o.indexOf(id)
      const j = i + dir
      if (j < 0 || j >= o.length) return o
      const n = [...o]
      ;[n[i], n[j]] = [n[j], n[i]]
      return n
    })

  return (
    <div className="home-bg">
      <TopBar title="Home" />

      <section className="hero">
        <div className="hero-amount">
          <span className="big">{money(netWorth(s))}</span>
          <button className="icon-btn" onClick={toggleHide} aria-label={s.hide ? 'Show balances' : 'Hide balances'}>
            {s.hide ? <Eye size={20} /> : <EyeOff size={20} />}
          </button>
        </div>
        <button className="hero-sub link" onClick={() => nav('/networth')}>
          Net worth <Chevron size={15} />
        </button>
      </section>

      <div className="pad">
        <div className="two-cards">
          <button className="card tile" onClick={() => nav('/activity')}>
            <small>Spend &amp; Save</small>
            <b>{money(spendBal)}</b>
            <div className="spark">
              <Sparkline values={spendSeries} color="#b4b4b1" height={56} />
            </div>
            <small className="foot">{s.hide ? '••••' : fmt(spent)} spent in {month}</small>
          </button>
          <button className="card tile" onClick={() => nav('/invest')}>
            <small>Invest</small>
            <b>{money(invest)}</b>
            <div className="spark">
              <Sparkline values={investSeries} color={trendColor(investChange.abs)} height={56} />
            </div>
            <small className="foot">{pct(investChange.pct)} past month</small>
          </button>
        </div>

        <div className="section-head">
          <h2>Accounts</h2>
          <div className="head-actions">
            <button className="round-btn small light" onClick={() => setEditing((e) => !e)} aria-label={editing ? 'Done editing' : 'Edit accounts'}>
              {editing ? <Check size={16} /> : <Pencil size={16} />}
            </button>
            <button className="round-btn small dark" onClick={() => setAdding(true)} aria-label="Open an account">
              <Plus size={18} />
            </button>
          </div>
        </div>

        <div className="stack">
          {order.map((id, idx) => {
            const acc = ACCOUNTS.find((a) => a.id === id)!
            const opened = s.opened[id]
            const total = sumWallets(s, acc.wallets.map((w) => w.id))
            const multi = acc.wallets.length > 1
            const open = expanded === id
            if (!opened)
              return (
                <button key={id} className="card account ghost" onClick={() => setOpening(id)}>
                  <span className="row-main">
                    <b>{acc.name}</b>
                    <small>{acc.blurb}</small>
                  </span>
                  <span className="plus-ring">
                    <Plus size={16} />
                  </span>
                </button>
              )
            return (
              <div key={id} className="card account">
                <div className="account-head">
                  <button
                    className="account-main"
                    onClick={() => (editing ? undefined : multi ? setExpanded(open ? null : id) : nav(`/account/${acc.wallets[0].id}`))}
                  >
                    <span className="acc-name">{acc.name}</span>
                    <span className="acc-amt">{money(total)}</span>
                  </button>
                  {editing ? (
                    <span className="reorder">
                      <button className="round-btn small light" disabled={idx === 0} onClick={() => move(id, -1)} aria-label="Move up">
                        <ArrowUp size={14} />
                      </button>
                    </span>
                  ) : multi ? (
                    <button className="round-btn small light" onClick={() => setExpanded(open ? null : id)} aria-label={open ? 'Collapse' : 'Expand'}>
                      <Chevron size={16} dir={open ? 'up' : 'down'} />
                    </button>
                  ) : null}
                </div>
                {multi && open && !editing && (
                  <div className="sub-rows">
                    {acc.wallets.map((w) => (
                      <button key={w.id} className="sub-row" onClick={() => nav(`/account/${w.id}`)}>
                        <span>{w.name}</span>
                        <span>{money(walletValue(s, w.id))}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <AddAccountSheet open={adding} onClose={() => setAdding(false)} onPick={setOpening} />
      <OpenAccountSheet id={opening} onClose={() => setOpening(null)} />
    </div>
  )
}
