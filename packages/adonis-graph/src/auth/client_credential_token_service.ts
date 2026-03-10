import axios from 'axios'

export type TokenServiceConfig = {
  tenantId: string
  clientId: string
  clientSecret: string
  scope: string
  /** Request timeout in ms (default: 10_000) */
  timeoutMs?: number
}

/**
 * Fetches and caches an OAuth2 client_credentials token.
 * Automatically refreshes before expiry (5-second buffer).
 */
export class ClientCredentialTokenService {
  private token?: string
  private expiresAt?: number

  constructor(private readonly config: TokenServiceConfig) {}

  async getToken(): Promise<string> {
    if (this.token && this.expiresAt && this.expiresAt > Date.now() + 5_000) {
      return this.token
    }

    const url = `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/token`

    const res = await axios.post(
      url,
      new URLSearchParams({
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        scope: this.config.scope,
        grant_type: 'client_credentials',
      }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: this.config.timeoutMs ?? 10_000,
      }
    )

    this.token = res.data.access_token as string
    this.expiresAt = Date.now() + Number(res.data.expires_in) * 1_000

    return this.token
  }

  /** Force clear cached token (useful for tests or after auth errors). */
  clearToken(): void {
    this.token = undefined
    this.expiresAt = undefined
  }
}
