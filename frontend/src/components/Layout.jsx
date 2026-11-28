import { Link, Outlet, useLocation, useMatch } from 'react-router'
import ServerStatus from './ServerStatus.jsx'
import { useAuth } from '../auth/AuthContext.js'
import BackgroundShapes from './BackgroundShapes.jsx'
import HostMenu from './HostMenu.jsx'

export default function Layout() {
  const { status } = useAuth()
  const { pathname } = useLocation()
  const presenting = Boolean(useMatch('/present/:code/display')) && status === 'in'
  return <div className={presenting ? 'app display-mode' : 'app'}>
    <BackgroundShapes />
    {!presenting && <header className="app-header">
      <div className="brand"><Link to="/" className="logo">
        <span className="logo-dots" aria-hidden="true" /><span className="brand-divider" aria-hidden="true" />
        <img className="church-logo" src="/jesus-house-exeter-logo.png" alt="Jesus House Exeter, The Redeemed Christian Church of God" width="213" height="256" />
        Pairly
      </Link></div>
      {status === 'in' && <HostMenu key={pathname} />}
    </header>}
    <main className="app-main"><Outlet /></main>
    {!presenting && <footer className="app-footer"><ServerStatus /></footer>}
  </div>
}
