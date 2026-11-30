import cors from 'cors'
import express from 'express'
import path from 'node:path'
import { createMockRouter } from './mocks/index.js'
import { getDashboardTasks } from './services/taskService.js'
import { createSources } from './sources/index.js'

export function createApp(config, { sources = createSources(config) } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use(cors())
  app.use(express.json())

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

  // The dashboard's single endpoint: tasks from every source, already ranked.
  // 200 even when one source fails (the response says which); 502 only when
  // there is nothing at all to show.
  app.get('/api/tasks', async (req, res) => {
    const result = await getDashboardTasks(sources)
    res.set('Cache-Control', 'no-store')
    if (result.sources.every((source) => !source.ok)) {
      return res.status(502).json({ ...result, error: 'None of the task sources could be reached' })
    }
    res.json(result)
  })

  if (config.enableMocks) {
    app.use('/mock', createMockRouter({ latencyMs: config.mockLatencyMs }))
  }

  if (config.clientDir) {
    serveClient(app, path.resolve(config.clientDir))
  }

  app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}` }))

  // Express 5 forwards errors thrown in async handlers here. The four
  // parameters are what mark this as an error handler, so `next` must stay.
  app.use((error, req, res, next) => {
    const status = error.status ?? 500
    if (status >= 500) console.error(error)
    res.status(status).json({ error: status < 500 ? error.message : 'Something went wrong on the server' })
  })

  return app
}

// Serves the built React app from this server, for single-container hosting.
// Vite fingerprints the file names in /assets, so they can be cached for a
// year. Any other page request (not /api or /mock) gets the app's index.html.
function serveClient(app, clientDir) {
  app.use('/assets', express.static(path.join(clientDir, 'assets'), { immutable: true, maxAge: '1y' }))
  app.use(express.static(clientDir))
  app.use((req, res, next) => {
    const isPageRequest = ['GET', 'HEAD'].includes(req.method) && !/^\/(api|mock)(\/|$)/.test(req.path)
    if (!isPageRequest) return next()
    res.sendFile(path.join(clientDir, 'index.html'))
  })
}
