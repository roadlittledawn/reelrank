/**
 * Error codes for the ReelRank application
 */
export const ErrorCodes = {
  // Authentication errors
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  UNAUTHORIZED: 'UNAUTHORIZED',
  EMAIL_EXISTS: 'EMAIL_EXISTS',
  INVALID_EMAIL: 'INVALID_EMAIL',
  WEAK_PASSWORD: 'WEAK_PASSWORD',

  // Validation errors
  INVALID_RANKING: 'INVALID_RANKING',
  INVALID_LIST_NAME: 'INVALID_LIST_NAME',
  LIST_NOT_FOUND: 'LIST_NOT_FOUND',
  MEDIA_NOT_FOUND: 'MEDIA_NOT_FOUND',
  ACCESS_DENIED: 'ACCESS_DENIED',

  // External service errors
  TMDB_UNAVAILABLE: 'TMDB_UNAVAILABLE',
  RATE_LIMITED: 'RATE_LIMITED',
  DATABASE_ERROR: 'DATABASE_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

/**
 * User-friendly error messages mapped to error codes
 */
export const ErrorMessages: Record<ErrorCode, string> = {
  [ErrorCodes.INVALID_CREDENTIALS]: 'Invalid email or password',
  [ErrorCodes.SESSION_EXPIRED]: 'Your session has expired. Please sign in again.',
  [ErrorCodes.INVALID_TOKEN]: 'Authentication required',
  [ErrorCodes.UNAUTHORIZED]: 'Authentication required',
  [ErrorCodes.EMAIL_EXISTS]: 'An account with this email already exists',
  [ErrorCodes.INVALID_EMAIL]: 'Please enter a valid email address',
  [ErrorCodes.WEAK_PASSWORD]: 'Password must be at least 8 characters',
  [ErrorCodes.INVALID_RANKING]: 'Ranking must be between 1 and 10',
  [ErrorCodes.INVALID_LIST_NAME]: 'List name is required',
  [ErrorCodes.LIST_NOT_FOUND]: 'List not found',
  [ErrorCodes.MEDIA_NOT_FOUND]: 'Movie or TV show not found',
  [ErrorCodes.ACCESS_DENIED]: "You don't have access to this list",
  [ErrorCodes.TMDB_UNAVAILABLE]: 'Unable to fetch movie data. Please try again later.',
  [ErrorCodes.RATE_LIMITED]: 'Too many requests. Please wait a moment.',
  [ErrorCodes.DATABASE_ERROR]: 'Service temporarily unavailable',
};
