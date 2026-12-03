import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { TopBar } from '../components/ui'
import { NOTICES } from '../data'
import { Bank, Chevron, Copy, Doc, Gift as GiftIcon, Help, Lock, Logout, Eye } from '../icons'
import { useStore } from '../store'

const blank = <span style={{ width: 40 }} />

export function Notifications() {
  const { s, markNoticesRead } = useStore()
  useEffect(() => {
    const t = setTimeout(markNoticesRead, 800)
    return () => clearTimeout(t)
  }, [markNoticesRead])
  return (
    <div>
      <TopBar title="Notifications" onBack right={blank} />
      <div className="pad">
        <div className="card flush">
          {NOTICES.map((n, i) => (
            <div key={n.id} className="notice">
              {!s.noticesRead && i < 2 && <i className="unread" />}
              <div>
                <b>{n.title}</b>
                <p>{n.body}</p>
                <small>{n.when}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Gifts() {
  const { markGiftSeen, say } = useStore()
  useEffect(() => markGiftSeen(), [markGiftSeen])
  const code = 'WEALTH-4X7Q'
  return (
    <div>
      <TopBar title="Gifts" onBack right={blank} />
      <div className="pad">
        <div className="card gift-hero">
          <span className="gift-ic">
            <GiftIcon size={34} />
          </span>
          <h2>Give $25, get $25</h2>
          <p>Invite a friend. When they fund their first account, you both get $25.</p>
          <button
            className="code"
            onClick={() => {
              navigator.clipboard?.writeText(code).catch(() => undefined)
              say('Referral code copied')
            }}
          >
            <b>{code}</b>
            <Copy size={18} />
          </button>
          <button
            className="btn primary"
            onClick={() => {
              if (navigator.share) navigator.share({ title: 'Wealth', text: `Use my code ${code}` }).catch(() => undefined)
              else say('Sharing isn\u2019t available in this browser')
            }}
          >
            Share invite
          </button>
        </div>
        <div className="section-head">
          <h2>Your rewards</h2>
        </div>
        <div className="card">
          <p className="empty tight">No rewards yet. Invite a friend to get started.</p>
        </div>
      </div>
    </div>
  )
}

export function Profile() {
  const nav = useNavigate()
  const { s, toggleHide, reset, say } = useStore()
  const rows = [
    { icon: <Bank size={20} />, label: 'Linked bank accounts', sub: 'RBC Chequing ••4821' },
    { icon: <Lock size={20} />, label: 'Security', sub: 'Face ID, passcode' },
    { icon: <Doc size={20} />, label: 'Documents', sub: 'Statements, tax slips' },
    { icon: <Help size={20} />, label: 'Help & support', sub: 'Chat with a human' },
  ]
  return (
    <div>
      <TopBar title="Profile" onBack right={blank} />
      <div className="pad">
        <div className="profile-head">
          <span className="avatar">AM</span>
          <b>Alex Morgan</b>
          <small>alex.morgan@example.com</small>
        </div>

        <div className="card flush">
          <button className="list-row" onClick={toggleHide}>
            <span className="ic">
              <Eye size={20} />
            </span>
            <span className="row-main">
              <b>Hide balances</b>
              <small>Mask amounts across the app</small>
            </span>
            <span className={s.hide ? 'switch on' : 'switch'}>
              <i />
            </span>
          </button>
          {rows.map((r) => (
            <button key={r.label} className="list-row" onClick={() => say('Not part of this demo')}>
              <span className="ic">{r.icon}</span>
              <span className="row-main">
                <b>{r.label}</b>
                <small>{r.sub}</small>
              </span>
              <Chevron size={18} className="muted-icon" />
            </button>
          ))}
        </div>

        <div className="card flush" style={{ marginTop: 14 }}>
          <button
            className="list-row"
            onClick={() => {
              reset()
              say('Demo data reset')
              nav('/')
            }}
          >
            <span className="ic">
              <Doc size={20} />
            </span>
            <span className="row-main">
              <b>Reset demo data</b>
              <small>Restore the original balances</small>
            </span>
          </button>
          <button className="list-row" onClick={() => say('This is a demo, no one to sign out')}>
            <span className="ic">
              <Logout size={20} />
            </span>
            <span className="row-main">
              <b>Log out</b>
            </span>
          </button>
        </div>
        <p className="fine">Wealth demo · all data is fictional and stored only on this device.</p>
      </div>
    </div>
  )
}
