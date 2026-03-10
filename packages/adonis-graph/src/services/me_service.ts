import type { GraphClient } from '../client/graph_client.js'
import type { UserProfile } from '../types/user.js'

export class MeService {
  constructor(private readonly client: GraphClient) {}

  getProfile(): Promise<UserProfile> {
    return this.client.request<UserProfile>('GET', '/me')
  }
}
