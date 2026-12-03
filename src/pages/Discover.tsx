import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkline } from '../components/Chart'
import { StockLogo, TopBar } from '../components/ui'
import { STOCKS, makeSeries, type Stock } from '../data'
import { Search as SearchIcon, Close } from '../icons'
import { useStore } from '../store'
import { fmt, pct, trendColor } from '../utils'

const CHIPS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'ca', label: 'Canadian', test: (s: Stock) => s.region === 'CA' },
  { id: 'us', label: 'US', test: (s: Stock) => s.region === 'US' },
  { id: 'etf', label: 'ETFs', test: (s: Stock) => s.kind === 'etf' },
  { id: 'stock', label: 'Stocks', test: (s: Stock) => s.kind === 'stock' },
]

function StockRow({ stock }: { stock: Stock }) {
  const nav = useNavigate()
  return (
    <button className="act-row" onClick={() => nav(`/stock/${stock.symbol}`)}>
      <StockLogo stock={stock} />
      <span className="row-main">
        <b>{stock.symbol}</b>
        <small>{stock.name}</small>
      </span>
      <span className="act-end">
        <span className="act-amt">{fmt(stock.price)}</span>
        <small style={{ color: trendColor(stock.changePct) }}>{pct(stock.changePct)}</small>
      </span>
    </button>
  )
}

export default function Discover() {
  const nav = useNavigate()
  const { s } = useStore()
  const [q, setQ] = useState('')
  const [chip, setChip] = useState('all')
  const test = CHIPS.find((c) => c.id === chip)!.test
  const term = q.trim().toLowerCase()

  const results = useMemo(
    () => STOCKS.filter((x) => test(x) && (!term || x.symbol.toLowerCase().includes(term) || x.name.toLowerCase().includes(term))),
    [term, test],
  )
  const movers = useMemo(() => [...STOCKS].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)).slice(0, 6), [])
  const watch = s.watchlist.map((sym) => STOCKS.find((x) => x.symbol === sym)).filter((x): x is Stock => !!x)

  return (
    <div>
      <TopBar title="Discover" />
      <div className="pad">
        <label className="search">
          <SearchIcon size={19} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stocks and ETFs" inputMode="search" enterKeyHint="search" autoComplete="off" />
          {q && (
            <button className="icon-btn" onClick={() => setQ('')} aria-label="Clear">
              <Close size={16} />
            </button>
          )}
        </label>
      </div>
      <div className="chips">
        {CHIPS.map((c) => (
          <button key={c.id} className={c.id === chip ? 'chip on' : 'chip'} onClick={() => setChip(c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      {!term && chip === 'all' && (
        <>
          <div className="pad">
            <div className="section-head">
              <h2>Top movers</h2>
            </div>
          </div>
          <div className="hscroll">
            {movers.map((m) => (
              <button key={m.symbol} className="card mover" onClick={() => nav(`/stock/${m.symbol}`)}>
                <StockLogo stock={m} size={30} />
                <b>{m.symbol}</b>
                <small style={{ color: trendColor(m.changePct) }}>{pct(m.changePct)}</small>
                <Sparkline values={makeSeries(m.symbol, '1W', m.price)} color={trendColor(m.changePct)} height={40} />
              </button>
            ))}
          </div>
          {watch.length > 0 && (
            <div className="pad">
              <div className="section-head">
                <h2>Watchlist</h2>
              </div>
              <div className="card flush">
                {watch.map((w) => (
                  <StockRow key={w.symbol} stock={w} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="pad">
        <div className="section-head">
          <h2>{term ? 'Results' : 'Popular'}</h2>
        </div>
        {results.length ? (
          <div className="card flush">
            {results.map((r) => (
              <StockRow key={r.symbol} stock={r} />
            ))}
          </div>
        ) : (
          <p className="empty">No matches for &ldquo;{q}&rdquo;.</p>
        )}
      </div>
    </div>
  )
}
