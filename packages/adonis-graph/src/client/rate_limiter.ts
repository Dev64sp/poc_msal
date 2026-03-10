/**
 * Token-bucket rate limiter.
 * Allows a burst up to `capacity`, refilling at `refillRate` tokens/second.
 */
export class TokenBucketRateLimiter {
  private tokens: number
  private lastRefill: number

  constructor(
    private readonly capacity: number,
    private readonly refillRatePerSecond: number
  ) {
    this.tokens = capacity
    this.lastRefill = Date.now()
  }

  /**
   * Acquire one token, waiting if necessary.
   * Returns a promise that resolves when the token is available.
   */
  async acquire(): Promise<void> {
    this.refill()

    if (this.tokens >= 1) {
      this.tokens -= 1
      return
    }

    // How long until the next token is available
    const waitMs = Math.ceil((1 - this.tokens) / this.refillRatePerSecond) * 1_000
    await sleep(waitMs)
    this.refill()
    this.tokens -= 1
  }

  private refill(): void {
    const now = Date.now()
    const elapsed = (now - this.lastRefill) / 1_000
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillRatePerSecond)
    this.lastRefill = now
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
