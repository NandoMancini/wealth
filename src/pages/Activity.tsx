import { useState } from 'react'
import { ActivityList } from '../components/ActivityList'
import { Empty } from '../components/ui'
import { useStore } from '../store'
import { TopBar } from '../components/ui'

const FILTERS = [
  { id: 'all', label: 'All', kinds: null },
  { id: 'spend', label: 'Spending', kinds: ['spend', 'deposit', 'interest'] },
  { id: 'invest', label: 'Investing', kinds: ['buy', 'sell', 'dividend'] },
  { id: 'transfer', label: 'Transfers', kinds: ['transfer'] },
] as const

export default function Activity() {
  const { s } = useStore()
  const [f, setF] = useState<(typeof FILTERS)[number]['id']>('all')
  const filter = FILTERS.find((x) => x.id === f)!
  const items = [...s.activity].sort((a, b) => b.ts - a.ts).filter((a) => !filter.kinds || (filter.kinds as readonly string[]).includes(a.kind))
  return (
    <div>
      <TopBar title="Activity" />
      <div className="chips">
        {FILTERS.map((x) => (
          <button key={x.id} className={x.id === f ? 'chip on' : 'chip'} onClick={() => setF(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="pad">{items.length ? <ActivityList items={items} /> : <Empty>Nothing here yet.</Empty>}</div>
    </div>
  )
}
