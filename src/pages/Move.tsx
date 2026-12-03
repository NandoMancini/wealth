import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Keypad, Sheet, TopBar, pressKey } from '../components/ui'
import { WALLETS, endpointName, type Endpoint, type WalletId } from '../data'
import { Bank, Check, Chevron, Swap } from '../icons'
import { openWallets, useStore } from '../store'
import { fmt } from '../utils'

export default function Move() {
  const nav = useNavigate()
  const { s, money, transfer, say } = useStore()
  const [params] = useSearchParams()
  const wallets = openWallets(s)
  const valid = (e: string | null): e is Endpoint => e === 'external' || (!!e && e in WALLETS && wallets.some((w) => w.id === e))

  const [from, setFrom] = useState<Endpoint>(valid(params.get('from')) ? (params.get('from') as Endpoint) : wallets.some((w) => w.id === 'chequing') ? 'chequing' : 'external')
  const [to, setTo] = useState<Endpoint>(valid(params.get('to')) ? (params.get('to') as Endpoint) : from === 'tfsa-trading' ? 'chequing' : 'tfsa-trading')
  const [amt, setAmt] = useState('0')
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const [review, setReview] = useState(false)

  const endpoints: Endpoint[] = ['external', ...wallets.map((w) => w.id)]
  const avail = from === 'external' ? Infinity : s.cash[from as WalletId]
  const dollars = parseFloat(amt) || 0
  const same = from === to
  const over = dollars > avail + 0.001
  const bothExternal = from === 'external' && to === 'external'
  const canGo = dollars > 0 && !same && !over && !bothExternal

  const sub = (e: Endpoint) => (e === 'external' ? 'Bank account' : `${money(s.cash[e as WalletId])} available`)

  const pick = (e: Endpoint) => {
    if (picking === 'from') {
      setFrom(e)
      if (e === to) setTo(from)
    } else {
      setTo(e)
      if (e === from) setFrom(to)
    }
    setPicking(null)
  }

  const confirm = () => {
    transfer(from, to, dollars)
    say(`${fmt(dollars)} ${from === 'external' ? 'deposited' : to === 'external' ? 'withdrawn' : 'moved'}`)
    setReview(false)
    setAmt('0')
    nav('/activity')
  }

  const card = (label: string, e: Endpoint, which: 'from' | 'to') => (
    <button className="card endpoint" onClick={() => setPicking(which)}>
      <span className="ep-ic">{e === 'external' ? <Bank size={18} /> : <b>{endpointName(e)[0]}</b>}</span>
      <span className="row-main">
        <small>{label}</small>
        <b>{endpointName(e)}</b>
      </span>
      <Chevron size={18} dir="down" className="muted-icon" />
    </button>
  )

  return (
    <div className="move">
      <TopBar title="Move money" />
      <div className="pad">
        <div className="endpoints">
          {card('From', from, 'from')}
          <button
            className="swap-btn"
            aria-label="Swap accounts"
            onClick={() => {
              setFrom(to)
              setTo(from)
            }}
          >
            <Swap size={16} style={{ transform: 'rotate(90deg)' }} />
          </button>
          {card('To', to, 'to')}
        </div>

        <div className={over || same ? 'amount over' : 'amount'}>
          <span className="cur">$</span>
          {amt}
        </div>
        <p className="trade-hint">
          {same || bothExternal ? 'Choose two different accounts.' : over ? `Only ${fmt(avail)} available to move.` : from === 'external' ? 'Deposits arrive instantly in this demo.' : `${fmt(avail)} available`}
        </p>
        <Keypad onKey={(k) => setAmt((c) => pressKey(c, k))} />
        <button className="btn primary" disabled={!canGo} onClick={() => setReview(true)}>
          Review
        </button>
      </div>

      <Sheet open={picking !== null} onClose={() => setPicking(null)} title={picking === 'from' ? 'Move from' : 'Move to'}>
        <div className="list">
          {endpoints.map((e) => (
            <button key={e} className="list-row" onClick={() => pick(e)}>
              <span className="row-main">
                <b>{endpointName(e)}</b>
                <small>{sub(e)}</small>
              </span>
              {(picking === 'from' ? from : to) === e && <Check size={20} />}
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={review} onClose={() => setReview(false)} title="Review transfer">
        <div className="detail">
          <div className="detail-top">
            <div className="big sm">{fmt(dollars)}</div>
          </div>
          <dl>
            <dt>From</dt>
            <dd>{endpointName(from)}</dd>
            <dt>To</dt>
            <dd>{endpointName(to)}</dd>
            <dt>Arrives</dt>
            <dd>Instantly</dd>
            <dt>Fee</dt>
            <dd>$0.00</dd>
          </dl>
          <button className="btn primary" onClick={confirm}>
            Confirm and send
          </button>
        </div>
      </Sheet>
    </div>
  )
}
