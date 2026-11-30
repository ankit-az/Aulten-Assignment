export const DEFAULT_FILTERS = { employee: 'all', status: 'all' }

export const UNASSIGNED = 'unassigned'

export const STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'open', label: 'Open (not done)' },
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'done', label: 'Done' },
]

// Filtering keeps the server's priority order, so it never needs re-sorting.
export function filterTasks(tasks, { employee, status }) {
  return tasks.filter((task) => matchesEmployee(task, employee) && matchesStatus(task, status))
}

export function hasActiveFilters(filters) {
  return filters.employee !== DEFAULT_FILTERS.employee || filters.status !== DEFAULT_FILTERS.status
}

function matchesEmployee(task, employee) {
  if (employee === 'all') return true
  if (employee === UNASSIGNED) return task.employee === null
  return task.employee?.id === employee
}

function matchesStatus(task, status) {
  if (status === 'all') return true
  if (status === 'open') return task.status !== 'done'
  return task.status === status
}
