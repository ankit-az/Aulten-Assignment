import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCrmSource, normalizeCrmActivity } from './crm.js'
import { fetchJson, SourceError } from './fetchJson.js'
import { createHelpdeskSource, normalizeHelpdeskTicket } from './helpdesk.js'

afterEach(() => vi.unstubAllGlobals())

describe('normalizeCrmActivity', () => {
  it('maps a CRM activity onto the shared task shape', () => {
    const task = normalizeCrmActivity(
      {
        activityId: 'ACT-1',
        subject: 'Call back',
        account: 'Globex',
        ownerEmail: 'Priya.Sharma@example.com',
        priority: 'Urgent',
        status: 'Waiting on Customer',
        dueDate: '2026-12-01T10:00:00Z',
      },
      'https://crm.test',
    )
    expect(task).toEqual({
      id: 'crm-ACT-1',
      source: 'crm',
      reference: 'ACT-1',
      title: 'Call back',
      context: 'Globex',
      employee: { id: 'emp-101', name: 'Priya Sharma' },
      status: 'waiting',
      urgency: 'critical',
      dueAt: '2026-12-01T10:00:00.000Z',
      url: 'https://crm.test/activities/ACT-1',
    })
  })

  it('falls back to safe defaults for unknown values', () => {
    const task = normalizeCrmActivity({ activityId: 'A', subject: 'S', priority: 'Mystery', status: '?', dueDate: 'soon' }, '')
    expect(task).toMatchObject({ status: 'todo', urgency: 'medium', dueAt: null, employee: null, context: null })
  })

  it('rejects records with no ID or title', () => {
    expect(normalizeCrmActivity({ subject: 'No id' }, '')).toBeNull()
    expect(normalizeCrmActivity({ activityId: 'A' }, '')).toBeNull()
    expect(normalizeCrmActivity(null, '')).toBeNull()
  })
})

describe('normalizeHelpdeskTicket', () => {
  it('maps a ticket, keeping assignees who are not in the employee directory', () => {
    const task = normalizeHelpdeskTicket(
      {
        id: 7,
        subject: 'Printer jam',
        organization: 'Initech',
        assignee: { email: 'temp@agency.example', name: 'Temp Worker' },
        priority: 1,
        status: 'on_hold',
        sla_due_at: null,
      },
      'https://desk.test',
    )
    expect(task).toMatchObject({
      id: 'helpdesk-7',
      reference: '#7',
      employee: { id: 'temp@agency.example', name: 'Temp Worker' },
      status: 'waiting',
      urgency: 'critical',
      dueAt: null,
      url: 'https://desk.test/tickets/7',
    })
  })

  it('treats a missing assignee as unassigned', () => {
    expect(normalizeHelpdeskTicket({ id: 1, subject: 'S', assignee: null }, '').employee).toBeNull()
  })
})

describe('source adapters', () => {
  const respondWith = (body, init) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, init)))

  it('skips malformed records instead of failing the whole source', async () => {
    respondWith(JSON.stringify({ data: [{ activityId: 'A', subject: 'Good' }, { subject: 'Missing id' }] }))
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const tasks = await createCrmSource({ apiUrl: 'http://crm', appUrl: '', timeoutMs: 100 }).fetchTasks()
    expect(tasks.map((t) => t.title)).toEqual(['Good'])
  })

  it('rejects a response with the wrong envelope', async () => {
    respondWith(JSON.stringify({ data: 'nope' }))
    const source = createHelpdeskSource({ apiUrl: 'http://desk', appUrl: '', timeoutMs: 100 })
    await expect(source.fetchTasks()).rejects.toThrow('Helpdesk returned data in an unexpected format')
  })
})

describe('fetchJson', () => {
  const options = { sourceName: 'CRM', timeoutMs: 50 }

  it('reports HTTP errors with their status code', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })))
    await expect(fetchJson('http://crm', options)).rejects.toThrow(new SourceError('CRM responded with HTTP 503'))
  })

  it('reports a body that is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>')))
    await expect(fetchJson('http://crm', options)).rejects.toThrow('CRM returned a response that is not valid JSON')
  })

  it('reports an unreachable host', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('fetch failed'))))
    await expect(fetchJson('http://crm', options)).rejects.toThrow('CRM could not be reached')
  })

  it('gives up after the timeout', async () => {
    // A fetch that only settles when its abort signal fires, like a hung server.
    vi.stubGlobal(
      'fetch',
      vi.fn((url, { signal }) => new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))),
    )
    await expect(fetchJson('http://crm', options)).rejects.toThrow('CRM did not respond within 0.05s')
  })
})
