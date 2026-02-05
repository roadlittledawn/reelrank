import { MediaType } from './enums';

/**
 * Genre information from TMDB
 */
export interface Genre {
  id: number;
  name: string;
}

/**
 * A movie or TV show entity with associated metadata
 */
export interface MediaItem {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  overview?: string;
  posterPath?: string;
  backdropPath?: string;
  releaseDate?: string;
  genres: Genre[];
  runtime?: number;
  voteAverage?: number;
  // TV-specific fields
  numberOfSeasons?: number;
  numberOfEpisodes?: number;
  // User-specific fields (populated when authenticated)
  userRanking?: number;
  isInWatchlist?: boolean;
}

/**
 * Search result response structure
 */
export interface SearchResult {
  results: MediaItem[];
  page: number;
  totalPages: number;
  totalResults: number;
}
