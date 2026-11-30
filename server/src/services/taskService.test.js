import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SourceError } from '../sources/fetchJson.js'
import { getDashboardTasks } from './taskService.js'

const now = new Date('2026-12-01T12:00:00Z')

const task = (id, overrides = {}) => ({
  id,
  title: id,
  status: 'todo',
  urgency: 'medium',
  dueAt: null,
  employee: null,
  ...overrides,
})

const source = (id, fetchTasks) => ({ id, name: id.toUpperCase(), fetchTasks })

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('getDashboardTasks', () => {
  it('merges every source into one list ranked by priority', async () => {
    const result = await getDashboardTasks(
      [
        source('crm', async () => [task('low', { urgency: 'low' }), task('done', { status: 'done' })]),
        source('helpdesk', async () => [task('critical', { urgency: 'critical', dueAt: '2026-12-01T10:00:00Z' })]),
      ],
      now,
    )
    expect(result.tasks.map((t) => [t.id, t.priority.level])).toEqual([
      ['critical', 'urgent'],
      ['low', 'low'],
      ['done', 'none'],
    ])
    expect(result.sources).toEqual([
      { id: 'crm', name: 'CRM', ok: true, taskCount: 2 },
      { id: 'helpdesk', name: 'HELPDESK', ok: true, taskCount: 1 },
    ])
    expect(result.generatedAt).toBe(now.toISOString())
  })

  it('keeps the healthy source when another one fails', async () => {
    const result = await getDashboardTasks(
      [
        source('crm', async () => [task('a')]),
        source('helpdesk', async () => Promise.reject(new SourceError('Helpdesk responded with HTTP 503'))),
      ],
      now,
    )
    expect(result.tasks.map((t) => t.id)).toEqual(['a'])
    expect(result.sources[1]).toEqual({ id: 'helpdesk', name: 'HELPDESK', ok: false, error: 'Helpdesk responded with HTTP 503' })
  })

  it('does not leak internal error details to users', async () => {
    const result = await getDashboardTasks([source('crm', async () => Promise.reject(new TypeError('x is undefined')))], now)
    expect(result.sources[0].error).toBe('CRM returned data the dashboard could not read')
  })

  it('lists every directory employee plus anyone else who has tasks', async () => {
    const contractor = { id: 'jo@agency.example', name: 'Jo Contractor' }
    const result = await getDashboardTasks([source('crm', async () => [task('a', { employee: contractor })])], now)
    const names = result.employees.map((e) => e.name)
    expect(names).toContain('Priya Sharma')
    expect(names).toContain('Jo Contractor')
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })
})
