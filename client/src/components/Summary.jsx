import { summarize } from '../lib/summary.js'

export function Summary({ tasks, now }) {
  const counts = summarize(tasks, now)
  const tiles = [
    { label: 'Open tasks', value: counts.open },
    { label: 'Overdue', value: counts.overdue, highlight: counts.overdue > 0 },
    { label: 'Due in next 24h', value: counts.dueSoon },
    { label: 'Urgent priority', value: counts.urgent, highlight: counts.urgent > 0 },
  ]

  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <dt className="text-sm text-slate-500">{tile.label}</dt>
          <dd className={`mt-1 text-2xl font-semibold tabular-nums ${tile.highlight ? 'text-red-700' : 'text-slate-900'}`}>
            {tile.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
