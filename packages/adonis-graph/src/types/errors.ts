/**
 * Graph API error details returned by Microsoft
 */
export type GraphErrorDetail = {
  code?: string
  message?: string
  innerError?: Record<string, unknown>
}

export type GraphErrorBody = {
  error?: GraphErrorDetail
}
