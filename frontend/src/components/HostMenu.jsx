import { useEffect, useRef, useState } from 'react'
import { Link, useMatch, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'

export default function HostMenu() {
  const { username, role, logout } = useAuth()
  const room = useMatch('/present/:code/*')?.params.code
  const menu = useRef(null)
  const navigate = useNavigate()
  const [error, setError] = useState('')
  useEffect(() => {
    function outside(e) {
      if (menu.current?.open && !menu.current.contains(e.target)) menu.current.open = false
    }
    function escape(e) {
      if (e.key === 'Escape' && menu.current?.open) {
        menu.current.open = false
        menu.current.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [])
  function close() { if (menu.current) menu.current.open = false }
  async function signOut() {
    try { await logout(); navigate('/') } catch { setError('Sign-out failed. Please try again.') }
  }
  return <details className="host-menu" ref={menu}>
    <summary className="btn btn-ghost btn-sm">Host menu <span aria-hidden="true">▾</span></summary>
    <nav className="host-menu-panel" aria-label="Host navigation">
      <span className="menu-account">{username}</span>
      {room && <>
        <Link onClick={close} to={`/present/${room}/display`}>Enter presentation mode</Link>
        <Link onClick={close} to={`/present/${room}`}>Room controls</Link>
        <Link onClick={close} to={`/present/${room}/pins`}>Private participant table</Link>
      </>}
      <Link onClick={close} to="/present">{role === 'admin' ? 'All rooms' : 'My rooms'}</Link>
      <Link onClick={close} to="/">Main page</Link>
      <button type="button" onClick={signOut}>Sign out</button>
      {error && <p className="error" role="alert">{error}</p>}
    </nav>
  </details>
}
