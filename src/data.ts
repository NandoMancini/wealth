export type Range = '1D' | '1W' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | 'ALL'
export const RANGES: Range[] = ['1D', '1W', '1M', '3M', '6M', 'YTD', '1Y', 'ALL']

export const RANGE_LABEL: Record<Range, string> = {
  '1D': 'today',
  '1W': 'past week',
  '1M': 'past month',
  '3M': 'past 3 months',
  '6M': 'past 6 months',
  YTD: 'year to date',
  '1Y': 'past year',
  ALL: 'all time',
}

const POINTS: Record<Range, number> = {
  '1D': 78,
  '1W': 130,
  '1M': 120,
  '3M': 130,
  '6M': 150,
  YTD: 160,
  '1Y': 180,
  ALL: 220,
}

export function rangeDays(r: Range): number {
  const now = new Date()
  const ytd = Math.max(1, Math.ceil((+now - +new Date(now.getFullYear(), 0, 1)) / 864e5))
  return { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '6M': 182, YTD: ytd, '1Y': 365, ALL: 730 }[r]
}

function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Roughly normal random number from a uniform source. */
const gauss = (rnd: () => number) => (rnd() + rnd() + rnd() + rnd() - 2) * Math.sqrt(3)

/**
 * Deterministic fake price history that always ends on `end`.
 * Random walk with volatility clustering and the odd jump, pinned to a start and end value.
 * `vol` is roughly the typical daily volatility (1.2% ~ a stock-heavy portfolio).
 */
export function makeSeries(key: string, range: Range, end: number, vol = 0.012, driftOverride?: number): number[] {
  const n = POINTS[range]
  if (!end) return Array(n).fill(0)
  const rnd = mulberry32(hash(key + range))
  const days = rangeDays(range)
  const scale = Math.min(3, Math.max(0.5, Math.sqrt(days / 30)))
  const growing = /^(invest|networth|trading|portfolio|tfsa|rrsp)/.test(key)
  const raw = growing ? (0.012 + rnd() * 0.05) * (scale * 1.4) : (rnd() * 0.08 - 0.02) * scale
  const drift = driftOverride ?? Math.min(0.6, raw)
  const start = end / (1 + drift)

  // per-point volatility: scales with the time each point spans (trading days)
  const tradingDays = Math.max(days * (5 / 7), days === 1 ? 0.27 : 1)
  const sigma = vol * 0.6 * Math.sqrt(tradingDays / n)

  const walk = [0]
  let burst = 1
  for (let i = 1; i < n; i++) {
    const z = gauss(rnd)
    burst = 0.82 * burst + 0.18 * Math.abs(z) * 1.25 // volatile stretches cluster together
    let step = sigma * (0.35 + 0.65 * burst) * z
    if (rnd() < 0.025) step += sigma * 3.2 * (rnd() < 0.5 ? -1 : 1) // occasional news jump
    walk.push(walk[i - 1] + step)
  }

  // brownian bridge so the path starts at `start` and lands exactly on `end`
  const total = Math.log(end / start)
  const lastW = walk[n - 1]
  return walk.map((w, i) => {
    if (i === n - 1) return end
    const t = i / (n - 1)
    return start * Math.exp(total * t + (w - lastW * t))
  })
}

export function seriesDate(range: Range, idx: number, n: number): string {
  const days = rangeDays(range)
  const d = new Date(Date.now() - days * 864e5 * (1 - idx / (n - 1)))
  if (range === '1D') return d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })
  return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: range === 'ALL' || range === '1Y' ? 'numeric' : undefined })
}

/* ---------------------------------- accounts --------------------------------- */

export type AccountId = 'tfsa' | 'chequing' | 'savings' | 'rrsp'
export type WalletId = 'tfsa-trading' | 'tfsa-auto' | 'chequing' | 'savings' | 'rrsp-trading'
export type Endpoint = WalletId | 'external'
export type Product = 'trading' | 'portfolio' | 'cash'

export interface WalletDef {
  id: WalletId
  accountId: AccountId
  name: string
  sub: string
  product: Product
}

export interface AccountDef {
  id: AccountId
  name: string
  group: 'invest' | 'spend'
  blurb: string
  perks: string[]
  wallets: Omit<WalletDef, 'accountId'>[]
}

export const ACCOUNTS: AccountDef[] = [
  {
    id: 'tfsa',
    name: 'TFSA',
    group: 'invest',
    blurb: 'Tax-free growth on your investments.',
    perks: ['Grow your money tax-free', 'Trade stocks and ETFs commission-free', 'Or let an automated portfolio do the work'],
    wallets: [
      { id: 'tfsa-trading', name: 'TFSA', sub: 'Trading', product: 'trading' },
      { id: 'tfsa-auto', name: 'Automated portfolio', sub: 'Automated portfolio', product: 'portfolio' },
    ],
  },
  {
    id: 'chequing',
    name: 'Chequing',
    group: 'spend',
    blurb: 'Earn 1.25% interest on everyday cash, with no monthly fees.',
    perks: ['1.25% interest on every dollar', 'No monthly fees, no minimum balance', 'Get paid up to 2 days early'],
    wallets: [{ id: 'chequing', name: 'Chequing', sub: 'Chequing', product: 'cash' }],
  },
  {
    id: 'savings',
    name: 'Savings',
    group: 'spend',
    blurb: 'Earn 2.5% interest and withdraw anytime.',
    perks: ['2.5% interest, paid monthly', 'Withdraw any time, no fees', 'CDIC insured up to $100,000'],
    wallets: [{ id: 'savings', name: 'Savings', sub: 'Savings', product: 'cash' }],
  },
  {
    id: 'rrsp',
    name: 'RRSP',
    group: 'invest',
    blurb: 'Retirement savings with tax benefits.',
    perks: ['Lower your tax bill today', 'Tax-free growth until retirement', 'Trade or automate, your choice'],
    wallets: [{ id: 'rrsp-trading', name: 'RRSP', sub: 'Trading', product: 'trading' }],
  },
]

export const WALLETS: Record<WalletId, WalletDef> = Object.fromEntries(
  ACCOUNTS.flatMap((a) => a.wallets.map((w) => [w.id, { ...w, accountId: a.id }])),
) as Record<WalletId, WalletDef>

export const EXTERNAL_NAME = 'RBC Chequing ••4821'

export function endpointName(e: Endpoint): string {
  if (e === 'external') return EXTERNAL_NAME
  const w = WALLETS[e]
  return w.product === 'portfolio' ? 'TFSA · Automated portfolio' : w.product === 'trading' ? `${w.name} · Trading` : w.name
}

/* ----------------------------------- stocks ---------------------------------- */

export interface Stock {
  symbol: string
  name: string
  price: number
  changePct: number
  kind: 'stock' | 'etf'
  region: 'CA' | 'US'
  exchange: string
  sector: string
  mktCap: string
  pe: string
  color: string
  about: string
}

export const STOCKS: Stock[] = [
  { symbol: 'SHOP', name: 'Shopify', price: 168.4, changePct: 1.82, kind: 'stock', region: 'CA', exchange: 'TSX', sector: 'Technology', mktCap: '218.4B', pe: '71.3', color: '#5a8f3d', about: 'Shopify builds commerce software that helps merchants sell online, in person and everywhere in between.' },
  { symbol: 'RY', name: 'Royal Bank of Canada', price: 218.72, changePct: 0.41, kind: 'stock', region: 'CA', exchange: 'TSX', sector: 'Financials', mktCap: '307.0B', pe: '14.6', color: '#1b4f9c', about: 'Canada\'s largest bank by market capitalization, with operations in personal and commercial banking, wealth management and capital markets.' },
  { symbol: 'TD', name: 'Toronto-Dominion Bank', price: 112.05, changePct: -0.32, kind: 'stock', region: 'CA', exchange: 'TSX', sector: 'Financials', mktCap: '196.2B', pe: '11.9', color: '#2a9d3f', about: 'A diversified financial services company serving millions of customers in Canada and the United States.' },
  { symbol: 'ENB', name: 'Enbridge', price: 71.3, changePct: 0.22, kind: 'stock', region: 'CA', exchange: 'TSX', sector: 'Energy', mktCap: '155.8B', pe: '22.4', color: '#d9622b', about: 'Operates one of the largest energy infrastructure networks in North America, moving oil and natural gas.' },
  { symbol: 'XEQT', name: 'iShares Core Equity ETF Portfolio', price: 38.94, changePct: 0.52, kind: 'etf', region: 'CA', exchange: 'TSX', sector: 'Global equity', mktCap: '6.1B', pe: '—', color: '#111111', about: 'One-ticket, globally diversified portfolio of equity ETFs, rebalanced automatically.' },
  { symbol: 'VFV', name: 'Vanguard S&P 500 Index ETF', price: 154.2, changePct: 0.64, kind: 'etf', region: 'CA', exchange: 'TSX', sector: 'US equity', mktCap: '12.9B', pe: '—', color: '#8a1c2b', about: 'Tracks the S&P 500, giving you exposure to 500 of the largest US companies in Canadian dollars.' },
  { symbol: 'XIU', name: 'iShares S&P/TSX 60 ETF', price: 44.1, changePct: 0.18, kind: 'etf', region: 'CA', exchange: 'TSX', sector: 'Canadian equity', mktCap: '16.4B', pe: '—', color: '#c7352c', about: 'Holds 60 of the largest companies on the Toronto Stock Exchange.' },
  { symbol: 'AAPL', name: 'Apple', price: 289.1, changePct: 0.93, kind: 'stock', region: 'US', exchange: 'NASDAQ', sector: 'Technology', mktCap: '4.3T', pe: '34.8', color: '#2b2b2b', about: 'Designs consumer electronics, software and services including iPhone, Mac, iPad and Apple Watch.' },
  { symbol: 'MSFT', name: 'Microsoft', price: 512.6, changePct: 0.31, kind: 'stock', region: 'US', exchange: 'NASDAQ', sector: 'Technology', mktCap: '3.8T', pe: '36.2', color: '#2f7fd1', about: 'Develops software, cloud infrastructure and productivity tools used by businesses and consumers worldwide.' },
  { symbol: 'NVDA', name: 'NVIDIA', price: 192.3, changePct: 2.41, kind: 'stock', region: 'US', exchange: 'NASDAQ', sector: 'Semiconductors', mktCap: '4.7T', pe: '52.1', color: '#6aa31a', about: 'Designs GPUs and accelerated computing platforms that power gaming, data centres and AI.' },
  { symbol: 'TSLA', name: 'Tesla', price: 421.1, changePct: -1.74, kind: 'stock', region: 'US', exchange: 'NASDAQ', sector: 'Automotive', mktCap: '1.4T', pe: '188.0', color: '#c4262e', about: 'Builds electric vehicles, battery energy storage and solar products.' },
  { symbol: 'AMZN', name: 'Amazon', price: 241.75, changePct: 1.12, kind: 'stock', region: 'US', exchange: 'NASDAQ', sector: 'Consumer', mktCap: '2.6T', pe: '38.9', color: '#e08a1e', about: 'E-commerce, cloud computing, streaming and logistics giant.' },
  { symbol: 'GOOGL', name: 'Alphabet', price: 305.4, changePct: -0.48, kind: 'stock', region: 'US', exchange: 'NASDAQ', sector: 'Technology', mktCap: '3.7T', pe: '27.4', color: '#3b78e7', about: 'Parent company of Google, YouTube and Waymo; the world\'s largest online advertising business.' },
  { symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', price: 342.8, changePct: 0.57, kind: 'etf', region: 'US', exchange: 'NYSE', sector: 'US equity', mktCap: '480B', pe: '—', color: '#8a1c2b', about: 'Covers the entire US stock market in a single low-cost fund.' },
]

export const STOCK_MAP: Record<string, Stock> = Object.fromEntries(STOCKS.map((s) => [s.symbol, s]))

/* ---------------------------------- activity --------------------------------- */

export type ActivityKind = 'buy' | 'sell' | 'transfer' | 'spend' | 'deposit' | 'dividend' | 'interest'

export interface ActivityItem {
  id: string
  ts: number
  kind: ActivityKind
  title: string
  subtitle: string
  /** signed; transfers are unsigned neutral amounts */
  amount: number
  wallets: WalletId[]
}

const daysAgo = (d: number, h = 12, m = 0) => {
  const t = new Date()
  t.setDate(t.getDate() - d)
  t.setHours(h, m, 0, 0)
  return +t
}

export function seedActivity(): ActivityItem[] {
  return [
    { id: 'a1', ts: daysAgo(0, 8, 14), kind: 'spend', title: 'Tim Hortons', subtitle: 'Chequing · Visa debit', amount: -4.85, wallets: ['chequing'] },
    { id: 'a2', ts: daysAgo(0, 7, 2), kind: 'dividend', title: 'RY dividend', subtitle: 'TFSA · Trading', amount: 31.46, wallets: ['tfsa-trading'] },
    { id: 'a3', ts: daysAgo(1, 18, 40), kind: 'spend', title: 'Loblaws', subtitle: 'Chequing · Visa debit', amount: -86.12, wallets: ['chequing'] },
    { id: 'a4', ts: daysAgo(1, 12, 5), kind: 'spend', title: 'Spotify', subtitle: 'Chequing · Recurring', amount: -12.99, wallets: ['chequing'] },
    { id: 'a5', ts: daysAgo(2, 9, 30), kind: 'buy', title: 'Buy NVDA', subtitle: '2.5000 shares @ $192.30', amount: -480.75, wallets: ['tfsa-trading'] },
    { id: 'a6', ts: daysAgo(3, 13, 22), kind: 'spend', title: 'Presto', subtitle: 'Chequing · Visa debit', amount: -20.0, wallets: ['chequing'] },
    { id: 'a7', ts: daysAgo(4, 8, 0), kind: 'deposit', title: 'Payroll deposit', subtitle: 'Chequing · Direct deposit', amount: 3420.55, wallets: ['chequing'] },
    { id: 'a8', ts: daysAgo(4, 8, 5), kind: 'transfer', title: 'Transfer', subtitle: 'Chequing → TFSA · Automated portfolio', amount: 2500, wallets: ['chequing', 'tfsa-auto'] },
    { id: 'a9', ts: daysAgo(6, 11, 12), kind: 'buy', title: 'Buy XEQT', subtitle: '20.0000 shares @ $38.94', amount: -778.8, wallets: ['tfsa-trading'] },
    { id: 'a10', ts: daysAgo(8, 19, 3), kind: 'spend', title: 'Uber Eats', subtitle: 'Chequing · Visa debit', amount: -34.67, wallets: ['chequing'] },
    { id: 'a11', ts: daysAgo(10, 10, 0), kind: 'interest', title: 'Interest', subtitle: 'Chequing · Monthly interest', amount: 4.91, wallets: ['chequing'] },
    { id: 'a12', ts: daysAgo(12, 9, 45), kind: 'sell', title: 'Sell TSLA', subtitle: '2.0000 shares @ $421.10', amount: 842.2, wallets: ['tfsa-trading'] },
    { id: 'a13', ts: daysAgo(17, 14, 20), kind: 'transfer', title: 'Deposit', subtitle: `${EXTERNAL_NAME} → TFSA · Trading`, amount: 2000, wallets: ['tfsa-trading'] },
    { id: 'a14', ts: daysAgo(21, 8, 0), kind: 'deposit', title: 'Payroll deposit', subtitle: 'Chequing · Direct deposit', amount: 3420.55, wallets: ['chequing'] },
    { id: 'a16', ts: daysAgo(9, 10, 0), kind: 'interest', title: 'Interest', subtitle: 'Savings · Monthly interest', amount: 38.41, wallets: ['savings'] },
    { id: 'a17', ts: daysAgo(14, 9, 15), kind: 'transfer', title: 'Transfer', subtitle: 'Chequing → Savings', amount: 1500, wallets: ['chequing', 'savings'] },
    { id: 'a15', ts: daysAgo(27, 16, 8), kind: 'buy', title: 'Buy SHOP', subtitle: '12.0000 shares @ $161.20', amount: -1934.4, wallets: ['tfsa-trading'] },
  ]
}

export interface Notice {
  id: string
  title: string
  body: string
  when: string
}

export const NOTICES: Notice[] = [
  { id: 'n1', title: 'Dividend received', body: 'You received $3.54 from your RY shares.', when: 'Today' },
  { id: 'n2', title: 'Your deposit has arrived', body: 'Your $2,140.55 payroll deposit is in Chequing.', when: '4 days ago' },
  { id: 'n3', title: 'Check your TFSA room', body: 'Contribution room resets on January 1. Make the most of this year\'s limit before it does.', when: '1 week ago' },
  { id: 'n4', title: 'Welcome to Wealth', body: 'This is a demo app. Tap around, nothing here is real.', when: '2 weeks ago' },
]
