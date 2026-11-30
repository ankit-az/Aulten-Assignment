import { findEmployeeByEmail } from '../data/employees.js'

/*
 * Every source is converted into this one task shape, so the rest of the app
 * never needs to know where a task came from:
 *
 * {
 *   id:        'crm-ACT-1042'           unique across all sources
 *   source:    'crm' | 'helpdesk'
 *   reference: 'ACT-1042'               the ID people see in the source system
 *   title:     string
 *   context:   string | null            account or customer the task is for
 *   employee:  { id, name } | null      null = unassigned
 *   status:    'todo' | 'in_progress' | 'waiting' | 'done'
 *   urgency:   'critical' | 'high' | 'medium' | 'low'
 *   dueAt:     ISO date string | null
 *   url:       link to the task in its source application
 * }
 */

// Match a person to the employee directory. Someone missing from the directory
// (a contractor, say) still appears, under the name the source system gave.
export function toEmployee(email, fallbackName) {
  if (!email) return null
  const known = findEmployeeByEmail(email)
  if (known) return { id: known.id, name: known.name }
  return { id: String(email).toLowerCase(), name: fallbackName || String(email) }
}

// Adapters return null for records too broken to show. One bad record should
// not hide every other task from that source, so drop it and log it.
export function keepValid(tasks, sourceName) {
  const valid = tasks.filter(Boolean)
  if (valid.length < tasks.length) {
    console.warn(`${sourceName}: skipped ${tasks.length - valid.length} malformed record(s)`)
  }
  return valid
}

export function toIsoDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
