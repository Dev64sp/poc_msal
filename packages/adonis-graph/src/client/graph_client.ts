import axios, { type AxiosError, type Method } from 'axios'
import type { ClientCredentialTokenService } from '../auth/client_credential_token_service.js'
import { GraphClientException } from '../exceptions/graph_client_exception.js'
import { GraphForbiddenException } from '../exceptions/graph_forbidden_exception.js'
import { GraphRateLimitException } from '../exceptions/graph_rate_limit_exception.js'
import type { GraphErrorBody } from '../types/errors.js'
import { TokenBucketRateLimiter } from './rate_limiter.js'

export type GraphClientConfig = {
  /** Graph API version — default: 'v1.0' */
  apiVersion?: 'v1.0' | 'beta' | string
  /** Request timeout in ms — default: 15_000 */
  timeoutMs?: number
  /** Retry settings */
  retry?: {
    /** Maximum number of retry attempts — default: 3 */
    maxAttempts?: number
    /** Base backoff delay in ms — default: 500 */
    baseDelayMs?: number
    /** Maximum backoff delay in ms — default: 30_000 */
    maxDelayMs?: number
  }
  /** Client-side rate limiter settings (optional) */
  rateLimiter?: {
    enabled: boolean
    /** Max burst capacity (tokens) — default: 10 */
    capacity?: number
    /** Tokens refilled per second — default: 5 */
    refillRatePerSecond?: number
  }
}

const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504])

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Exponential backoff with full jitter.
 * Formula: min(maxDelay, base * 2^attempt) * random(0..1)
 */
function backoffDelay(attempt: number, baseMs: number, maxMs: number): number {
  const exp = Math.min(maxMs, baseMs * Math.pow(2, attempt))
  return exp * Math.random()
}

export class GraphClient {
  private readonly baseUrl: string
  private readonly timeoutMs: number
  private readonly retryConfig: Required<NonNullable<GraphClientConfig['retry']>>
  private readonly rateLimiter: TokenBucketRateLimiter | null

  constructor(
    private readonly tokenService: ClientCredentialTokenService,
    private readonly config: GraphClientConfig = {}
  ) {
    const apiVersion = config.apiVersion ?? 'v1.0'
    this.baseUrl = `https://graph.microsoft.com/${apiVersion}`
    this.timeoutMs = config.timeoutMs ?? 15_000

    this.retryConfig = {
      maxAttempts: config.retry?.maxAttempts ?? 3,
      baseDelayMs: config.retry?.baseDelayMs ?? 500,
      maxDelayMs: config.retry?.maxDelayMs ?? 30_000,
    }

    const rl = config.rateLimiter
    this.rateLimiter =
      rl?.enabled === true
        ? new TokenBucketRateLimiter(rl.capacity ?? 10, rl.refillRatePerSecond ?? 5)
        : null
  }

  /**
   * Perform a typed request against the Microsoft Graph API.
   * Includes automatic retry with exponential backoff + jitter, and optional rate limiting.
   */
  async request<T = unknown>(method: Method, path: string, data?: unknown): Promise<T> {
    if (this.rateLimiter) {
      await this.rateLimiter.acquire()
    }

    let lastError: Error | undefined

    for (let attempt = 0; attempt <= this.retryConfig.maxAttempts; attempt++) {
      if (attempt > 0) {
        const delay = backoffDelay(attempt - 1, this.retryConfig.baseDelayMs, this.retryConfig.maxDelayMs)
        await sleep(delay)
      }

      try {
        const token = await this.tokenService.getToken()

        const res = await axios({
          method,
          url: `${this.baseUrl}${path}`,
          data,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          timeout: this.timeoutMs,
        })

        return res.data as T
      } catch (e) {
        const err = e as AxiosError<GraphErrorBody>
        const status = err.response?.status
        const body = err.response?.data
        const errorDetail = body?.error

        // 403 — not retryable
        if (status === 403) {
          throw new GraphForbiddenException(errorDetail?.message ?? 'Forbidden', errorDetail)
        }

        // 429 — rate limited by Microsoft, honour Retry-After if present
        if (status === 429) {
          const retryAfterHeader = err.response?.headers?.['retry-after']
          const retryAfterSec = retryAfterHeader ? parseFloat(String(retryAfterHeader)) : undefined

          if (attempt < this.retryConfig.maxAttempts) {
            const waitMs = retryAfterSec != null ? retryAfterSec * 1_000 : backoffDelay(attempt, this.retryConfig.baseDelayMs, this.retryConfig.maxDelayMs)
            await sleep(waitMs)
            lastError = new GraphRateLimitException(retryAfterSec, errorDetail)
            continue
          }

          throw new GraphRateLimitException(retryAfterSec, errorDetail)
        }

        // Retryable server errors (5xx) and network errors
        const isNetworkError = !err.response
        const isRetryableStatus = status !== undefined && RETRYABLE_STATUS_CODES.has(status)

        if ((isNetworkError || isRetryableStatus) && attempt < this.retryConfig.maxAttempts) {
          lastError = new GraphClientException(
            errorDetail?.message ?? err.message,
            status,
            errorDetail
          )
          continue
        }

        throw new GraphClientException(
          errorDetail?.message ?? err.message,
          status,
          errorDetail
        )
      }
    }

    throw lastError ?? new GraphClientException('Request failed after retries')
  }
}
