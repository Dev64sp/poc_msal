export type EmailAddress = {
  address: string
  name?: string
}

export type Recipient = {
  emailAddress: EmailAddress
}

export type MailMessage = {
  id?: string
  subject?: string
  from?: { emailAddress: EmailAddress }
  toRecipients?: Recipient[]
  body?: { contentType: string; content: string }
  receivedDateTime?: string
}

export type SendMailPayload = {
  message: {
    subject: string
    body: {
      contentType: 'Text' | 'HTML'
      content: string
    }
    toRecipients: Recipient[]
    ccRecipients?: Recipient[]
    bccRecipients?: Recipient[]
  }
  saveToSentItems?: boolean
}

export type MailListResponse = {
  value: MailMessage[]
  '@odata.nextLink'?: string
}
