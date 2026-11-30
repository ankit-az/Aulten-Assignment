import { fetchJson, SourceError } from './fetchJson.js'
import { keepValid, toEmployee, toIsoDate } from './normalize.js'

const STATUS = {
  new: 'todo',
  open: 'in_progress',
  pending: 'waiting',
  on_hold: 'waiting',
  solved: 'done',
  closed: 'done',
}

// Helpdesk priorities are P1 (highest) to P4.
const URGENCY = {
  1: 'critical',
  2: 'high',
  3: 'medium',
  4: 'low',
}

export function createHelpdeskSource({ apiUrl, appUrl, timeoutMs }) {
  return {
    id: 'helpdesk',
    name: 'Helpdesk',
    async fetchTasks() {
      const body = await fetchJson(`${apiUrl}/tickets`, { sourceName: 'Helpdesk', timeoutMs })
      if (!Array.isArray(body?.tickets)) {
        throw new SourceError('Helpdesk returned data in an unexpected format')
      }
      return keepValid(body.tickets.map((ticket) => normalizeHelpdeskTicket(ticket, appUrl)), 'Helpdesk')
    },
  }
}

// Returns null for a record too broken to show (no ID or no subject).
export function normalizeHelpdeskTicket(ticket, appUrl) {
  if (ticket?.id === undefined || ticket.id === null || !ticket.subject) return null
  return {
    id: `helpdesk-${ticket.id}`,
    source: 'helpdesk',
    reference: `#${ticket.id}`,
    title: ticket.subject,
    context: ticket.organization ?? null,
    employee: toEmployee(ticket.assignee?.email, ticket.assignee?.name),
    status: STATUS[ticket.status] ?? 'todo',
    urgency: URGENCY[ticket.priority] ?? 'medium',
    dueAt: toIsoDate(ticket.sla_due_at),
    url: `${appUrl}/tickets/${encodeURIComponent(ticket.id)}`,
  }
}
