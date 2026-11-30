import { CircleAlert, Inbox, RefreshCw, SearchX } from 'lucide-react'
import { sentence } from '../lib/format.js'
import { Button } from './ui.jsx'

export function LoadingState() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        Loading tasks…
      </p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="h-18.5 rounded-lg border border-slate-200 bg-white" />
        ))}
      </div>
      <ul className="mt-6 space-y-2">
        {[0, 1, 2, 3, 4].map((key) => (
          <li key={key} className="rounded-lg border border-slate-200 bg-white px-4 py-4">
            <div className="h-3 w-28 rounded bg-slate-200 motion-safe:animate-pulse" />
            <div className="mt-3 h-4 w-2/3 rounded bg-slate-200 motion-safe:animate-pulse" />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ErrorState({ error, isLoading, onRetry }) {
  const failedSources = error.sources?.filter((source) => !source.ok) ?? []
  return (
    <div role="alert" className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-8 text-center">
      <CircleAlert className="mx-auto size-10 text-red-500" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-semibold text-slate-900">Couldn’t load tasks</h2>
      <p className="mt-2 text-sm text-slate-600">{sentence(error.message)}</p>
      {failedSources.length > 0 && (
        <ul className="mt-4 space-y-1 rounded-lg bg-slate-50 p-3 text-left text-sm text-slate-700">
          {failedSources.map((source) => (
            <li key={source.id}>{sentence(source.error)}</li>
          ))}
        </ul>
      )}
      <Button className="mt-6" onClick={onRetry} aria-busy={isLoading}>
        <RefreshCw className={`size-4 ${isLoading ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
        Try again
      </Button>
    </div>
  )
}

export function EmptyState({ filtered, onClear }) {
  const Icon = filtered ? SearchX : Inbox
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <Icon className="mx-auto size-8 text-slate-400" aria-hidden="true" />
      <h2 className="mt-3 font-semibold text-slate-900">{filtered ? 'No tasks match these filters' : 'No tasks right now'}</h2>
      <p className="mt-1 text-sm text-slate-600">
        {filtered
          ? 'Try another employee or status, or clear the filters to see every task.'
          : 'Nothing is waiting in the CRM or the Helpdesk at the moment.'}
      </p>
      {filtered && (
        <Button className="mt-5" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  )
}
