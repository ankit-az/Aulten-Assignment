import { Clock, ExternalLink, UserX } from 'lucide-react'
import { describeDue, formatDateTime, formatDay, initials } from '../lib/format.js'
import { DUE_TONES, PRIORITIES, SOURCES, STATUSES } from '../lib/labels.js'
import { Badge, focusRing } from './ui.jsx'

// One grid template shared by the column headings and every row, so they line
// up on wide screens. Below `md` each row becomes a stacked card instead.
const COLUMNS = 'md:grid md:grid-cols-[minmax(0,1fr)_11rem_8rem_10rem] md:items-center md:gap-4'

export function TaskList({ tasks, now }) {
  return (
    <section aria-labelledby="tasks-heading">
      <h2 id="tasks-heading" className="sr-only">
        Tasks
      </h2>
      <div aria-hidden="true" className={`hidden pr-4 pb-2 pl-5 text-xs font-medium tracking-wide text-slate-500 uppercase ${COLUMNS}`}>
        <span>Task</span>
        <span>Assignee</span>
        <span>Status</span>
        <span>Due</span>
      </div>
      <ul className="space-y-2">
        {tasks.map((task) => (
          <TaskRow key={task.id} task={task} now={now} />
        ))}
      </ul>
    </section>
  )
}

function TaskRow({ task, now }) {
  const priority = PRIORITIES[task.priority.level] ?? PRIORITIES.low
  const source = SOURCES[task.source] ?? { label: task.source, badge: 'bg-slate-100 text-slate-700 ring-slate-500/20' }
  const status = STATUSES[task.status] ?? STATUSES.todo
  const StatusIcon = status.icon
  const isDone = task.status === 'done'
  // A finished task is not "overdue", so its deadline is shown plainly.
  const due = isDone ? { label: task.dueAt ? `Due ${formatDay(task.dueAt)}` : 'No deadline', tone: 'none' } : describeDue(task.dueAt, now)

  return (
    <li className={`rounded-lg border border-l-4 border-slate-200 bg-white px-4 py-3 ${priority.stripe} ${COLUMNS}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {priority.label && <Badge className={priority.badge}>{priority.label}</Badge>}
          <Badge className={source.badge}>{source.label}</Badge>
          <span className="font-mono text-xs text-slate-500">{task.reference}</span>
        </div>
        <a
          href={task.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`group mt-1.5 inline-block rounded-sm font-medium hover:text-indigo-700 hover:underline ${focusRing} ${isDone ? 'text-slate-500' : 'text-slate-900'}`}
        >
          {task.title}
          <ExternalLink
            className="ml-1.5 inline size-3.5 align-[-1px] text-slate-400 group-hover:text-indigo-600"
            aria-hidden="true"
          />
          <span className="sr-only"> (opens in {source.label}, new tab)</span>
        </a>
        {task.context && <p className="mt-0.5 truncate text-sm text-slate-500">{task.context}</p>}
      </div>

      {/* On wide screens `md:contents` dissolves this wrapper so its children become grid columns. */}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm md:contents">
        <Assignee employee={task.employee} />
        <span className={`inline-flex items-center gap-1.5 ${status.className}`}>
          <StatusIcon className="size-4 shrink-0" aria-hidden="true" />
          {status.label}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 ${DUE_TONES[due.tone]}`}
          title={task.dueAt ? formatDateTime(task.dueAt) : undefined}
        >
          <Clock className="size-4 shrink-0" aria-hidden="true" />
          {due.label}
        </span>
      </div>
    </li>
  )
}

function Assignee({ employee }) {
  if (!employee) {
    return (
      <span className="inline-flex items-center gap-1.5 text-slate-500">
        <UserX className="size-4 shrink-0" aria-hidden="true" />
        Unassigned
      </span>
    )
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-2 text-slate-700">
      <span
        aria-hidden="true"
        className="grid size-6 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600"
      >
        {initials(employee.name)}
      </span>
      <span className="truncate">{employee.name}</span>
    </span>
  )
}
