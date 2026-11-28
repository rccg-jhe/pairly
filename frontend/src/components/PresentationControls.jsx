import { useEffect, useState } from 'react'
import { Link } from 'react-router'

export default function PresentationControls({ code }) {
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  const [error, setError] = useState('')
  useEffect(() => {
    const changed = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', changed)
    return () => {
      document.removeEventListener('fullscreenchange', changed)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])
  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      setError('')
    } catch { setError('Full screen is unavailable in this browser.') }
  }
  return <div className="display-toolbar">
    {error && <span role="status">{error}</span>}
    {document.fullscreenEnabled && <button className="btn btn-ghost btn-sm" onClick={toggle}>{full ? 'Leave full screen' : 'Full screen'}</button>}
    <Link className="btn btn-ghost btn-sm" to={`/present/${code}`}>Exit presentation</Link>
  </div>
}
