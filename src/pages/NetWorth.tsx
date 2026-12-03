import { useNavigate } from 'react-router-dom'
import { TopBar } from '../components/ui'
import { ValueChart } from '../components/ValueChart'
import { ACCOUNTS } from '../data'
import { Chevron } from '../icons'
import { investTotal, netWorth, spendTotal, sumWallets, useStore } from '../store'

export default function NetWorth() {
  const nav = useNavigate()
  const { s, money } = useStore()
  const total = netWorth(s)
  const parts = ACCOUNTS.filter((a) => s.opened[a.id]).map((a) => ({ a, v: sumWallets(s, a.wallets.map((w) => w.id)) }))
  const colors = ['#1d1d1b', '#6b9a78', '#b8b5ad', '#d9d6cf']
  return (
    <div>
      <TopBar title="Net worth" onBack right={<span style={{ width: 40 }} />} />
      <ValueChart id="networth" value={total} height={210} eye />
      <div className="pad">
        <div className="section-head">
          <h2>Breakdown</h2>
        </div>
        <div className="card">
          <div className="bar">
            {parts
              .filter((p) => p.v > 0)
              .map((p, i) => (
                <i key={p.a.id} style={{ flex: p.v, background: colors[i % colors.length] }} />
              ))}
          </div>
          <div className="legend">
            <div>
              <small>Invest</small>
              <b>{money(investTotal(s))}</b>
            </div>
            <div>
              <small>Spend &amp; Save</small>
              <b>{money(spendTotal(s))}</b>
            </div>
          </div>
        </div>
        <div className="stack" style={{ marginTop: 12 }}>
          {parts.map((p, i) => (
            <button key={p.a.id} className="card account row-link" onClick={() => nav(`/account/${p.a.wallets[0].id}`)}>
              <i className="swatch" style={{ background: colors[i % colors.length] }} />
              <span className="row-main">
                <b>{p.a.name}</b>
                <small>{total ? `${((p.v / total) * 100).toFixed(1)}% of net worth` : '—'}</small>
              </span>
              <span className="acc-amt">{money(p.v)}</span>
              <Chevron size={18} className="muted-icon" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
