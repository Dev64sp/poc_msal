import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import nock from 'nock'
import { GraphClient } from '../src/client/graph_client.js'
import { ClientCredentialTokenService } from '../src/auth/client_credential_token_service.js'
import { MeService } from '../src/services/me_service.js'
import { MailService } from '../src/services/mail_service.js'
import { CalendarService } from '../src/services/calendar_service.js'
import { TeamsService } from '../src/services/teams_service.js'
import { SharePointService } from '../src/services/sharepoint_service.js'

const AUTH_BASE = 'https://login.microsoftonline.com'
const GRAPH_BASE = 'https://graph.microsoft.com'
const TENANT_ID = 'test-tenant'

function mockToken() {
  nock(AUTH_BASE)
    .post(`/${TENANT_ID}/oauth2/v2.0/token`)
    .reply(200, { access_token: 'mock-token', expires_in: 3600 })
}

function buildClient() {
  const tokenService = new ClientCredentialTokenService({
    tenantId: TENANT_ID,
    clientId: 'client-id',
    clientSecret: 'client-secret',
    scope: 'https://graph.microsoft.com/.default',
  })

  return new GraphClient(tokenService, { retry: { maxAttempts: 0 } })
}

beforeEach(() => {
  nock.cleanAll()
  nock.disableNetConnect()
})

afterEach(() => {
  nock.cleanAll()
  nock.enableNetConnect()
})

describe('MeService', () => {
  it('getProfile() returns user profile', async () => {
    mockToken()
    nock(GRAPH_BASE).get('/v1.0/me').reply(200, { id: '123', displayName: 'Alice' })

    const service = new MeService(buildClient())
    const profile = await service.getProfile()

    expect(profile.displayName).toBe('Alice')
  })
})

describe('MailService', () => {
  it('listMessages() returns messages', async () => {
    mockToken()
    nock(GRAPH_BASE)
      .get('/v1.0/me/messages')
      .reply(200, { value: [{ id: 'm1', subject: 'Hello' }] })

    const service = new MailService(buildClient())
    const result = await service.listMessages()

    expect(result.value).toHaveLength(1)
    expect(result.value[0].subject).toBe('Hello')
  })

  it('sendMail() posts the payload', async () => {
    mockToken()
    nock(GRAPH_BASE).post('/v1.0/me/sendMail').reply(202)

    const service = new MailService(buildClient())

    await expect(
      service.sendMail({
        message: {
          subject: 'Test',
          body: { contentType: 'Text', content: 'Hello!' },
          toRecipients: [{ emailAddress: { address: 'bob@example.com' } }],
        },
        saveToSentItems: true,
      })
    ).resolves.not.toThrow()
  })
})

describe('CalendarService', () => {
  it('listEvents() returns events', async () => {
    mockToken()
    nock(GRAPH_BASE)
      .get('/v1.0/me/events')
      .reply(200, { value: [{ id: 'e1', subject: 'Meeting' }] })

    const service = new CalendarService(buildClient())
    const result = await service.listEvents()

    expect(result.value[0].subject).toBe('Meeting')
  })
})

describe('TeamsService', () => {
  it('listJoinedTeams() returns teams', async () => {
    mockToken()
    nock(GRAPH_BASE)
      .get('/v1.0/me/joinedTeams')
      .reply(200, { value: [{ id: 't1', displayName: 'Engineering' }] })

    const service = new TeamsService(buildClient())
    const result = await service.listJoinedTeams()

    expect(result.value[0].displayName).toBe('Engineering')
  })
})

describe('SharePointService', () => {
  it('listSites() returns sites without search', async () => {
    mockToken()
    nock(GRAPH_BASE)
      .get('/v1.0/sites')
      .reply(200, { value: [{ id: 's1', displayName: 'Intranet' }] })

    const service = new SharePointService(buildClient())
    const result = await service.listSites()

    expect(result.value[0].displayName).toBe('Intranet')
  })

  it('listSites() includes search parameter', async () => {
    mockToken()
    nock(GRAPH_BASE)
      .get('/v1.0/sites')
      .query({ search: 'dev' })
      .reply(200, { value: [{ id: 's2', displayName: 'Dev Portal' }] })

    const service = new SharePointService(buildClient())
    const result = await service.listSites('dev')

    expect(result.value[0].displayName).toBe('Dev Portal')
  })
})
