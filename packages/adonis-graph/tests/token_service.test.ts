import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import nock from 'nock'
import { ClientCredentialTokenService } from '../src/auth/client_credential_token_service.js'

const TOKEN_URL_BASE = 'https://login.microsoftonline.com'
const TENANT_ID = 'test-tenant'
const TOKEN_PATH = `/${TENANT_ID}/oauth2/v2.0/token`

const config = {
  tenantId: TENANT_ID,
  clientId: 'test-client',
  clientSecret: 'test-secret',
  scope: 'https://graph.microsoft.com/.default',
}

beforeEach(() => {
  nock.cleanAll()
})

afterEach(() => {
  nock.cleanAll()
})

describe('ClientCredentialTokenService', () => {
  it('fetches a token on first call', async () => {
    nock(TOKEN_URL_BASE)
      .post(TOKEN_PATH)
      .reply(200, { access_token: 'token-abc', expires_in: 3600 })

    const svc = new ClientCredentialTokenService(config)
    const token = await svc.getToken()

    expect(token).toBe('token-abc')
  })

  it('caches the token and does not re-fetch within expiry', async () => {
    const scope = nock(TOKEN_URL_BASE)
      .post(TOKEN_PATH)
      .once()
      .reply(200, { access_token: 'token-xyz', expires_in: 3600 })

    const svc = new ClientCredentialTokenService(config)

    await svc.getToken()
    const token2 = await svc.getToken()

    expect(token2).toBe('token-xyz')
    expect(scope.isDone()).toBe(true)
    // Ensure only ONE HTTP call was made
    expect(nock.pendingMocks().length).toBe(0)
  })

  it('refreshes the token when expired', async () => {
    const svc = new ClientCredentialTokenService(config)

    // First call — short-lived token (already expired after we set expiresAt)
    nock(TOKEN_URL_BASE)
      .post(TOKEN_PATH)
      .reply(200, { access_token: 'old-token', expires_in: 1 })

    await svc.getToken()
    // Force expiry
    ;(svc as unknown as { expiresAt: number }).expiresAt = Date.now() - 1000

    nock(TOKEN_URL_BASE)
      .post(TOKEN_PATH)
      .reply(200, { access_token: 'new-token', expires_in: 3600 })

    const token = await svc.getToken()
    expect(token).toBe('new-token')
  })

  it('clears cached token when clearToken() is called', async () => {
    nock(TOKEN_URL_BASE)
      .post(TOKEN_PATH)
      .twice()
      .reply(200, { access_token: 'fresh-token', expires_in: 3600 })

    const svc = new ClientCredentialTokenService(config)

    await svc.getToken()
    svc.clearToken()

    const token = await svc.getToken()
    expect(token).toBe('fresh-token')
  })
})
