/*
 * Priority score = urgency points + deadline points. Two small tables keep the
 * ranking easy to explain and to tune:
 *
 *   urgency   critical 60   high 40   medium 20   low 0
 *   deadline  overdue 50    within 24h 40   within 3 days 25   within 7 days 10   later / none 0
 *
 *   score >= 80 -> urgent   >= 55 -> high   >= 30 -> medium   else low
 *
 * So a critical task is always at least "high", an overdue task is never
 * "low", and an urgent label needs both real urgency and a close deadline.
 */
export const URGENCY_POINTS = { critical: 60, high: 40, medium: 20, low: 0 }

const HOUR_MS = 60 * 60 * 1000

export function deadlinePoints(dueAt, now) {
  if (!dueAt) return 0
  const hoursLeft = (Date.parse(dueAt) - now.getTime()) / HOUR_MS
  if (hoursLeft < 0) return 50
  if (hoursLeft <= 24) return 40
  if (hoursLeft <= 72) return 25
  if (hoursLeft <= 168) return 10
  return 0
}

export function priorityLevel(score) {
  if (score >= 80) return 'urgent'
  if (score >= 55) return 'high'
  if (score >= 30) return 'medium'
  return 'low'
}

// Finished work needs no ranking: it gets level "none" and sinks to the bottom.
export function prioritize(task, now) {
  if (task.status === 'done') return { score: 0, level: 'none' }
  const score = (URGENCY_POINTS[task.urgency] ?? URGENCY_POINTS.medium) + deadlinePoints(task.dueAt, now)
  return { score, level: priorityLevel(score) }
}

// Open tasks first, then highest score, then earliest deadline (no deadline
// last), then title so the order is stable between refreshes.
export function compareTasks(a, b) {
  const aDone = a.status === 'done'
  const bDone = b.status === 'done'
  if (aDone !== bDone) return aDone ? 1 : -1
  if (a.priority.score !== b.priority.score) return b.priority.score - a.priority.score
  const byDeadline = dueTime(a) - dueTime(b)
  if (byDeadline) return byDeadline
  return a.title.localeCompare(b.title)
}

function dueTime(task) {
  return task.dueAt ? Date.parse(task.dueAt) : Number.MAX_SAFE_INTEGER
}
