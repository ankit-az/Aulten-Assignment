import { FlaskConical } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fetchMockStatus, setMockMode } from '../api.js'
import { focusRing } from './ui.jsx'

const SYSTEMS = [
  { id: 'crm', label: 'CRM API' },
  { id: 'helpdesk', label: 'Helpdesk API' },
]

const MODES = [
  { value: 'up', label: 'Online' },
  { value: 'down', label: 'Down (503)' },
  { value: 'slow', label: 'Slow (times out)' },
]

// Demo-only panel that breaks the mock APIs on purpose to show the error
// handling. It hides itself when the server runs without mocks.
export function OutageSimulator({ onChange }) {
  const [modes, setModes] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchMockStatus(controller.signal)
      .then(setModes)
      // No mock systems (ENABLE_MOCKS=false): the panel simply stays hidden.
      .catch(() => {})
    return () => controller.abort()
  }, [])

  if (!modes) return null

  async function changeMode(system, mode) {
    setError(null)
    try {
      setModes(await setMockMode(system, mode))
      onChange()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <details className="group rounded-lg border border-slate-200 bg-white">
      <summary className={`flex cursor-pointer items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-slate-700 ${focusRing}`}>
        <FlaskConical className="size-4 text-slate-500" aria-hidden="true" />
        Demo controls: simulate an API outage
      </summary>
      <div className="space-y-4 border-t border-slate-200 px-4 py-4">
        <p className="text-sm text-slate-600">
          Break a mock system to see how the dashboard copes. <em>Down</em> makes it answer HTTP 503; <em>Slow</em> makes it
          hang until the server’s timeout gives up on it.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {SYSTEMS.map((system) => (
            <fieldset key={system.id}>
              <legend className="text-sm font-medium text-slate-700">{system.label}</legend>
              <div className="mt-2 inline-flex flex-wrap gap-1 rounded-lg border border-slate-300 p-1">
                {MODES.map((mode) => (
                  <label
                    key={mode.value}
                    className="cursor-pointer rounded-md px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 has-checked:bg-slate-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-600"
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={`mode-${system.id}`}
                      value={mode.value}
                      checked={modes[system.id] === mode.value}
                      onChange={() => changeMode(system.id, mode.value)}
                    />
                    {mode.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
      </div>
    </details>
  )
}
