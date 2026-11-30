import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import { dashboardResponse, tasks } from './test/fixtures.js'

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

// Routes fetch calls by "METHOD url". A handler is a { body, status } result,
// an Error to throw (a network failure), or a function returning either.
function mockFetch(handlers) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const handler = handlers[`${options.method ?? 'GET'} ${url}`]
    const result = typeof handler === 'function' ? handler(options) : handler
    if (!result) return json({ error: 'Not found' }, 404)
    if (result instanceof Error) throw result
    return json(result.body, result.status)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

// Returns each result in turn, then keeps returning the last one.
const inTurn = (...results) => () => (results.length > 1 ? results.shift() : results[0])

const taskLinks = () => within(screen.getByRole('region', { name: 'Tasks' })).getAllByRole('link')

describe('App', () => {
  it('lists tasks from both systems in priority order, linking to each source app', async () => {
    mockFetch({ 'GET /api/tasks': { body: dashboardResponse() } })
    render(<App />)

    await screen.findByRole('region', { name: 'Tasks' })
    expect(taskLinks().map((link) => link.textContent)).toEqual([
      expect.stringContaining('VPN keeps dropping'),
      expect.stringContaining('Send renewal quote'),
      expect.stringContaining('Printer drivers'),
      expect.stringContaining('Old follow-up'),
    ])

    const link = screen.getByRole('link', { name: /VPN keeps dropping/ })
    expect(link).toHaveAttribute('href', 'https://helpdesk.test/tickets/1')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')

    const list = screen.getByRole('region', { name: 'Tasks' })
    expect(within(list).getByText('Overdue by 2h')).toBeInTheDocument()
    expect(within(list).getByText('Unassigned')).toBeInTheDocument()
  })

  it('filters by employee and status, and recovers from an empty result', async () => {
    const user = userEvent.setup()
    mockFetch({ 'GET /api/tasks': { body: dashboardResponse() } })
    render(<App />)

    await user.selectOptions(await screen.findByLabelText('Employee'), 'Priya Sharma')
    expect(taskLinks()).toHaveLength(2)
    expect(screen.getByText(/of 4 tasks/)).toHaveTextContent('Showing 2 of 4 tasks')

    await user.selectOptions(screen.getByLabelText('Status'), 'Done')
    expect(taskLinks()).toHaveLength(1)
    expect(taskLinks()[0]).toHaveTextContent('Old follow-up')

    await user.selectOptions(screen.getByLabelText('Status'), 'Waiting')
    expect(screen.getByRole('heading', { name: 'No tasks match these filters' })).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0])
    expect(taskLinks()).toHaveLength(4)
    expect(screen.getByLabelText('Employee')).toHaveValue('all')
  })

  it('shows the tasks it has when one source is down, and says which one is missing', async () => {
    mockFetch({
      'GET /api/tasks': {
        body: dashboardResponse({
          tasks: tasks.filter((task) => task.source === 'crm'),
          sources: [
            { id: 'crm', name: 'CRM', ok: true, taskCount: 2 },
            { id: 'helpdesk', name: 'Helpdesk', ok: false, error: 'Helpdesk responded with HTTP 503' },
          ],
        }),
      },
    })
    render(<App />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Some tasks are missing')
    expect(alert).toHaveTextContent('Helpdesk responded with HTTP 503. Helpdesk tasks are not shown until it is back.')
    expect(taskLinks()).toHaveLength(2)
  })

  it('explains a total failure and loads the tasks when retried', async () => {
    const user = userEvent.setup()
    mockFetch({
      'GET /api/tasks': inTurn(
        {
          status: 502,
          body: {
            error: 'None of the task sources could be reached',
            tasks: [],
            sources: [
              { id: 'crm', name: 'CRM', ok: false, error: 'CRM did not respond within 3s' },
              { id: 'helpdesk', name: 'Helpdesk', ok: false, error: 'Helpdesk could not be reached' },
            ],
          },
        },
        { body: dashboardResponse() },
      ),
    })
    render(<App />)

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('heading', { name: 'Couldn’t load tasks' })).toBeInTheDocument()
    expect(alert).toHaveTextContent('None of the task sources could be reached.')
    expect(alert).toHaveTextContent('CRM did not respond within 3s.')

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('link', { name: /VPN keeps dropping/ })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps the last good data on screen when a refresh fails', async () => {
    const user = userEvent.setup()
    mockFetch({ 'GET /api/tasks': inTurn({ body: dashboardResponse() }, new TypeError('Failed to fetch')) })
    render(<App />)

    await screen.findByRole('region', { name: 'Tasks' })
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Couldn’t refresh tasks')
    expect(alert).toHaveTextContent('Could not reach the dashboard API')
    expect(taskLinks()).toHaveLength(4)
  })

  it('lets the demo controls take a mock API down, then reloads the tasks', async () => {
    const user = userEvent.setup()
    const fetchMock = mockFetch({
      'GET /api/tasks': { body: dashboardResponse() },
      'GET /mock/status': { body: { crm: 'up', helpdesk: 'up' } },
      'PUT /mock/status/helpdesk': { body: { crm: 'up', helpdesk: 'down' } },
    })
    render(<App />)

    await user.click(await screen.findByText('Demo controls: simulate an API outage'))
    const helpdesk = screen.getByRole('group', { name: 'Helpdesk API' })
    await user.click(within(helpdesk).getByLabelText('Down (503)'))

    await waitFor(() => expect(within(helpdesk).getByLabelText('Down (503)')).toBeChecked())
    expect(fetchMock).toHaveBeenCalledWith('/mock/status/helpdesk', expect.objectContaining({ method: 'PUT', body: '{"mode":"down"}' }))
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/tasks')).toHaveLength(2)
  })
})
