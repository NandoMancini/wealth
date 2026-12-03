import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { StockLogo, TopBar } from '../components/ui'
import { TradeSheet } from '../components/TradeSheet'
import { ValueChart } from '../components/ValueChart'
import { STOCK_MAP } from '../data'
import { Star } from '../icons'
import { useStore } from '../store'
import { fmt, pct, trendColor } from '../utils'

export default function StockDetail() {
  const { symbol } = useParams()
  const { s, money, toggleWatch, say } = useStore()
  const [side, setSide] = useState<'buy' | 'sell' | null>(null)
  const [lastSide, setLastSide] = useState<'buy' | 'sell'>('buy')
  const stock = symbol ? STOCK_MAP[symbol.toUpperCase()] : undefined
  if (!stock) return <Navigate to="/discover" replace />

  const held = s.holdings[stock.symbol] ?? 0
  const watching = s.watchlist.includes(stock.symbol)
  const stats: [string, string][] = [
    ['Market cap', stock.mktCap],
    ['P/E ratio', stock.pe],
    ['Day range', `${(stock.price * 0.987).toFixed(2)} – ${(stock.price * 1.011).toFixed(2)}`],
    ['52-week range', `${(stock.price * 0.71).toFixed(2)} – ${(stock.price * 1.12).toFixed(2)}`],
    ['Exchange', stock.exchange],
    ['Sector', stock.sector],
  ]
  const open = (x: 'buy' | 'sell') => (setLastSide(x), setSide(x))

  return (
    <div className="has-buybar">
      <TopBar
        title={stock.symbol}
        onBack
        right={
          <button
            className={`round-btn ${watching ? 'on' : ''}`}
            aria-label={watching ? 'Remove from watchlist' : 'Add to watchlist'}
            onClick={() => (toggleWatch(stock.symbol), say(watching ? 'Removed from watchlist' : 'Added to watchlist'))}
          >
            <Star size={20} filled={watching} />
          </button>
        }
      />
      <div className="stock-title">
        <StockLogo stock={stock} size={36} />
        <div>
          <b>{stock.name}</b>
          <small>
            {stock.exchange} · {stock.kind === 'etf' ? 'ETF' : 'Stock'}
          </small>
        </div>
      </div>
      <ValueChart id={`stock-${stock.symbol}`} value={stock.price} height={220} plain vol={0.02} align="left" defaultRange="1D" gear={false} dayChangePct={stock.changePct} />

      <div className="pad">
        {held > 0 && (
          <div className="card position">
            <small>Your position</small>
            <div className="pos-row">
              <b>{money(held * stock.price)}</b>
              <span>{s.hide ? '••••' : `${+held.toFixed(4)} shares`}</span>
            </div>
            <small>
              Today <span style={{ color: trendColor(stock.changePct) }}>{pct(stock.changePct)}</span>
            </small>
          </div>
        )}

        <div className="section-head">
          <h2>About</h2>
        </div>
        <div className="card">
          <p className="about">{stock.about}</p>
        </div>

        <div className="section-head">
          <h2>Key stats</h2>
        </div>
        <div className="card stats">
          {stats.map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <p className="fine">Prices shown in CAD. Simulated data for demonstration only.</p>
      </div>

      <div className="buybar">
        {held > 0 && (
          <button className="btn light" onClick={() => open('sell')}>
            Sell
          </button>
        )}
        <button className="btn primary" onClick={() => open('buy')}>
          Buy {fmt(stock.price)}
        </button>
      </div>
      <TradeSheet stock={stock} side={side ?? lastSide} open={side !== null} onClose={() => setSide(null)} />
    </div>
  )
}
