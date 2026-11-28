import { useState } from 'react'
import { apiFetch } from '../api.js'

function customId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return 'f_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function FieldEditor({ fields, onChange, existing = [] }) {
  function update(id, changes) {
    onChange(fields.map((field) => field.id === id ? { ...field, ...changes } : field))
  }
  function add(gender) {
    onChange([...fields, { id: gender ? 'gender' : customId(), label: gender ? 'Gender' : '', required: false, active: true }])
  }
  return (
    <fieldset className="room-fields">
      <legend>Participant questions</legend>
      <p className="field-hint">Answers appear in your private participant table. Choose what matched participants may see.</p>
      {fields.map((field) => (
        <div className="question-row" key={field.id}>
          {field.id === 'gender' ? <strong>Gender</strong> : (
            <label className="field">
              <span className="field-label">Question label</span>
              <input className="input" value={field.label} maxLength={60} placeholder="e.g. Team"
                onChange={(e) => update(field.id, { label: e.target.value })} />
            </label>
          )}
          <div className="question-options">
            {existing.includes(field.id) && <label><input type="checkbox" checked={field.active}
              onChange={(e) => update(field.id, { active: e.target.checked })} /> Ask at join</label>}
            <label><input type="checkbox" checked={field.required} disabled={!field.active}
              onChange={(e) => update(field.id, { required: e.target.checked })} /> Required</label>
            <label><input type="checkbox" checked={field.shareWithMatch === true}
              onChange={(e) => update(field.id, { shareWithMatch: e.target.checked })} /> Share with matched participant</label>
            {!existing.includes(field.id) && <button type="button" className="btn btn-ghost btn-sm"
              onClick={() => onChange(fields.filter((f) => f.id !== field.id))}>Remove question</button>}
          </div>
        </div>
      ))}
      <div className="question-options">
        {!fields.some((f) => f.id === 'gender') && fields.length < 8 && (
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => add(true)}>Add gender</button>
        )}
        {fields.length < 8 && <button className="btn btn-ghost btn-sm" type="button" onClick={() => add(false)}>Add custom question</button>}
      </div>
    </fieldset>
  )
}

export function RoomQuestionSettings({ room, refresh }) {
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await apiFetch(`/rooms/${room.code}/fields`, { method: 'PUT', body: { fields: draft.fields, revision: draft.revision } })
      await refresh()
      setDraft(null)
    } catch (err) {
      if (err.status === 409) await refresh()
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  if (!draft) return <button type="button" className="btn btn-ghost" onClick={() => {
    setError('')
    setDraft({ fields: room.fields, original: room.fields.map((f) => f.id), revision: room.fieldsRevision })
  }}>Edit join questions</button>
  return (
    <form onSubmit={save} className="question-settings">
      <FieldEditor fields={draft.fields} existing={draft.original} onChange={(fields) => setDraft({ ...draft, fields })} />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="question-options">
        <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save questions'}</button>
        <button className="btn btn-ghost btn-sm" type="button" disabled={busy} onClick={() => setDraft(null)}>Cancel</button>
      </div>
    </form>
  )
}
