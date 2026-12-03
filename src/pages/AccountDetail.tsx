import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ActivityList } from '../components/ActivityList'
import { StockLogo, TopBar } from '../components/ui'
import { ValueChart } from '../components/ValueChart'
import { ACCOUNTS, STOCK_MAP, WALLETS, type WalletId } from '../data'
import { ArrowDown, Search, Swap } from '../icons'
import { useStore, walletValue } from '../store'
import { pct, trendColor } from '../utils'

export default function AccountDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { s, money } = useStore()
  const w = WALLETS[id as WalletId]
  if (!w || !s.opened[w.accountId]) return <Navigate to="/" replace />

  const acc = ACCOUNTS.find((a) => a.id === w.accountId)!
  const title = w.product === 'portfolio' ? 'Automated portfolio' : w.product === 'trading' ? `${acc.name} · Trading` : acc.name
  const holdings = w.id === 'tfsa-trading' ? Object.entries(s.holdings).map(([sym, shares]) => ({ stock: STOCK_MAP[sym], shares })).filter((h) => h.stock) : []
  holdings.sort((a, b) => b.shares * b.stock.price - a.shares * a.stock.price)
  const items = s.activity.filter((a) => a.wallets.includes(w.id)).sort((a, b) => b.ts - a.ts)

  return (
    <div>
      <TopBar title={title} onBack right={<span style={{ width: 40 }} />} />
      <ValueChart id={w.id} value={walletValue(s, w.id)} height={200} eye vol={w.product === 'cash' ? 0.002 : 0.012} />

      <div className="pad">
        <div className="actions">
          <button onClick={() => nav(`/move?from=external&to=${w.id}`)}>
            <span className="round-btn light">
              <ArrowDown size={20} />
            </span>
            Add money
          </button>
          <button onClick={() => nav(`/move?from=${w.id}`)}>
            <span className="round-btn light">
              <Swap size={20} />
            </span>
            Transfer
          </button>
          {w.product === 'trading' && (
            <button onClick={() => nav('/discover')}>
              <span className="round-btn light">
                <Search size={20} />
              </span>
              Trade
            </button>
          )}
        </div>

        {w.product !== 'cash' && (
          <>
            <div className="section-head">
              <h2>Holdings</h2>
            </div>
            <div className="card flush">
              {w.product === 'trading' && (
                <div className="act-row static">
                  <span className="act-ic spend">$</span>
                  <span className="row-main">
                    <b>Cash</b>
                    <small>Ready to invest</small>
                  </span>
                  <span className="act-amt">{money(s.cash[w.id])}</span>
                </div>
              )}
              {holdings.map(({ stock, shares }) => (
                <button key={stock.symbol} className="act-row" onClick={() => nav(`/stock/${stock.symbol}`)}>
                  <StockLogo stock={stock} />
                  <span className="row-main">
                    <b>{stock.symbol}</b>
                    <small>{s.hide ? '••••' : `${+shares.toFixed(4)} shares`}</small>
                  </span>
                  <span className="act-end">
                    <span className="act-amt">{money(shares * stock.price)}</span>
                    <small style={{ color: trendColor(stock.changePct) }}>{pct(stock.changePct)}</small>
                  </span>
                </button>
              ))}
              {w.product === 'portfolio' && (
                <div className="act-row static">
                  <span className="act-ic spend">%</span>
                  <span className="row-main">
                    <b>Balanced growth</b>
                    <small>60% stocks · 40% bonds</small>
                  </span>
                  <span className="act-amt">{money(s.cash[w.id])}</span>
                </div>
              )}
              {w.product === 'trading' && holdings.length === 0 && <p className="empty tight">No holdings yet. Fund the account and tap Trade.</p>}
            </div>
          </>
        )}

        <div className="section-head">
          <h2>Activity</h2>
        </div>
        {items.length ? <ActivityList items={items} limit={6} /> : <p className="empty">No activity yet.</p>}
      </div>
    </div>
  )
}
