import { useRef } from 'react'
import { ACCOUNTS, type AccountId } from '../data'
import { Check, Plus } from '../icons'
import { useStore, type ChangeMode } from '../store'
import { Sheet } from './ui'

export function OpenAccountSheet({ id, onClose }: { id: AccountId | null; onClose: () => void }) {
  const { openAccount, say } = useStore()
  const last = useRef<AccountId>('savings')
  if (id) last.current = id
  const acc = ACCOUNTS.find((a) => a.id === last.current)!
  return (
    <Sheet open={!!id} onClose={onClose} title={`Open a ${acc.name} account`}>
      <p className="sheet-blurb">{acc.blurb}</p>
      <ul className="perks">
        {acc.perks.map((p) => (
          <li key={p}>
            <Check size={18} />
            {p}
          </li>
        ))}
      </ul>
      <button
        className="btn primary"
        onClick={() => {
          openAccount(acc.id)
          say(`${acc.name} account opened`)
          onClose()
        }}
      >
        Open account
      </button>
      <p className="fine">Demo only. No real account is created.</p>
    </Sheet>
  )
}

/** Lists accounts the user hasn't opened yet. */
export function AddAccountSheet({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: AccountId) => void }) {
  const { s } = useStore()
  const rest = ACCOUNTS.filter((a) => !s.opened[a.id])
  return (
    <Sheet open={open} onClose={onClose} title="Open an account">
      {rest.length === 0 ? (
        <p className="sheet-blurb">You&apos;ve opened every account we offer.</p>
      ) : (
        <div className="list">
          {rest.map((a) => (
            <button key={a.id} className="list-row" onClick={() => (onClose(), onPick(a.id))}>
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
      )}
    </Sheet>
  )
}

export function ChartSettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, setChangeMode } = useStore()
  const opts: { id: ChangeMode; title: string; sub: string }[] = [
    { id: 'both', title: 'Dollars and percent', sub: '$12.40 (0.9%)' },
    { id: 'percent', title: 'Percent only', sub: '+0.90%' },
    { id: 'dollar', title: 'Dollars only', sub: '+$12.40' },
  ]
  return (
    <Sheet open={open} onClose={onClose} title="Chart settings">
      <p className="sheet-blurb">Choose how your returns are displayed.</p>
      <div className="list">
        {opts.map((o) => (
          <button key={o.id} className="list-row" onClick={() => setChangeMode(o.id)}>
            <span className="row-main">
              <b>{o.title}</b>
              <small>{o.sub}</small>
            </span>
            <span className={s.changeMode === o.id ? 'radio on' : 'radio'} />
          </button>
        ))}
      </div>
    </Sheet>
  )
}
