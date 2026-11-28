import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext.js'

// New hosts register on their first successful single-tenant Microsoft sign-in.
// Shown by <RequireLogin> in place of any presenter page.
export default function LoginPage() {
  const { login, expired, entraEnabled } = useAuth()
  const { pathname, search } = useLocation()
  const ssoError = new URLSearchParams(search).get('ssoError')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!username.trim() || !password) {
      return setError('Enter your username and password.')
    }
    setBusy(true)
    setError(null)
    try {
      await login(username.trim(), password)
      // Success: RequireLogin now shows the page you asked for, and this form disappears.
    } catch (err) {
      setError(err.message)
      setPassword('') // a wrong password shouldn't stay in the box
      setBusy(false)
    }
  }

  return (
    <div className="center-page">
      {expired && (
        <p className="notice" role="status">
          Your login has ended. Please log in again.
        </p>
      )}

      <h1>Host sign-in</h1>
      {ssoError && <p role="alert" className="error">{ssoError === 'expired' ? 'Your sign-in expired. Please start again.' :
        ssoError === 'unavailable' ? 'Microsoft sign-in is unavailable. Please contact your administrator.' :
        'Sign-in could not be completed. Choose an account from the permitted organisation and try again.'}</p>}
      {entraEnabled && <div className="sso-entry">
        <a className="btn btn-primary btn-lg" href={`/api/auth/entra/start?returnTo=${encodeURIComponent(pathname)}`}>Continue with Microsoft</a>
        <p className="field-hint">Your first sign-in creates your host workspace.</p>
      </div>}
      <h2 className="admin-signin">Master admin sign-in</h2>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field-label">Username</span>
          <input
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            // These help password managers fill in the right boxes.
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            autoFocus={!entraEnabled}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Password</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="muted login-guest">
        Here to take part? You don't need to log in: <Link to="/join">join a room</Link> with its code.
      </p>
    </div>
  )
}
