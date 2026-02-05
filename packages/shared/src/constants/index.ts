export * from './errors';

/**
 * TMDB image base URL
 */
export const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

/**
 * Valid TMDB image sizes for posters
 */
export const TMDB_POSTER_SIZES = [
  'w92',
  'w154',
  'w185',
  'w342',
  'w500',
  'w780',
  'original',
] as const;

/**
 * Valid TMDB image sizes for backdrops
 */
export const TMDB_BACKDROP_SIZES = ['w300', 'w780', 'w1280', 'original'] as const;

/**
 * Valid TMDB image sizes for profile images
 */
export const TMDB_PROFILE_SIZES = ['w45', 'w185', 'h632', 'original'] as const;

export type TMDBPosterSize = (typeof TMDB_POSTER_SIZES)[number];
export type TMDBBackdropSize = (typeof TMDB_BACKDROP_SIZES)[number];
export type TMDBProfileSize = (typeof TMDB_PROFILE_SIZES)[number];

/**
 * Minimum password length for registration
 */
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Default page size for paginated results
 */
export const DEFAULT_PAGE_SIZE = 20;

/**
 * Maximum page size for paginated results
 */
export const MAX_PAGE_SIZE = 100;

/**
 * Threshold score for "highly ranked" items used in recommendations
 */
export const HIGH_RANKING_THRESHOLD = 7;
