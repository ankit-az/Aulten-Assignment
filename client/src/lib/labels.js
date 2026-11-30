import { Circle, CircleCheck, CircleDot, CirclePause } from 'lucide-react'

// Display names, colours and icons for the values the API returns.
// Tailwind only generates classes it can find written out in full, so every
// class name below is a complete string, never built from pieces.

export const SOURCES = {
  crm: { label: 'CRM', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
  helpdesk: { label: 'Helpdesk', badge: 'bg-teal-50 text-teal-700 ring-teal-600/20' },
}

export const PRIORITIES = {
  urgent: { label: 'Urgent', badge: 'bg-red-50 text-red-700 ring-red-600/20', stripe: 'border-l-red-500' },
  high: { label: 'High', badge: 'bg-orange-50 text-orange-700 ring-orange-600/20', stripe: 'border-l-orange-400' },
  medium: { label: 'Medium', badge: 'bg-amber-50 text-amber-800 ring-amber-600/20', stripe: 'border-l-amber-300' },
  low: { label: 'Low', badge: 'bg-slate-100 text-slate-600 ring-slate-500/20', stripe: 'border-l-slate-300' },
  none: { label: null, badge: '', stripe: 'border-l-slate-200' },
}

export const STATUSES = {
  todo: { label: 'To do', icon: Circle, className: 'text-slate-600' },
  in_progress: { label: 'In progress', icon: CircleDot, className: 'text-blue-700' },
  waiting: { label: 'Waiting', icon: CirclePause, className: 'text-violet-700' },
  done: { label: 'Done', icon: CircleCheck, className: 'text-emerald-700' },
}

export const DUE_TONES = {
  overdue: 'font-medium text-red-700',
  soon: 'font-medium text-amber-700',
  later: 'text-slate-600',
  none: 'text-slate-400',
}
