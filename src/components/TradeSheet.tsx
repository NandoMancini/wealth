import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Stock } from '../data'
import { useStore } from '../store'
import { fmt } from '../utils'
import { Keypad, Sheet, StockLogo, pressKey } from './ui'

export function TradeSheet({ stock, side, open, onClose }: { stock: Stock; side: 'buy' | 'sell'; open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const { s, trade, say } = useStore()
  const [amt, setAmt] = useState('0')

  useEffect(() => {
    if (open) setAmt('0')
  }, [open])

  const held = s.holdings[stock.symbol] ?? 0
  const avail = side === 'buy' ? s.cash['tfsa-trading'] : Math.round(held * stock.price * 100) / 100
  const dollars = parseFloat(amt) || 0
  const over = dollars > avail + 0.001
  const shares = dollars / stock.price
  const verb = side === 'buy' ? 'Buy' : 'Sell'
  const quick = side === 'buy' ? [25, 50, 100] : []

  return (
    <Sheet open={open} onClose={onClose} title={`${verb} ${stock.symbol}`}>
      <div className="trade">
        <div className="trade-stock">
          <StockLogo stock={stock} size={32} />
          <span>
            {stock.name} · {fmt(stock.price)}
          </span>
        </div>
        <div className={over ? 'amount over' : 'amount'}>
          <span className="cur">$</span>
          {amt}
        </div>
        <p className="trade-hint">
          {over ? (
            side === 'buy' ? (
              <>
                Not enough cash.{' '}
                <button className="inline-link" onClick={() => (onClose(), nav('/move?from=external&to=tfsa-trading'))}>
                  Add money
                </button>
              </>
            ) : (
              `You only own ${fmt(avail)} of ${stock.symbol}.`
            )
          ) : dollars > 0 ? (
            `≈ ${shares.toFixed(4)} shares`
          ) : side === 'buy' ? (
            `${fmt(avail)} cash available in TFSA`
          ) : (
            `${fmt(avail)} available to sell`
          )}
        </p>
        <div className="chips center">
          {quick.map((q) => (
            <button key={q} className="chip" onClick={() => setAmt(String(q))}>
              ${q}
            </button>
          ))}
          <button className="chip" onClick={() => setAmt(avail.toFixed(2).replace(/\.00$/, ''))}>
            {side === 'buy' ? 'Max' : 'Sell all'}
          </button>
        </div>
        <Keypad onKey={(k) => setAmt((c) => pressKey(c, k))} compact />
        <button
          className="btn primary"
          disabled={dollars <= 0 || over}
          onClick={() => {
            trade(side, stock.symbol, dollars)
            say(`${side === 'buy' ? 'Bought' : 'Sold'} ${fmt(dollars)} of ${stock.symbol}`)
            onClose()
          }}
        >
          {verb} {dollars > 0 ? fmt(dollars) : stock.symbol}
        </button>
      </div>
    </Sheet>
  )
}
