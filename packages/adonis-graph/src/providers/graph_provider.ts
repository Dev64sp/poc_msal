import type { ApplicationService } from '@adonisjs/core/types'
import { ClientCredentialTokenService } from '../auth/client_credential_token_service.js'
import { GraphClient } from '../client/graph_client.js'

export default class GraphProvider {
  constructor(protected app: ApplicationService) {}

  register() {
    this.app.container.singleton(ClientCredentialTokenService, async () => {
      const config = await this.app.config.get<{
        tenantId: string
        clientId: string
        clientSecret: string
        scope: string
        apiVersion?: string
        timeoutMs?: number
        retry?: {
          maxAttempts?: number
          baseDelayMs?: number
          maxDelayMs?: number
        }
        rateLimiter?: {
          enabled: boolean
          capacity?: number
          refillRatePerSecond?: number
        }
      }>('graph')

      return new ClientCredentialTokenService({
        tenantId: config.tenantId,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        scope: config.scope,
        timeoutMs: config.timeoutMs,
      })
    })

    this.app.container.singleton(GraphClient, async (resolver) => {
      const config = await this.app.config.get<{
        apiVersion?: string
        timeoutMs?: number
        retry?: {
          maxAttempts?: number
          baseDelayMs?: number
          maxDelayMs?: number
        }
        rateLimiter?: {
          enabled: boolean
          capacity?: number
          refillRatePerSecond?: number
        }
      }>('graph')

      const tokenService = await resolver.make(ClientCredentialTokenService)

      return new GraphClient(tokenService, {
        apiVersion: config.apiVersion,
        timeoutMs: config.timeoutMs,
        retry: config.retry,
        rateLimiter: config.rateLimiter,
      })
    })
  }
}
