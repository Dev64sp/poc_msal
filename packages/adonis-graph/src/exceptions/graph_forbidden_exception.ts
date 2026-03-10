import { GraphClientException } from './graph_client_exception.js'
import type { GraphErrorDetail } from '../types/errors.js'

export class GraphForbiddenException extends GraphClientException {
  constructor(message = 'Forbidden', details?: GraphErrorDetail) {
    super(message, 403, details)
    this.name = 'GraphForbiddenException'
  }
}
