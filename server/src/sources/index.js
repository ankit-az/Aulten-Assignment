import { createCrmSource } from './crm.js'
import { createHelpdeskSource } from './helpdesk.js'

// Adding a third system means writing one more adapter with the same
// { id, name, fetchTasks } shape and listing it here.
export function createSources(config) {
  const timeoutMs = config.sourceTimeoutMs
  return [
    createCrmSource({ ...config.crm, timeoutMs }),
    createHelpdeskSource({ ...config.helpdesk, timeoutMs }),
  ]
}
