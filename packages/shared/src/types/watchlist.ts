import { MediaType } from './enums';
import { MediaItem } from './media';

/**
 * An item within a user's watchlist
 */
export interface WatchlistItem {
  tmdbId: number;
  mediaType: MediaType;
  addedAt: Date;
  mediaItem?: MediaItem;
}

/**
 * A special system list containing media items the user intends to watch
 */
export interface Watchlist {
  id: string;
  userId: string;
  items: WatchlistItem[];
  itemCount: number;
}
