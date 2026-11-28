import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { apiFetch, onLoginRequired } from '../api.js'
import { AuthContext } from './AuthContext.js'

const loggedOut = { status: 'out', username: null, role: null, workspace: null, expired: false }

export default function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ ...loggedOut, status: 'checking', entraEnabled: false })
  const sequence = useRef(0)
  useEffect(() => {
    let active = true
    async function check() {
      const id = ++sequence.current
      try {
        const data = await apiFetch('/auth/me')
        if (!active || id !== sequence.current) return
        setAuth((prev) => data.loggedIn ? { ...data, status: 'in', expired: false } :
          { ...loggedOut, expired: prev.expired, entraEnabled: data.entraEnabled })
      } catch {
        if (active && id === sequence.current) setAuth((prev) => prev.status === 'checking' ? { ...prev, status: 'out' } : prev)
      }
    }
    check()
    window.addEventListener('focus', check)
    const unsubscribe = onLoginRequired(() => {
      sequence.current++
      setAuth((prev) => ({ ...loggedOut, expired: true, entraEnabled: prev.entraEnabled }))
    })
    return () => { active = false; window.removeEventListener('focus', check); unsubscribe() }
  }, [])
  const login = useCallback(async (username, password) => {
    const data = await apiFetch('/auth/login', { method: 'POST', body: { username, password } })
    sequence.current++
    setAuth((prev) => ({ ...prev, ...data, status: 'in', expired: false }))
  }, [])
  const logout = useCallback(async () => {
    await apiFetch('/auth/logout', { method: 'POST' })
    sequence.current++
    setAuth((prev) => ({ ...loggedOut, entraEnabled: prev.entraEnabled }))
  }, [])
  const value = useMemo(() => ({ ...auth, login, logout }), [auth, login, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}
