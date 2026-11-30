import { describe, expect, it } from 'vitest'
import { loadConfig } from './config.js'

describe('loadConfig', () => {
  it('defaults to the built-in mocks, with links relative to the dashboard', () => {
    expect(loadConfig({})).toEqual({
      port: 4000,
      sourceTimeoutMs: 3000,
      enableMocks: true,
      mockLatencyMs: 300,
      clientDir: null,
      crm: { apiUrl: 'http://127.0.0.1:4000/mock/crm/api', appUrl: '/mock/crm' },
      helpdesk: { apiUrl: 'http://127.0.0.1:4000/mock/helpdesk/api', appUrl: '/mock/helpdesk' },
    })
  })

  it('follows PORT for the self-hosted mock URLs', () => {
    expect(loadConfig({ PORT: '10000' }).crm.apiUrl).toBe('http://127.0.0.1:10000/mock/crm/api')
  })

  it('ignores numbers that are not valid', () => {
    const config = loadConfig({ PORT: 'abc', SOURCE_TIMEOUT_MS: '-5', MOCK_LATENCY_MS: '' })
    expect([config.port, config.sourceTimeoutMs, config.mockLatencyMs]).toEqual([4000, 3000, 300])
  })

  it('only disables the mocks when told to explicitly', () => {
    expect(loadConfig({ ENABLE_MOCKS: 'false' }).enableMocks).toBe(false)
    expect(loadConfig({ ENABLE_MOCKS: 'no' }).enableMocks).toBe(true)
  })
})
