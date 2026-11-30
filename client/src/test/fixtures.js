export const NOW = '2026-12-01T12:00:00.000Z'

const hoursFromNow = (hours) => new Date(Date.parse(NOW) + hours * 3_600_000).toISOString()

export const priya = { id: 'emp-101', name: 'Priya Sharma' }
export const arjun = { id: 'emp-103', name: 'Arjun Mehta' }

export function makeTask(overrides) {
  return {
    source: 'crm',
    reference: 'ACT-1',
    context: null,
    employee: priya,
    status: 'todo',
    urgency: 'medium',
    dueAt: hoursFromNow(48),
    url: 'https://crm.test/activities/ACT-1',
    priority: { score: 45, level: 'medium' },
    ...overrides,
  }
}

// Already in priority order, as the API returns it.
export const tasks = [
  makeTask({
    id: 'helpdesk-1',
    source: 'helpdesk',
    reference: '#1',
    title: 'VPN keeps dropping',
    employee: arjun,
    status: 'in_progress',
    dueAt: hoursFromNow(-2),
    url: 'https://helpdesk.test/tickets/1',
    priority: { score: 110, level: 'urgent' },
  }),
  makeTask({
    id: 'crm-ACT-1',
    title: 'Send renewal quote',
    context: 'Northwind Traders',
    dueAt: hoursFromNow(3),
    priority: { score: 80, level: 'urgent' },
  }),
  makeTask({ id: 'helpdesk-2', source: 'helpdesk', reference: '#2', title: 'Printer drivers', employee: null, priority: { score: 25, level: 'low' } }),
  makeTask({ id: 'crm-ACT-2', reference: 'ACT-2', title: 'Old follow-up', status: 'done', dueAt: hoursFromNow(-30), priority: { score: 0, level: 'none' } }),
]

export function dashboardResponse(overrides = {}) {
  return {
    generatedAt: NOW,
    tasks,
    employees: [arjun, priya],
    sources: [
      { id: 'crm', name: 'CRM', ok: true, taskCount: 2 },
      { id: 'helpdesk', name: 'Helpdesk', ok: true, taskCount: 2 },
    ],
    ...overrides,
  }
}
