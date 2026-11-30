import { RefreshCw } from 'lucide-react'
import { formatTime } from '../lib/format.js'
import { Button } from './ui.jsx'

export function Header({ data, isLoading, onRefresh }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Employee Task Dashboard</h1>
          <p className="mt-0.5 text-sm text-slate-500">CRM and Helpdesk tasks in one list, ranked by deadline and urgency</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {data && <SourceChips sources={data.sources} />}
          {data && (
            <p className="text-sm text-slate-500">
              Updated <time dateTime={data.generatedAt}>{formatTime(data.generatedAt)}</time>
            </p>
          )}
          <Button onClick={onRefresh} aria-busy={isLoading}>
            <RefreshCw className={`size-4 ${isLoading ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>
    </header>
  )
}

function SourceChips({ sources }) {
  return (
    <ul className="flex items-center gap-2" aria-label="Source systems">
      {sources.map((source) => (
        <li
          key={source.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700"
        >
          <span className={`size-2 rounded-full ${source.ok ? 'bg-emerald-500' : 'bg-red-500'}`} aria-hidden="true" />
          {source.name}
          <span className="text-slate-500">
            {source.ok ? (
              <>
                {source.taskCount}
                <span className="sr-only"> tasks</span>
              </>
            ) : (
              'offline'
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
