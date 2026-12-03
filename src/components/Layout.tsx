import { Outlet, useLocation } from 'react-router-dom'
import { TabBar, Toast } from './ui'

export default function Layout() {
  const { pathname } = useLocation()
  const hideTabs = pathname.startsWith('/stock') || pathname.startsWith('/profile') || pathname.startsWith('/notifications') || pathname.startsWith('/gifts')
  return (
    <div className="stage">
      <div className="app">
        <div className="screen" key={pathname}>
          <Outlet />
        </div>
        {!hideTabs && <TabBar />}
        <Toast />
      </div>
    </div>
  )
}
