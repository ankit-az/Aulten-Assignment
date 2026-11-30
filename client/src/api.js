// Empty by default: the dashboard calls its own origin, and Vite (in
// development) or nginx (in Docker) forwards /api to the Express server.
// Set VITE_API_URL to call the API on another origin directly instead.
const API_URL = import.meta.env.VITE_API_URL ?? ''

// An error whose message is written for the person using the dashboard.
export class ApiError extends Error {
  name = 'ApiError'

  constructor(message, { status, sources } = {}) {
    super(message)
    this.status = status
    this.sources = sources ?? []
  }
}

export async function fetchTasks(signal) {
  const body = await request('/api/tasks', { signal })
  if (!Array.isArray(body?.tasks)) {
    throw new ApiError('The dashboard API sent a response the page could not read.')
  }
  return body
}

// Demo controls for the mock systems (only available while mocks are enabled).
export function fetchMockStatus(signal) {
  return request('/mock/status', { signal })
}

export function setMockMode(system, mode) {
  return request(`/mock/status/${system}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode }),
  })
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers: { accept: 'application/json', ...options.headers } })
  } catch (error) {
    // Cancelled on purpose (a newer request replaced it): not a failure to report.
    if (error.name === 'AbortError') throw error
    throw new ApiError('Could not reach the dashboard API. Check your connection and that the server is running.')
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(body?.error ?? `The dashboard API responded with HTTP ${response.status}.`, {
      status: response.status,
      sources: body?.sources,
    })
  }
  return body
}
