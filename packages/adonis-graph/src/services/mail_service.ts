import type { GraphClient } from '../client/graph_client.js'
import type { MailListResponse, SendMailPayload } from '../types/mail.js'

export class MailService {
  constructor(private readonly client: GraphClient) {}

  listMessages(userId = 'me'): Promise<MailListResponse> {
    return this.client.request<MailListResponse>('GET', `/${userId}/messages`)
  }

  sendMail(payload: SendMailPayload, userId = 'me'): Promise<void> {
    return this.client.request<void>('POST', `/${userId}/sendMail`, payload)
  }
}
