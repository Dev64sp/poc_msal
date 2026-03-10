export type Team = {
  id: string
  displayName: string
  description?: string
  webUrl?: string
}

export type TeamsListResponse = {
  value: Team[]
}
