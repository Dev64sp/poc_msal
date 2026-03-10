import type { GraphErrorDetail } from '../types/errors.js'

export class GraphClientException extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly details?: GraphErrorDetail
  ) {
    super(message)
    this.name = 'GraphClientException'
    // Maintain proper prototype chain in ES5 targets
    Object.setPrototypeOf(this, new.target.prototype)
  }
}
