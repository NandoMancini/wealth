import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { RANGES, RANGE_LABEL, type Range, type Stock } from '../data'
import { Back, Backspace, Bell, Chevron, Clock, Close, Gear, Gift, Home, Search, Swap, UserCircle } from '../icons'
import { useStore } from '../store'
import { fmt, pct, signedMoney, trendColor } from '../utils'

/* --------------------------------- top bar ---------------------------------- */

export function TopBar({ title, onBack, right }: { title?: string; onBack?: boolean | (() => void); right?: ReactNode }) {
  const nav = useNavigate()
  const { s } = useStore()
  const back = typeof onBack === 'function' ? onBack : () => nav(-1)
  return (
    <header className="topbar">
      {onBack ? (
        <button className="round-btn" onClick={back} aria-label="Back">
          <Back size={20} />
        </button>
      ) : (
        <button className="round-btn" onClick={() => nav('/notifications')} aria-label="Notifications">
          <Bell size={20} />
          {!s.noticesRead && <i className="dot" />}
        </button>
      )}
      <h1>{title}</h1>
      {right ?? (
        <div className="topbar-right">
          <button className="round-btn" onClick={() => nav('/gifts')} aria-label="Gifts">
            <Gift size={20} />
            {!s.giftSeen && <i className="dot" />}
          </button>
          <button className="round-btn" onClick={() => nav('/profile')} aria-label="Profile">
            <UserCircle size={21} />
          </button>
        </div>
      )}
    </header>
  )
}

/* --------------------------------- tab bar ---------------------------------- */

export function TabBar() {
  const { pathname } = useLocation()
  const homeActive = pathname === '/' || pathname.startsWith('/invest') || pathname.startsWith('/account') || pathname.startsWith('/networth')
  const items = [
    { to: '/', icon: <Home />, label: 'Home', active: homeActive },
    { to: '/discover', icon: <Search />, label: 'Discover', active: pathname.startsWith('/discover') },
    { to: '/move', icon: <Swap />, label: 'Move money', active: pathname.startsWith('/move') },
    { to: '/activity', icon: <Clock />, label: 'Activity', active: pathname.startsWith('/activity') },
  ]
  return (
    <nav className="tabbar" aria-label="Main">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} aria-label={i.label} className={i.active ? 'tab active' : 'tab'}>
          {i.icon}
        </NavLink>
      ))}
    </nav>
  )
}

/* ---------------------------------- sheet ----------------------------------- */

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const t = setTimeout(() => setMounted(false), 260)
    return () => clearTimeout(t)
  }, [open])

  const host = document.querySelector('.app')
  if (!mounted || !host) return null
  return createPortal(
    <div className={`sheet-root ${shown ? 'shown' : ''}`}>
      <div className="backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="round-btn small" onClick={onClose} aria-label="Close">
            <Close size={16} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    host,
  )
}

export function Toast() {
  const { toast } = useStore()
  return <div className={`toast ${toast ? 'show' : ''}`}>{toast}</div>
}

/* ----------------------------- small building blocks ------------------------- */

export function Change({ abs, pctVal, label }: { abs: number; pctVal: number; label?: string }) {
  const { s } = useStore()
  const bits =
    s.changeMode === 'percent'
      ? pct(pctVal)
      : s.changeMode === 'dollar'
        ? s.hide
          ? '••••'
          : signedMoney(abs)
        : `${s.hide ? '••••' : fmt(Math.abs(abs))} (${Math.abs(pctVal).toFixed(pctVal === 0 ? 0 : 2)}%)`
  return (
    <span className="change" style={{ color: s.changeMode === 'both' ? undefined : trendColor(abs) }}>
      {bits}
      {label ? ` ${label}` : ''}
    </span>
  )
}

export function RangeTabs({ value, onChange, onGear }: { value: Range; onChange: (r: Range) => void; onGear?: () => void }) {
  return (
    <div className="ranges" role="tablist">
      {RANGES.map((r) => (
        <button key={r} role="tab" aria-selected={r === value} className={r === value ? 'range on' : 'range'} onClick={() => onChange(r)}>
          {r}
        </button>
      ))}
      {onGear && (
        <button className="range gear" onClick={onGear} aria-label="Chart settings">
          <Gear size={17} />
        </button>
      )}
    </div>
  )
}

export function rangeLabel(r: Range) {
  return RANGE_LABEL[r]
}

export function StockLogo({ stock, size = 40 }: { stock: Stock; size?: number }) {
  return (
    <span className="logo" style={{ width: size, height: size, background: stock.color, fontSize: size * 0.34 }}>
      {stock.symbol.slice(0, stock.symbol.length > 3 ? 2 : 3)}
    </span>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>
}

export function ListChevron() {
  return <Chevron size={18} className="muted-icon" />
}

/* ---------------------------------- keypad ---------------------------------- */

/** Edits a numeric string. Max 2 decimals. */
export function pressKey(cur: string, k: string): string {
  if (k === 'back') return cur.length <= 1 ? '0' : cur.slice(0, -1)
  if (k === '.') return cur.includes('.') ? cur : cur + '.'
  if (cur.includes('.') && cur.split('.')[1].length >= 2) return cur
  if (cur === '0') return k
  if (cur.replace('.', '').length >= 8) return cur
  return cur + k
}

export function Keypad({ onKey, compact }: { onKey: (k: string) => void; compact?: boolean }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']
  return (
    <div className={compact ? 'keypad compact' : 'keypad'}>
      {keys.map((k) => (
        <button key={k} onClick={() => onKey(k)} aria-label={k === 'back' ? 'Delete' : k}>
          {k === 'back' ? <Backspace size={24} /> : k}
        </button>
      ))}
    </div>
  )
}
