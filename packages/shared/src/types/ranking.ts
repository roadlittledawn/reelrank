import { MediaType } from './enums';
import { MediaItem } from './media';

/**
 * A numerical score (1-10) assigned by a user to a media item
 */
export interface Ranking {
  id: string;
  userId: string;
  tmdbId: number;
  mediaType: MediaType;
  score: number;
  createdAt: Date;
  updatedAt: Date;
  mediaItem?: MediaItem;
}

/**
 * Minimum valid ranking score
 */
export const MIN_RANKING_SCORE = 1;

/**
 * Maximum valid ranking score
 */
export const MAX_RANKING_SCORE = 10;

/**
 * Validates that a ranking score is within the valid range
 */
export function isValidRankingScore(score: number): boolean {
  return Number.isInteger(score) && score >= MIN_RANKING_SCORE && score <= MAX_RANKING_SCORE;
}
