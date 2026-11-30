import { fetchJson, SourceError } from './fetchJson.js'
import { keepValid, toEmployee, toIsoDate } from './normalize.js'

const STATUS = {
  'Not Started': 'todo',
  'In Progress': 'in_progress',
  'Waiting on Customer': 'waiting',
  Deferred: 'waiting',
  Completed: 'done',
}

const URGENCY = {
  Urgent: 'critical',
  High: 'high',
  Normal: 'medium',
  Low: 'low',
}

export function createCrmSource({ apiUrl, appUrl, timeoutMs }) {
  return {
    id: 'crm',
    name: 'CRM',
    async fetchTasks() {
      const body = await fetchJson(`${apiUrl}/activities`, { sourceName: 'CRM', timeoutMs })
      if (!Array.isArray(body?.data)) {
        throw new SourceError('CRM returned data in an unexpected format')
      }
      return keepValid(body.data.map((activity) => normalizeCrmActivity(activity, appUrl)), 'CRM')
    },
  }
}

// Returns null for a record too broken to show (no ID or no title).
export function normalizeCrmActivity(activity, appUrl) {
  if (!activity?.activityId || !activity.subject) return null
  return {
    id: `crm-${activity.activityId}`,
    source: 'crm',
    reference: activity.activityId,
    title: activity.subject,
    context: activity.account ?? null,
    employee: toEmployee(activity.ownerEmail),
    status: STATUS[activity.status] ?? 'todo',
    urgency: URGENCY[activity.priority] ?? 'medium',
    dueAt: toIsoDate(activity.dueDate),
    url: `${appUrl}/activities/${encodeURIComponent(activity.activityId)}`,
  }
}
