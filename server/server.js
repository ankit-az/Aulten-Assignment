import { createApp } from './src/app.js'
import { loadConfig } from './src/config.js'

const config = loadConfig()
const app = createApp(config)

const server = app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`)
  console.log(`CRM API:      ${config.crm.apiUrl}`)
  console.log(`Helpdesk API: ${config.helpdesk.apiUrl}`)
})

// Docker stops containers with SIGTERM: finish in-flight requests, then exit.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0))
    server.closeIdleConnections()
  })
}
