import { Genre } from './media';
import { Ranking } from './ranking';

/**
 * User statistics for profile display
 */
export interface UserStats {
  totalRankings: number;
  averageRanking: number;
  favoriteGenres: Genre[];
  recentActivity: RankingActivity[];
}

/**
 * Recent ranking activity entry
 */
export interface RankingActivity {
  ranking: Ranking;
  action: string;
  timestamp: Date;
}

/**
 * Registered user entity
 */
export interface User {
  id: string;
  email: string;
  displayName?: string;
  createdAt: Date;
  stats?: UserStats;
}

/**
 * Authentication payload returned after login/register
 */
export interface AuthPayload {
  user: User;
}
