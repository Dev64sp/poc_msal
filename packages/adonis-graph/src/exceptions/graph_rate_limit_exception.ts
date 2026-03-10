import { GraphClientException } from './graph_client_exception.js'
import type { GraphErrorDetail } from '../types/errors.js'

export class GraphRateLimitException extends GraphClientException {
  constructor(
    public readonly retryAfterSeconds?: number,
    details?: GraphErrorDetail
  ) {
    super('Too Many Requests — rate limit exceeded', 429, details)
    this.name = 'GraphRateLimitException'
  }
}
