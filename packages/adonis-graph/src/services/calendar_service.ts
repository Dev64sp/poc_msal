import type { GraphClient } from '../client/graph_client.js'
import type { CalendarListResponse } from '../types/calendar.js'

export class CalendarService {
  constructor(private readonly client: GraphClient) {}

  listEvents(userId = 'me'): Promise<CalendarListResponse> {
    return this.client.request<CalendarListResponse>('GET', `/${userId}/events`)
  }
}
