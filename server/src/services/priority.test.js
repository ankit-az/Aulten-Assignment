import { describe, expect, it } from 'vitest'
import { compareTasks, deadlinePoints, prioritize } from './priority.js'

const now = new Date('2026-12-01T12:00:00Z')
const hoursFromNow = (hours) => new Date(now.getTime() + hours * 3_600_000).toISOString()

describe('deadlinePoints', () => {
  it.each([
    [-1, 50],
    [0, 40],
    [24, 40],
    [25, 25],
    [72, 25],
    [100, 10],
    [168, 10],
    [200, 0],
  ])('a deadline %i hours away scores %i', (hours, points) => {
    expect(deadlinePoints(hoursFromNow(hours), now)).toBe(points)
  })

  it('gives no points when there is no deadline', () => {
    expect(deadlinePoints(null, now)).toBe(0)
  })
})

describe('prioritize', () => {
  const task = (urgency, hours, status = 'todo') => ({ urgency, status, dueAt: hours === null ? null : hoursFromNow(hours) })

  it.each([
    ['critical', -2, 110, 'urgent'],
    ['high', 5, 80, 'urgent'],
    ['critical', null, 60, 'high'],
    ['medium', -3, 70, 'high'],
    ['high', 48, 65, 'high'],
    ['low', -3, 50, 'medium'],
    ['medium', 100, 30, 'medium'],
    ['low', 48, 25, 'low'],
  ])('%s urgency due in %sh scores %i (%s)', (urgency, hours, score, level) => {
    expect(prioritize(task(urgency, hours), now)).toEqual({ score, level })
  })

  it('does not rank finished work', () => {
    expect(prioritize(task('critical', -5, 'done'), now)).toEqual({ score: 0, level: 'none' })
  })

  it('treats an unknown urgency as medium', () => {
    expect(prioritize(task('???', 200), now).score).toBe(20)
  })
})

describe('compareTasks', () => {
  const make = (title, score, dueAt, status = 'todo') => ({ title, status, dueAt, priority: { score } })

  it('orders open work by score, then deadline, then title, with done tasks last', () => {
    const tasks = [
      make('done', 0, hoursFromNow(-10), 'done'),
      make('no deadline', 60, null),
      make('later', 60, hoursFromNow(10)),
      make('b sooner', 60, hoursFromNow(2)),
      make('a sooner', 60, hoursFromNow(2)),
      make('top', 90, hoursFromNow(30)),
    ]
    expect(tasks.sort(compareTasks).map((t) => t.title)).toEqual([
      'top',
      'a sooner',
      'b sooner',
      'later',
      'no deadline',
      'done',
    ])
  })
})
