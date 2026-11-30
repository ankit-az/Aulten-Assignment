import { Router } from 'express'
import { crmActivities } from './crmData.js'
import { helpdeskTickets } from './helpdeskData.js'
import { renderNotFoundPage, renderRecordPage } from './recordPage.js'

const MODES = ['up', 'down', 'slow']
// Longer than any sensible client timeout, so "slow" behaves like a hung API.
const SLOW_RESPONSE_MS = 10_000
const HOUR_MS = 60 * 60 * 1000

/**
 * Mounts two independent mock systems under /mock:
 *   /mock/crm/api/activities        CRM REST API (JSON)
 *   /mock/crm/activities/:id        CRM record page (HTML, what task links open)
 *   /mock/helpdesk/api/tickets      Helpdesk REST API (JSON)
 *   /mock/helpdesk/tickets/:id      Helpdesk record page (HTML)
 *   /mock/status                    demo switch to take either API down or make it slow
 */
export function createMockRouter({ latencyMs = 300 } = {}) {
  const modes = { crm: 'up', helpdesk: 'up' }
  const router = Router()

  router.get('/status', (req, res) => res.json(modes))

  router.put('/status/:system', (req, res) => {
    const { system } = req.params
    const mode = req.body?.mode
    if (!Object.hasOwn(modes, system)) {
      return res.status(404).json({ error: `Unknown system "${system}"` })
    }
    if (!MODES.includes(mode)) {
      return res.status(400).json({ error: `mode must be one of: ${MODES.join(', ')}` })
    }
    modes[system] = mode
    res.json(modes)
  })

  router.use('/crm', createCrmMock(simulateNetwork(modes, 'crm', latencyMs)))
  router.use('/helpdesk', createHelpdeskMock(simulateNetwork(modes, 'helpdesk', latencyMs)))

  return router
}

function createCrmMock(network) {
  const router = Router()
  const app = { appName: 'Acme CRM', accent: '#4f46e5' }

  router.get('/api/activities', network, (req, res) => {
    const data = crmActivities.map(({ dueInHours, ...activity }) => ({
      ...activity,
      dueDate: dueFromNow(dueInHours)?.toISOString() ?? null,
    }))
    res.json({ data, totalCount: data.length })
  })

  router.get('/activities/:id', (req, res) => {
    const activity = crmActivities.find((item) => item.activityId === req.params.id)
    if (!activity) {
      return res.status(404).type('html').send(renderNotFoundPage({ ...app, reference: req.params.id }))
    }
    res.type('html').send(
      renderRecordPage({
        ...app,
        heading: activity.subject,
        reference: activity.activityId,
        fields: [
          ['Account', activity.account],
          ['Type', activity.type],
          ['Owner', activity.ownerEmail],
          ['Priority', activity.priority],
          ['Status', activity.status],
          ['Due', dueFromNow(activity.dueInHours)],
        ],
      }),
    )
  })

  return router
}

function createHelpdeskMock(network) {
  const router = Router()
  const app = { appName: 'Acme Helpdesk', accent: '#0d9488' }

  router.get('/api/tickets', network, (req, res) => {
    const tickets = helpdeskTickets.map(({ dueInHours, ...ticket }) => ({
      ...ticket,
      sla_due_at: dueFromNow(dueInHours)?.toISOString() ?? null,
    }))
    res.json({ tickets, count: tickets.length })
  })

  router.get('/tickets/:id', (req, res) => {
    const ticket = helpdeskTickets.find((item) => String(item.id) === req.params.id)
    if (!ticket) {
      return res.status(404).type('html').send(renderNotFoundPage({ ...app, reference: `#${req.params.id}` }))
    }
    res.type('html').send(
      renderRecordPage({
        ...app,
        heading: ticket.subject,
        reference: `#${ticket.id}`,
        fields: [
          ['Requester', `${ticket.requester} (${ticket.organization})`],
          ['Assignee', ticket.assignee?.name ?? 'Unassigned'],
          ['Priority', `P${ticket.priority}`],
          ['Status', ticket.status.replace('_', ' ')],
          ['SLA due', dueFromNow(ticket.dueInHours)],
        ],
      }),
    )
  })

  return router
}

// Middleware that makes a mock API behave like a real network dependency:
// a little latency normally, a 503 when "down", and no timely answer when "slow".
function simulateNetwork(modes, system, latencyMs) {
  return (req, res, next) => {
    const mode = modes[system]
    if (mode === 'down') {
      return res.status(503).json({ error: 'Service temporarily unavailable' })
    }
    const delay = mode === 'slow' ? SLOW_RESPONSE_MS : latencyMs * (0.5 + Math.random())
    const timer = setTimeout(next, delay)
    // If the caller gives up (times out), stop waiting.
    res.on('close', () => clearTimeout(timer))
  }
}

function dueFromNow(hours) {
  if (hours === null || hours === undefined) return null
  const startOfHour = new Date()
  startOfHour.setMinutes(0, 0, 0)
  return new Date(startOfHour.getTime() + hours * HOUR_MS)
}
