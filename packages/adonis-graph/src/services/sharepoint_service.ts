import type { GraphClient } from '../client/graph_client.js'
import type { SharePointListResponse } from '../types/sharepoint.js'

export class SharePointService {
  constructor(private readonly client: GraphClient) {}

  listSites(search?: string): Promise<SharePointListResponse> {
    const q = search ? `?search=${encodeURIComponent(search)}` : ''
    return this.client.request<SharePointListResponse>('GET', `/sites${q}`)
  }
}
