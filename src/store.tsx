import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import {
  ACCOUNTS,
  STOCK_MAP,
  WALLETS,
  endpointName,
  seedActivity,
  type AccountId,
  type ActivityItem,
  type Endpoint,
  type WalletId,
} from './data'
import { fmt } from './utils'

export type ChangeMode = 'both' | 'percent' | 'dollar'

export interface State {
  hide: boolean
  newsDismissed: boolean
  giftSeen: boolean
  noticesRead: boolean
  changeMode: ChangeMode
  opened: Record<AccountId, boolean>
  cash: Record<WalletId, number>
  holdings: Record<string, number>
  watchlist: string[]
  activity: ActivityItem[]
}

const KEY = 'wealth-demo-v2'

function initial(): State {
  return {
    hide: false,
    newsDismissed: false,
    giftSeen: false,
    noticesRead: false,
    changeMode: 'both',
    opened: { tfsa: true, chequing: true, savings: true, rrsp: false },
    cash: { 'tfsa-trading': 1250, 'tfsa-auto': 33800, chequing: 4812.37, savings: 18240.55, 'rrsp-trading': 0 },
    holdings: { XEQT: 240, SHOP: 38, RY: 22, NVDA: 24.5, VFV: 40, AAPL: 12 },
    watchlist: ['AAPL', 'TSLA'],
    activity: seedActivity(),
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...initial(), ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return initial()
}

type Action =
  | { type: 'toggleHide' }
  | { type: 'dismissNews' }
  | { type: 'giftSeen' }
  | { type: 'noticesRead' }
  | { type: 'changeMode'; mode: ChangeMode }
  | { type: 'open'; id: AccountId }
  | { type: 'transfer'; from: Endpoint; to: Endpoint; amount: number }
  | { type: 'trade'; side: 'buy' | 'sell'; symbol: string; dollars: number }
  | { type: 'watch'; symbol: string }
  | { type: 'reset' }

let uid = 0
const newId = () => `n${Date.now()}-${uid++}`

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'toggleHide':
      return { ...s, hide: !s.hide }
    case 'dismissNews':
      return { ...s, newsDismissed: true }
    case 'giftSeen':
      return { ...s, giftSeen: true }
    case 'noticesRead':
      return { ...s, noticesRead: true }
    case 'changeMode':
      return { ...s, changeMode: a.mode }
    case 'open':
      return { ...s, opened: { ...s.opened, [a.id]: true } }
    case 'watch':
      return {
        ...s,
        watchlist: s.watchlist.includes(a.symbol) ? s.watchlist.filter((x) => x !== a.symbol) : [a.symbol, ...s.watchlist],
      }
    case 'transfer': {
      const { from, to, amount } = a
      if (amount <= 0 || from === to) return s
      if (from !== 'external' && s.cash[from] + 1e-9 < amount) return s
      const cash = { ...s.cash }
      if (from !== 'external') cash[from] = round(cash[from] - amount)
      if (to !== 'external') cash[to] = round(cash[to] + amount)
      const item: ActivityItem = {
        id: newId(),
        ts: Date.now(),
        kind: 'transfer',
        title: from === 'external' ? 'Deposit' : to === 'external' ? 'Withdrawal' : 'Transfer',
        subtitle: `${endpointName(from)} → ${endpointName(to)}`,
        amount,
        wallets: [from, to].filter((x): x is WalletId => x !== 'external'),
      }
      return { ...s, cash, activity: [item, ...s.activity] }
    }
    case 'trade': {
      const stock = STOCK_MAP[a.symbol]
      if (!stock || a.dollars <= 0) return s
      const held = s.holdings[a.symbol] ?? 0
      const cash = { ...s.cash }
      const holdings = { ...s.holdings }
      let shares = a.dollars / stock.price
      let dollars = a.dollars
      if (a.side === 'buy') {
        if (cash['tfsa-trading'] + 1e-9 < dollars) return s
        cash['tfsa-trading'] = round(cash['tfsa-trading'] - dollars)
        holdings[a.symbol] = held + shares
      } else {
        if (shares >= held - 1e-6) {
          shares = held
          dollars = round(held * stock.price)
        }
        if (shares <= 0) return s
        cash['tfsa-trading'] = round(cash['tfsa-trading'] + dollars)
        const left = held - shares
        if (left < 1e-6) delete holdings[a.symbol]
        else holdings[a.symbol] = left
      }
      const item: ActivityItem = {
        id: newId(),
        ts: Date.now(),
        kind: a.side,
        title: `${a.side === 'buy' ? 'Buy' : 'Sell'} ${a.symbol}`,
        subtitle: `${shares.toFixed(4)} shares @ ${fmt(stock.price)}`,
        amount: a.side === 'buy' ? -dollars : dollars,
        wallets: ['tfsa-trading'],
      }
      return { ...s, cash, holdings, activity: [item, ...s.activity] }
    }
    case 'reset':
      return initial()
  }
}

const round = (n: number) => Math.round(n * 100) / 100

/* -------------------------------- selectors --------------------------------- */

export function holdingsValue(s: State) {
  return Object.entries(s.holdings).reduce((sum, [sym, sh]) => sum + sh * (STOCK_MAP[sym]?.price ?? 0), 0)
}

export function walletValue(s: State, id: WalletId) {
  return s.cash[id] + (id === 'tfsa-trading' ? holdingsValue(s) : 0)
}

export function openWallets(s: State, group?: 'invest' | 'spend') {
  return ACCOUNTS.filter((a) => s.opened[a.id] && (!group || a.group === group)).flatMap((a) => a.wallets.map((w) => WALLETS[w.id]))
}

export const sumWallets = (s: State, ids: WalletId[]) => ids.reduce((t, id) => t + walletValue(s, id), 0)
export const investTotal = (s: State) => sumWallets(s, openWallets(s, 'invest').map((w) => w.id))
export const spendTotal = (s: State) => sumWallets(s, openWallets(s, 'spend').map((w) => w.id))
export const netWorth = (s: State) => investTotal(s) + spendTotal(s)

/* ---------------------------------- context --------------------------------- */

interface Store {
  s: State
  toast: string | null
  say: (msg: string) => void
  toggleHide: () => void
  dismissNews: () => void
  markGiftSeen: () => void
  markNoticesRead: () => void
  setChangeMode: (m: ChangeMode) => void
  openAccount: (id: AccountId) => void
  transfer: (from: Endpoint, to: Endpoint, amount: number) => void
  trade: (side: 'buy' | 'sell', symbol: string, dollars: number) => void
  toggleWatch: (symbol: string) => void
  reset: () => void
  money: (n: number) => string
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, dispatch] = useReducer(reducer, undefined, load)
  const [toast, setToast] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(s))
  }, [s])

  const say = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo<Store>(
    () => ({
      s,
      toast,
      say,
      toggleHide: () => dispatch({ type: 'toggleHide' }),
      dismissNews: () => dispatch({ type: 'dismissNews' }),
      markGiftSeen: () => dispatch({ type: 'giftSeen' }),
      markNoticesRead: () => dispatch({ type: 'noticesRead' }),
      setChangeMode: (mode) => dispatch({ type: 'changeMode', mode }),
      openAccount: (id) => dispatch({ type: 'open', id }),
      transfer: (from, to, amount) => dispatch({ type: 'transfer', from, to, amount }),
      trade: (side, symbol, dollars) => dispatch({ type: 'trade', side, symbol, dollars }),
      toggleWatch: (symbol) => dispatch({ type: 'watch', symbol }),
      reset: () => dispatch({ type: 'reset' }),
      money: (n) => (s.hide ? '••••' : fmt(n)),
    }),
    [s, toast, say],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('StoreProvider missing')
  return v
}
