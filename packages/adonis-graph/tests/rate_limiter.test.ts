import { describe, it, expect, vi, beforeEach } from 'vitest'
import { TokenBucketRateLimiter } from '../src/client/rate_limiter.js'

describe('TokenBucketRateLimiter', () => {
  beforeEach(() => {
    vi.useRealTimers()
  })

  it('allows requests up to capacity without waiting', async () => {
    const limiter = new TokenBucketRateLimiter(5, 5)
    const start = Date.now()

    // 5 requests should all succeed immediately (full bucket)
    for (let i = 0; i < 5; i++) {
      await limiter.acquire()
    }

    const elapsed = Date.now() - start
    // Should complete in well under 100ms
    expect(elapsed).toBeLessThan(100)
  })

  it('rate-limits when bucket is empty', async () => {
    // 2 tokens, 10 per second → token every 100ms
    const limiter = new TokenBucketRateLimiter(2, 10)

    // Drain the bucket
    await limiter.acquire()
    await limiter.acquire()

    const start = Date.now()
    // This should wait ~100ms for the next token
    await limiter.acquire()
    const elapsed = Date.now() - start

    // Should have waited at least 50ms (generous lower bound to avoid flakiness)
    expect(elapsed).toBeGreaterThan(50)
  })

  it('does not exceed configured rate over time', async () => {
    const ratePerSec = 20 // 20 req/s
    const limiter = new TokenBucketRateLimiter(1, ratePerSec)

    // After draining 1 token, each subsequent should take ~50ms
    await limiter.acquire() // first one is free

    const start = Date.now()
    await limiter.acquire()
    const elapsed = Date.now() - start

    // Should have waited approximately 1000/20 = 50ms
    expect(elapsed).toBeGreaterThan(20)
  })
})
