import { employees as directory } from '../data/employees.js'
import { SourceError } from '../sources/fetchJson.js'
import { compareTasks, prioritize } from './priority.js'

/**
 * Fetch every source in parallel and merge the results into one ranked list.
 * Promise.allSettled means one failing source never takes the others down:
 * its tasks are missing and `sources` says why.
 */
export async function getDashboardTasks(sources, now = new Date()) {
  const results = await Promise.allSettled(sources.map((source) => source.fetchTasks()))

  const tasks = []
  const sourceStatus = results.map((result, index) => {
    const { id, name } = sources[index]
    if (result.status === 'fulfilled') {
      tasks.push(...result.value)
      return { id, name, ok: true, taskCount: result.value.length }
    }
    logFailure(id, result.reason)
    return { id, name, ok: false, error: publicMessage(result.reason, name) }
  })

  const ranked = tasks.map((task) => ({ ...task, priority: prioritize(task, now) })).sort(compareTasks)

  return {
    generatedAt: now.toISOString(),
    tasks: ranked,
    employees: listEmployees(ranked),
    sources: sourceStatus,
  }
}

// SourceError messages are written for users. Anything else is an unexpected
// bug, so its details stay in the server log.
function publicMessage(error, sourceName) {
  return error instanceof SourceError ? error.message : `${sourceName} returned data the dashboard could not read`
}

// An outage is expected and needs one line; a bug needs the stack trace.
function logFailure(sourceId, error) {
  if (error instanceof SourceError) console.warn(`[${sourceId}] ${error.message}`)
  else console.error(`[${sourceId}] unexpected error while loading tasks:`, error)
}

// Everyone in the directory (so the filter list does not shrink when a source
// is down), plus anyone else who has tasks, such as contractors.
function listEmployees(tasks) {
  const byId = new Map(directory.map(({ id, name }) => [id, { id, name }]))
  for (const { employee } of tasks) {
    if (employee && !byId.has(employee.id)) byId.set(employee.id, employee)
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name))
}
