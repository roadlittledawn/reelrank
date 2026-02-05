import { MediaType, ListVisibility } from './enums';
import { MediaItem } from './media';

/**
 * An item within a user's custom list
 */
export interface ListItem {
  tmdbId: number;
  mediaType: MediaType;
  position: number;
  addedAt: Date;
  mediaItem?: MediaItem;
}

/**
 * A user-created collection of media items
 */
export interface List {
  id: string;
  userId: string;
  name: string;
  description?: string;
  visibility: ListVisibility;
  items: ListItem[];
  itemCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Input for creating a new list
 */
export interface CreateListInput {
  name: string;
  description?: string;
  visibility?: ListVisibility;
}

/**
 * Input for updating an existing list
 */
export interface UpdateListInput {
  name?: string;
  description?: string;
  visibility?: ListVisibility;
}

/**
 * Input for reordering list items
 */
export interface ReorderItem {
  tmdbId: number;
  mediaType: MediaType;
  position: number;
}
