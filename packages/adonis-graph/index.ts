// Client
export { GraphClient } from './src/client/graph_client.js'
export type { GraphClientConfig } from './src/client/graph_client.js'
export { TokenBucketRateLimiter } from './src/client/rate_limiter.js'

// Auth
export { ClientCredentialTokenService } from './src/auth/client_credential_token_service.js'
export type { TokenServiceConfig } from './src/auth/client_credential_token_service.js'

// Services
export { MeService } from './src/services/me_service.js'
export { MailService } from './src/services/mail_service.js'
export { CalendarService } from './src/services/calendar_service.js'
export { TeamsService } from './src/services/teams_service.js'
export { SharePointService } from './src/services/sharepoint_service.js'

// Exceptions
export { GraphClientException } from './src/exceptions/graph_client_exception.js'
export { GraphForbiddenException } from './src/exceptions/graph_forbidden_exception.js'
export { GraphRateLimitException } from './src/exceptions/graph_rate_limit_exception.js'

// Types
export type { UserProfile } from './src/types/user.js'
export type { MailMessage, SendMailPayload, MailListResponse, Recipient, EmailAddress } from './src/types/mail.js'
export type { CalendarEvent, CalendarListResponse, DateTimeTimeZone } from './src/types/calendar.js'
export type { Team, TeamsListResponse } from './src/types/teams.js'
export type { SharePointSite, SharePointListResponse } from './src/types/sharepoint.js'
export type { GraphErrorBody, GraphErrorDetail } from './src/types/errors.js'
