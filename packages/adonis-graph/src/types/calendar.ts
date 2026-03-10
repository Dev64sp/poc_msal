export type DateTimeTimeZone = {
  dateTime: string
  timeZone?: string
}

export type CalendarEvent = {
  id?: string
  subject?: string
  start?: DateTimeTimeZone
  end?: DateTimeTimeZone
  organizer?: { emailAddress: { name?: string; address?: string } }
  isAllDay?: boolean
  webLink?: string
}

export type CalendarListResponse = {
  value: CalendarEvent[]
  '@odata.nextLink'?: string
}
