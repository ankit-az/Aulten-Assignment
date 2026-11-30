const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * Describes a deadline relative to `now`:
 *   { label: 'Overdue by 5h', tone: 'overdue' }
 *   { label: 'Due in 3h',     tone: 'soon' }      within the next 24 hours
 *   { label: 'Due Mon 1 Dec', tone: 'later' }
 *   { label: 'No deadline',   tone: 'none' }
 */
export function describeDue(dueAt, now) {
  if (!dueAt) return { label: 'No deadline', tone: 'none' }
  const msLeft = Date.parse(dueAt) - now.getTime()
  if (msLeft < 0) return { label: `Overdue by ${formatSpan(-msLeft)}`, tone: 'overdue' }
  if (msLeft <= DAY) return { label: `Due in ${formatSpan(msLeft)}`, tone: 'soon' }
  return { label: `Due ${formatDay(dueAt)}`, tone: 'later' }
}

// 45m, 5h, 3d: short enough for a compact list.
export function formatSpan(ms) {
  const minutes = Math.round(ms / MINUTE)
  if (minutes < 60) return `${Math.max(1, minutes)}m`
  const hours = Math.round(ms / HOUR)
  if (hours < 48) return `${hours}h`
  return `${Math.round(ms / DAY)}d`
}

export function formatDay(iso) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

// Error messages come from several places; make sure each reads as a sentence.
export function sentence(text) {
  const trimmed = String(text).trim()
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`
}

export function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}
