import { HashRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { StoreProvider } from './store'
import AccountDetail from './pages/AccountDetail'
import Activity from './pages/Activity'
import Discover from './pages/Discover'
import Home from './pages/Home'
import Invest from './pages/Invest'
import { Gifts, Notifications, Profile } from './pages/Misc'
import Move from './pages/Move'
import NetWorth from './pages/NetWorth'
import StockDetail from './pages/StockDetail'

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="invest" element={<Invest />} />
            <Route path="networth" element={<NetWorth />} />
            <Route path="account/:id" element={<AccountDetail />} />
            <Route path="discover" element={<Discover />} />
            <Route path="stock/:symbol" element={<StockDetail />} />
            <Route path="move" element={<Move />} />
            <Route path="activity" element={<Activity />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="gifts" element={<Gifts />} />
            <Route path="profile" element={<Profile />} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  )
}
