// Every setting comes from an environment variable, so the same code (and the
// same Docker image) can run against the built-in mocks or real systems.
export function loadConfig(env = process.env) {
  const port = readNumber(env.PORT, 4000)
  // The server calls its own mock APIs over HTTP, exactly as it would call
  // real ones.
  const internalUrl = `http://127.0.0.1:${port}`

  return {
    port,
    sourceTimeoutMs: readNumber(env.SOURCE_TIMEOUT_MS, 3000),
    enableMocks: env.ENABLE_MOCKS !== 'false',
    mockLatencyMs: readNumber(env.MOCK_LATENCY_MS, 300),
    // Folder holding the built React app. When set, this server serves the
    // dashboard too, so the whole app runs as one container (used for hosting).
    clientDir: env.CLIENT_DIR || null,
    // apiUrl is called by this server. appUrl is where task links send the
    // user's browser: relative by default, so links to the mock record pages
    // work on whatever host serves the dashboard. Real systems need full URLs.
    crm: {
      apiUrl: env.CRM_API_URL || `${internalUrl}/mock/crm/api`,
      appUrl: env.CRM_APP_URL || '/mock/crm',
    },
    helpdesk: {
      apiUrl: env.HELPDESK_API_URL || `${internalUrl}/mock/helpdesk/api`,
      appUrl: env.HELPDESK_APP_URL || '/mock/helpdesk',
    },
  }
}

function readNumber(value, fallback) {
  const parsed = Number(value)
  return value !== undefined && value !== '' && Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}
