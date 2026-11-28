import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { apiFetch } from '../api.js'
import { saveParticipant, getParticipant, clearParticipant } from '../storage.js'
import { useParticipantStatus } from '../hooks/useParticipantStatus.js'

function ExistingParticipant({ session, onLeave }) {
  const { me, invalid, closed, removed } = useParticipantStatus(session.token)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function leave() {
    setBusy(true)
    try {
      if (!invalid && !closed && !removed) await apiFetch('/participants/me', { method: 'DELETE', token: session.token })
      onLeave()
    } catch (err) {
      if (err.status === 401) return onLeave()
      setError(err.message)
      setBusy(false)
    }
  }
  const ended = invalid || closed || removed
  return <div className="center-page">
    <h1>{ended ? 'Your previous session has ended' : "You're already in a room"}</h1>
    <p className="lead">Room <strong>{session.roomCode}</strong> as <strong>{session.name}</strong>.</p>
    <div className="stack">
      {!ended && <Link className="btn btn-primary btn-lg" to="/result">Go to my result</Link>}
      {me?.leaveLocked && !ended ? <p className="notice">Leaving is locked. Ask your host if you need to leave.</p> :
        <button className="btn btn-ghost" disabled={busy || (!me && !ended)} onClick={leave}>{ended ? 'Join another room' : 'Leave and join as someone else'}</button>}
    </div>
    {error && <p role="alert" className="error">{error}</p>}
  </div>
}

export default function JoinPage() {
  const params = useParams()
  const navigate = useNavigate()
  const [existing, setExisting] = useState(getParticipant)
  const [code, setCode] = useState((params.code ?? '').toUpperCase())
  const [name, setName] = useState('')
  const [answers, setAnswers] = useState({})
  const [lookup, setLookup] = useState(null)
  const [retry, setRetry] = useState(0)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')
  const validCode = /^[A-Z0-9]{4,6}$/.test(code)
  useEffect(() => {
    if (!validCode || existing) return
    let ignore = false
    const timer = setTimeout(() => {
      apiFetch(`/rooms/${code}/join`).then((data) => {
        if (!ignore) setLookup({ code, ...data })
      }).catch((err) => {
        if (!ignore) setLookup({ code, error: err.message })
      })
    }, 180)
    return () => { ignore = true; clearTimeout(timer) }
  }, [code, retry, existing, validCode])
  const form = lookup?.code === code ? lookup : null
  async function submit(event) {
    event.preventDefault()
    if (!form?.fields) return
    setJoining(true)
    setError('')
    try {
      const values = Object.fromEntries(form.fields.map((f) => [f.id, answers[f.id] ?? '']))
      const me = await apiFetch(`/rooms/${code}/join`, { method: 'POST', body: { name: name.trim(), answers: values, revision: form.revision } })
      saveParticipant({ token: me.token, roomCode: me.roomCode, name: me.name, pin: me.pin })
      navigate('/result', { replace: true })
    } catch (err) {
      setError(err.message)
      if (err.code === 'FIELDS_CHANGED') { setLookup(null); setRetry((v) => v + 1) }
      setJoining(false)
    }
  }
  if (existing) return <ExistingParticipant session={existing} onLeave={() => { clearParticipant(); setExisting(null) }} />
  return <div className="center-page">
    <h1>Join a room</h1>
    <form className="form" onSubmit={submit}>
      <label className="field"><span className="field-label">Room code</span>
        <input className="input input-code" value={code} onChange={(e) => {
          setCode(e.target.value.trim().toUpperCase()); setLookup(null); setAnswers({}); setError('')
        }} maxLength={6} placeholder="e.g. XK4P" autoCapitalize="characters" spellCheck={false} required />
      </label>
      {form?.error && <div className="field-hint" role="status">{form.error}{' '}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRetry((v) => v + 1)}>Retry</button></div>}
      <label className="field"><span className="field-label">Your name</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" required />
      </label>
      {Boolean(form?.fields?.length) && <p className="field-hint">Your answers below are visible to the host and master admin.</p>}
      {form?.fields?.map((field) => <label className="field" key={field.id}>
        <span className="field-label">{field.label} <small>{field.required ? '(required)' : '(optional)'}</small></span>
        {field.choices ? <select className="input" required={field.required} value={answers[field.id] ?? ''}
          onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })}>
          <option value="">Select an answer</option>{field.choices.map((option) => <option key={option}>{option}</option>)}
        </select> : <input className="input" maxLength={120} required={field.required} value={answers[field.id] ?? ''}
          onChange={(e) => setAnswers({ ...answers, [field.id]: e.target.value })} />}
      </label>)}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary btn-lg" type="submit" disabled={joining || !form?.fields}>
        {joining ? 'Joining…' : validCode && !form ? 'Checking room…' : 'Join'}
      </button>
    </form>
  </div>
}
