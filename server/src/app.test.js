import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from './app.js'
import { loadConfig } from './config.js'

// End-to-end through HTTP: the aggregator calls the real mock APIs over the
// network, so the server has to be listening before the app is configured.
let server

beforeAll(async () => {
  server = createServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const config = loadConfig({
    CRM_API_URL: `${base}/mock/crm/api`,
    HELPDESK_API_URL: `${base}/mock/helpdesk/api`,
    CRM_APP_URL: 'https://crm.test',
    HELPDESK_APP_URL: 'https://helpdesk.test',
    MOCK_LATENCY_MS: '0',
    SOURCE_TIMEOUT_MS: '300',
  })
  server.on('request', createApp(config))
})

afterAll(async () => {
  server.closeAllConnections()
  await new Promise((resolve) => server.close(resolve))
})

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(async () => {
  await request(server).put('/mock/status/crm').send({ mode: 'up' })
  await request(server).put('/mock/status/helpdesk').send({ mode: 'up' })
})

const setMode = (system, mode) => request(server).put(`/mock/status/${system}`).send({ mode }).expect(200)

describe('GET /api/tasks', () => {
  it('returns ranked tasks from both systems with links to their source apps', async () => {
    const res = await request(server).get('/api/tasks').expect(200)

    expect(res.body.sources.map((s) => [s.id, s.ok])).toEqual([
      ['crm', true],
      ['helpdesk', true],
    ])
    expect(new Set(res.body.tasks.map((t) => t.source))).toEqual(new Set(['crm', 'helpdesk']))

    const open = res.body.tasks.filter((t) => t.status !== 'done')
    const scores = open.map((t) => t.priority.score)
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
    expect(res.body.tasks.slice(open.length).every((t) => t.status === 'done')).toBe(true)

    const crmTask = res.body.tasks.find((t) => t.id === 'crm-ACT-1042')
    expect(crmTask.url).toBe('https://crm.test/activities/ACT-1042')
    expect(res.body.tasks.find((t) => t.id === 'helpdesk-5521').url).toBe('https://helpdesk.test/tickets/5521')
  })

  it('still answers with the other system when one is down', async () => {
    await setMode('helpdesk', 'down')
    const res = await request(server).get('/api/tasks').expect(200)

    expect(res.body.tasks.every((t) => t.source === 'crm')).toBe(true)
    expect(res.body.sources[1]).toEqual({
      id: 'helpdesk',
      name: 'Helpdesk',
      ok: false,
      error: 'Helpdesk responded with HTTP 503',
    })
  })

  it('times out a system that does not answer', async () => {
    await setMode('crm', 'slow')
    const res = await request(server).get('/api/tasks').expect(200)
    expect(res.body.sources[0].error).toBe('CRM did not respond within 0.3s')
  })

  it('returns 502 when every system fails', async () => {
    await setMode('crm', 'down')
    await setMode('helpdesk', 'down')
    const res = await request(server).get('/api/tasks').expect(502)
    expect(res.body.error).toBe('None of the task sources could be reached')
    expect(res.body.tasks).toEqual([])
    expect(res.body.sources.every((s) => !s.ok)).toBe(true)
  })
})

describe('mock systems', () => {
  it('serve a record page for each task link', async () => {
    const res = await request(server).get('/mock/crm/activities/ACT-1042').expect(200)
    expect(res.type).toBe('text/html')
    expect(res.text).toContain('Send renewal quote to Northwind Traders')

    await request(server).get('/mock/helpdesk/tickets/5521').expect(200)
    await request(server).get('/mock/helpdesk/tickets/999').expect(404)
  })

  it('validate the outage switch', async () => {
    await request(server).put('/mock/status/crm').send({ mode: 'broken' }).expect(400)
    await request(server).put('/mock/status/billing').send({ mode: 'down' }).expect(404)
    await request(server).put('/mock/status/toString').send({ mode: 'down' }).expect(404)
  })
})

it('answers unknown routes with JSON 404', async () => {
  const res = await request(server).get('/api/nope').expect(404)
  expect(res.body.error).toBe('No route for GET /api/nope')
})

describe('single-container mode (CLIENT_DIR set)', () => {
  let clientDir
  let app

  beforeAll(() => {
    // A stand-in for the React build output.
    clientDir = mkdtempSync(path.join(tmpdir(), 'client-build-'))
    mkdirSync(path.join(clientDir, 'assets'))
    writeFileSync(path.join(clientDir, 'index.html'), '<!doctype html><title>Dashboard</title>')
    writeFileSync(path.join(clientDir, 'assets', 'index-abc123.js'), 'console.log("app")')
    app = createApp(loadConfig({ CLIENT_DIR: clientDir }))
  })

  afterAll(() => rmSync(clientDir, { recursive: true, force: true }))

  it('serves the dashboard, also for client-side routes', async () => {
    await request(app).get('/').expect(200).expect('content-type', /html/)
    const res = await request(app).get('/some/page').expect(200)
    expect(res.text).toContain('<title>Dashboard</title>')
  })

  it('caches fingerprinted assets for a year', async () => {
    const res = await request(app).get('/assets/index-abc123.js').expect(200)
    expect(res.headers['cache-control']).toBe('public, max-age=31536000, immutable')
  })

  it('keeps unknown API and mock routes as JSON 404s', async () => {
    await request(app).get('/api/nope').expect(404).expect('content-type', /json/)
    await request(app).get('/mock/nope').expect(404).expect('content-type', /json/)
  })
})
