import { describe, expect, it } from 'vitest'
import { NOW, tasks } from '../test/fixtures.js'
import { filterTasks, hasActiveFilters, UNASSIGNED } from './filters.js'
import { describeDue, formatSpan, initials } from './format.js'
import { summarize } from './summary.js'

const now = new Date(NOW)
const hoursFromNow = (hours) => new Date(now.getTime() + hours * 3_600_000).toISOString()
const titles = (list) => list.map((task) => task.title)

describe('filterTasks', () => {
  it('keeps everything by default', () => {
    expect(filterTasks(tasks, { employee: 'all', status: 'all' })).toEqual(tasks)
  })

  it('filters by employee, including unassigned work', () => {
    expect(titles(filterTasks(tasks, { employee: 'emp-103', status: 'all' }))).toEqual(['VPN keeps dropping'])
    expect(titles(filterTasks(tasks, { employee: UNASSIGNED, status: 'all' }))).toEqual(['Printer drivers'])
  })

  it('filters by status, with "open" meaning anything not done', () => {
    expect(titles(filterTasks(tasks, { employee: 'all', status: 'done' }))).toEqual(['Old follow-up'])
    expect(filterTasks(tasks, { employee: 'all', status: 'open' })).toHaveLength(3)
  })

  it('combines filters and keeps the priority order', () => {
    expect(titles(filterTasks(tasks, { employee: 'emp-101', status: 'open' }))).toEqual([
      'Send renewal quote',
      // 'Old follow-up' is Priya's too, but done
    ])
  })

  it('knows when filters are active', () => {
    expect(hasActiveFilters({ employee: 'all', status: 'all' })).toBe(false)
    expect(hasActiveFilters({ employee: 'all', status: 'done' })).toBe(true)
  })
})

describe('describeDue', () => {
  it.each([
    [-0.25, 'Overdue by 15m', 'overdue'],
    [-5, 'Overdue by 5h', 'overdue'],
    [-72, 'Overdue by 3d', 'overdue'],
    [0.5, 'Due in 30m', 'soon'],
    [24, 'Due in 24h', 'soon'],
  ])('%s hours away reads "%s"', (hours, label, tone) => {
    expect(describeDue(hoursFromNow(hours), now)).toEqual({ label, tone })
  })

  it('shows a date for deadlines more than a day away', () => {
    const due = describeDue(hoursFromNow(30), now)
    expect(due.tone).toBe('later')
    expect(due.label).toMatch(/^Due /)
  })

  it('handles tasks with no deadline', () => {
    expect(describeDue(null, now)).toEqual({ label: 'No deadline', tone: 'none' })
  })
})

describe('formatting helpers', () => {
  it('rounds spans to the nearest sensible unit', () => {
    expect(formatSpan(10_000)).toBe('1m')
    expect(formatSpan(59.7 * 60_000)).toBe('1h')
    expect(formatSpan(47.6 * 3_600_000)).toBe('2d')
  })

  it('builds initials from a name', () => {
    expect(initials('Priya Sharma')).toBe('PS')
    expect(initials('Cher')).toBe('C')
  })
})

describe('summarize', () => {
  it('counts open, overdue, due-soon and urgent tasks, ignoring finished ones', () => {
    expect(summarize(tasks, now)).toEqual({ open: 3, overdue: 1, dueSoon: 1, urgent: 2 })
  })
})
