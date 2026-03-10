import type { GraphClient } from '../client/graph_client.js'
import type { TeamsListResponse } from '../types/teams.js'

export class TeamsService {
  constructor(private readonly client: GraphClient) {}

  listJoinedTeams(userId = 'me'): Promise<TeamsListResponse> {
    return this.client.request<TeamsListResponse>('GET', `/${userId}/joinedTeams`)
  }
}
