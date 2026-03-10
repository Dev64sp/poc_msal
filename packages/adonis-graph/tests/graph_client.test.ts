import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import nock from 'nock'
import { GraphClient } from '../src/client/graph_client.js'
import { ClientCredentialTokenService } from '../src/auth/client_credential_token_service.js'
import { GraphForbiddenException } from '../src/exceptions/graph_forbidden_exception.js'
import { GraphRateLimitException } from '../src/exceptions/graph_rate_limit_exception.js'
import { GraphClientException } from '../src/exceptions/graph_client_exception.js'

const GRAPH_BASE = 'https://graph.microsoft.com'
const AUTH_BASE = 'https://login.microsoftonline.com'
const TENANT_ID = 'test-tenant'

function mockToken() {
  nock(AUTH_BASE)
    .post(`/${TENANT_ID}/oauth2/v2.0/token`)
    .reply(200, { access_token: 'fake-token', expires_in: 3600 })
}

function buildClient(retryConfig?: { maxAttempts?: number; baseDelayMs?: number }) {
  const tokenService = new ClientCredentialTokenService({
    tenantId: TENANT_ID,
    clientId: 'client-id',
    clientSecret: 'client-secret',
    scope: 'https://graph.microsoft.com/.default',
  })

  return new GraphClient(tokenService, {
    retry: {
      maxAttempts: retryConfig?.maxAttempts ?? 2,
      baseDelayMs: retryConfig?.baseDelayMs ?? 10, // Very short for tests
      maxDelayMs: 100,
    },
  })
}

beforeEach(() => {
  nock.cleanAll()
  // Prevent real HTTP requests
  nock.disableNetConnect()
})

afterEach(() => {
  nock.cleanAll()
  nock.enableNetConnect()
})

describe('GraphClient — basic requests', () => {
  it('performs a successful GET request', async () => {
    mockToken()
    nock(GRAPH_BASE).get('/v1.0/me').reply(200, { displayName: 'Alice' })

    const client = buildClient()
    const result = await client.request<{ displayName: string }>('GET', '/me')

    expect(result.displayName).toBe('Alice')
  })

  it('throws GraphForbiddenException on 403', async () => {
    mockToken()
    nock(GRAPH_BASE)
      .get('/v1.0/me')
      .reply(403, { error: { code: 'Forbidden', message: 'Access denied' } })

    const client = buildClient()

    await expect(client.request('GET', '/me')).rejects.toThrow(GraphForbiddenException)
  })
})

describe('GraphClient — retry / backoff', () => {
  it('retries on 500 and succeeds', async () => {
    mockToken()
    nock(GRAPH_BASE).get('/v1.0/me').once().reply(500, { error: { message: 'Server error' } })
    // token may be refreshed between retries — allow second auth call
    nock(AUTH_BASE)
      .post(`/${TENANT_ID}/oauth2/v2.0/token`)
      .optionally()
      .reply(200, { access_token: 'fake-token', expires_in: 3600 })
    nock(GRAPH_BASE).get('/v1.0/me').once().reply(200, { displayName: 'Bob' })

    const client = buildClient({ maxAttempts: 2, baseDelayMs: 5 })
    const result = await client.request<{ displayName: string }>('GET', '/me')

    expect(result.displayName).toBe('Bob')
  })

  it('throws after exhausting retries on 5xx', async () => {
    mockToken()
    // 3 attempts total (initial + 2 retries)
    nock(AUTH_BASE)
      .post(`/${TENANT_ID}/oauth2/v2.0/token`)
      .times(3)
      .reply(200, { access_token: 'fake-token', expires_in: 3600 })
    nock(GRAPH_BASE).get('/v1.0/me').times(3).reply(503, { error: { message: 'Service unavailable' } })

    const client = buildClient({ maxAttempts: 2, baseDelayMs: 5 })

    await expect(client.request('GET', '/me')).rejects.toThrow(GraphClientException)
  })

  it('retries on 429 with Retry-After header', async () => {
    mockToken()
    nock(GRAPH_BASE)
      .get('/v1.0/me')
      .once()
      .reply(429, { error: { message: 'Too many requests' } }, { 'retry-after': '0.01' })
    nock(AUTH_BASE)
      .post(`/${TENANT_ID}/oauth2/v2.0/token`)
      .optionally()
      .reply(200, { access_token: 'fake-token', expires_in: 3600 })
    nock(GRAPH_BASE).get('/v1.0/me').once().reply(200, { displayName: 'Charlie' })

    const client = buildClient({ maxAttempts: 2, baseDelayMs: 5 })
    const result = await client.request<{ displayName: string }>('GET', '/me')

    expect(result.displayName).toBe('Charlie')
  })

  it('throws GraphRateLimitException when 429 retries are exhausted', async () => {
    mockToken()
    nock(AUTH_BASE)
      .post(`/${TENANT_ID}/oauth2/v2.0/token`)
      .times(3)
      .reply(200, { access_token: 'fake-token', expires_in: 3600 })
    nock(GRAPH_BASE)
      .get('/v1.0/me')
      .times(3)
      .reply(429, { error: { message: 'Too many requests' } }, { 'retry-after': '0.01' })

    const client = buildClient({ maxAttempts: 2, baseDelayMs: 5 })

    await expect(client.request('GET', '/me')).rejects.toThrow(GraphRateLimitException)
  })
})

describe('GraphClient — beta version', () => {
  it('uses beta endpoint when apiVersion is beta', async () => {
    nock(AUTH_BASE)
      .post(`/${TENANT_ID}/oauth2/v2.0/token`)
      .reply(200, { access_token: 'fake-token', expires_in: 3600 })
    nock(GRAPH_BASE).get('/beta/me').reply(200, { displayName: 'Dave' })

    const tokenService = new ClientCredentialTokenService({
      tenantId: TENANT_ID,
      clientId: 'client-id',
      clientSecret: 'client-secret',
      scope: 'https://graph.microsoft.com/.default',
    })

    const client = new GraphClient(tokenService, { apiVersion: 'beta', retry: { maxAttempts: 0 } })
    const result = await client.request<{ displayName: string }>('GET', '/me')

    expect(result.displayName).toBe('Dave')
  })
})
