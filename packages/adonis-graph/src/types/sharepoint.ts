export type SharePointSite = {
  id: string
  name?: string
  displayName?: string
  webUrl?: string
}

export type SharePointListResponse = {
  value: SharePointSite[]
}
