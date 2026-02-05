# Design Document: ReelRank

## Overview

ReelRank is a monorepo web application for tracking, ranking, and discovering movies and TV shows. The system consists of three main components:

1. **Next.js Frontend** - React-based web application deployed to Netlify
2. **Netlify Functions Proxy** - Serverless functions handling authentication and API proxying
3. **GraphQL API** - Fastify + Mercurius backend deployed to AWS Lambda with MongoDB

The application integrates with TMDB API for catalog data while maintaining user data (rankings, lists, watchlists) in MongoDB.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Client Browser                                  │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Netlify (Frontend Host)                            │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────┐   │
│  │      Next.js Frontend       │  │       Netlify Functions             │   │
│  │  - Pages & Components       │  │  - /api/graphql (proxy)             │   │
│  │  - Client-side state        │  │  - /api/auth/* (auth endpoints)     │   │
│  │  - TMDB image rendering     │  │  - Cookie ↔ JWT translation         │   │
│  └─────────────────────────────┘  └─────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                   ▼
┌───────────────────────────────┐     ┌───────────────────────────────────────┐
│         TMDB API              │     │           AWS Lambda                   │
│  - Search movies/TV           │     │  ┌─────────────────────────────────┐  │
│  - Get details                │     │  │   GraphQL API (Fastify/Mercurius)│  │
│  - Get recommendations        │     │  │   - JWT validation               │  │
│  - Images via CDN             │     │  │   - Business logic               │  │
└───────────────────────────────┘     │  │   - TMDB integration             │  │
                                      │  └─────────────────────────────────┘  │
                                      └───────────────────────────────────────┘
                                                        │
                                                        ▼
                                      ┌───────────────────────────────────────┐
                                      │           MongoDB Atlas               │
                                      │  - Users collection                   │
                                      │  - Rankings collection                │
                                      │  - Lists collection                   │
                                      │  - Watchlists collection              │
                                      └───────────────────────────────────────┘
```

## Components and Interfaces

### Monorepo Structure

```
reelrank/
├── packages/
│   ├── web/                    # Next.js frontend
│   │   ├── src/
│   │   │   ├── app/            # App router pages
│   │   │   ├── components/     # React components
│   │   │   ├── lib/            # Utilities, hooks, GraphQL client
│   │   │   └── types/          # TypeScript types
│   │   ├── netlify/
│   │   │   └── functions/      # Netlify serverless functions
│   │   ├── next.config.js
│   │   ├── netlify.toml
│   │   └── package.json
│   │
│   ├── api/                    # GraphQL API
│   │   ├── src/
│   │   │   ├── schema/         # GraphQL schema definitions
│   │   │   ├── resolvers/      # GraphQL resolvers
│   │   │   ├── services/       # Business logic services
│   │   │   ├── models/         # MongoDB models
│   │   │   ├── middleware/     # Auth middleware
│   │   │   └── index.ts        # Lambda handler
│   │   ├── serverless.yml      # AWS Lambda config
│   │   └── package.json
│   │
│   └── shared/                 # Shared types and utilities
│       ├── src/
│       │   ├── types/          # Shared TypeScript types
│       │   └── constants/      # Shared constants
│       └── package.json
│
├── package.json                # Root package.json (workspaces)
├── pnpm-workspace.yaml         # pnpm workspace config
└── tsconfig.base.json          # Shared TypeScript config
```

### Authentication Flow

```
┌──────────┐     ┌─────────────────┐     ┌─────────────────┐     ┌───────────┐
│  Client  │     │ Netlify Function│     │   GraphQL API   │     │  MongoDB  │
└────┬─────┘     └────────┬────────┘     └────────┬────────┘     └─────┬─────┘
     │                    │                       │                    │
     │ POST /api/auth/login                       │                    │
     │ {email, password}  │                       │                    │
     │───────────────────>│                       │                    │
     │                    │                       │                    │
     │                    │ mutation login        │                    │
     │                    │──────────────────────>│                    │
     │                    │                       │                    │
     │                    │                       │ Find user          │
     │                    │                       │───────────────────>│
     │                    │                       │<───────────────────│
     │                    │                       │                    │
     │                    │                       │ Verify password    │
     │                    │                       │ Generate JWT       │
     │                    │                       │                    │
     │                    │ {token, user}         │                    │
     │                    │<──────────────────────│                    │
     │                    │                       │                    │
     │ Set-Cookie: session│                       │                    │
     │ (HTTP-only)        │                       │                    │
     │<───────────────────│                       │                    │
     │                    │                       │                    │
```

**Subsequent Authenticated Requests:**

```
┌──────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Client  │     │ Netlify Function│     │   GraphQL API   │
└────┬─────┘     └────────┬────────┘     └────────┬────────┘
     │                    │                       │
     │ POST /api/graphql  │                       │
     │ Cookie: session=...│                       │
     │ {query}            │                       │
     │───────────────────>│                       │
     │                    │                       │
     │                    │ Decode session cookie │
     │                    │ Extract/refresh JWT   │
     │                    │                       │
     │                    │ POST /graphql         │
     │                    │ Authorization: Bearer │
     │                    │ {query}               │
     │                    │──────────────────────>│
     │                    │                       │
     │                    │                       │ Validate JWT
     │                    │                       │ Execute query
     │                    │                       │
     │                    │ {data}                │
     │                    │<──────────────────────│
     │                    │                       │
     │ {data}             │                       │
     │<───────────────────│                       │
```

### GraphQL Schema

```graphql
# Enums
enum MediaType {
  MOVIE
  TV
}

enum ListVisibility {
  PUBLIC
  PRIVATE
}

# Types
type User {
  id: ID!
  email: String!
  displayName: String
  createdAt: DateTime!
  stats: UserStats
}

type UserStats {
  totalRankings: Int!
  averageRanking: Float!
  favoriteGenres: [Genre!]!
  recentActivity: [RankingActivity!]!
}

type MediaItem {
  tmdbId: Int!
  mediaType: MediaType!
  title: String!
  overview: String
  posterPath: String
  backdropPath: String
  releaseDate: String
  genres: [Genre!]!
  runtime: Int
  voteAverage: Float
  # TV-specific
  numberOfSeasons: Int
  numberOfEpisodes: Int
  # User-specific (requires auth)
  userRanking: Int
  isInWatchlist: Boolean
}

type Genre {
  id: Int!
  name: String!
}

type Ranking {
  id: ID!
  userId: ID!
  tmdbId: Int!
  mediaType: MediaType!
  score: Int!
  createdAt: DateTime!
  updatedAt: DateTime!
  mediaItem: MediaItem
}

type RankingActivity {
  ranking: Ranking!
  action: String!
  timestamp: DateTime!
}

type List {
  id: ID!
  userId: ID!
  name: String!
  description: String
  visibility: ListVisibility!
  items: [ListItem!]!
  itemCount: Int!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type ListItem {
  tmdbId: Int!
  mediaType: MediaType!
  position: Int!
  addedAt: DateTime!
  mediaItem: MediaItem
}

type Watchlist {
  id: ID!
  userId: ID!
  items: [WatchlistItem!]!
  itemCount: Int!
}

type WatchlistItem {
  tmdbId: Int!
  mediaType: MediaType!
  addedAt: DateTime!
  mediaItem: MediaItem
}

type SearchResult {
  results: [MediaItem!]!
  page: Int!
  totalPages: Int!
  totalResults: Int!
}

type AuthPayload {
  user: User!
}

# Inputs
input RegisterInput {
  email: String!
  password: String!
  displayName: String
}

input LoginInput {
  email: String!
  password: String!
}

input SearchFilters {
  query: String
  mediaType: MediaType
  genres: [Int!]
  yearFrom: Int
  yearTo: Int
  director: String
  page: Int
}

input CreateListInput {
  name: String!
  description: String
  visibility: ListVisibility
}

input UpdateListInput {
  name: String
  description: String
  visibility: ListVisibility
}

input ReorderListItemsInput {
  itemIds: [ReorderItem!]!
}

input ReorderItem {
  tmdbId: Int!
  mediaType: MediaType!
  position: Int!
}

# Queries
type Query {
  # Auth
  me: User

  # Media
  searchMedia(filters: SearchFilters!): SearchResult!
  getMediaDetails(tmdbId: Int!, mediaType: MediaType!): MediaItem
  getRecommendations(limit: Int): [MediaItem!]!
  getTrending(mediaType: MediaType, page: Int): SearchResult!

  # Rankings
  myRankings(mediaType: MediaType, page: Int, limit: Int): [Ranking!]!
  getRanking(tmdbId: Int!, mediaType: MediaType!): Ranking

  # Lists
  myLists: [List!]!
  getList(id: ID!): List
  getPublicList(id: ID!): List

  # Watchlist
  myWatchlist: Watchlist!
}

# Mutations
type Mutation {
  # Auth
  register(input: RegisterInput!): AuthPayload!
  login(input: LoginInput!): AuthPayload!
  loginWithGoogle(token: String!): AuthPayload!
  logout: Boolean!

  # Rankings
  setRanking(tmdbId: Int!, mediaType: MediaType!, score: Int!): Ranking!
  removeRanking(tmdbId: Int!, mediaType: MediaType!): Boolean!

  # Lists
  createList(input: CreateListInput!): List!
  updateList(id: ID!, input: UpdateListInput!): List!
  deleteList(id: ID!): Boolean!
  addToList(listId: ID!, tmdbId: Int!, mediaType: MediaType!): List!
  removeFromList(listId: ID!, tmdbId: Int!, mediaType: MediaType!): List!
  reorderListItems(listId: ID!, input: ReorderListItemsInput!): List!

  # Watchlist
  addToWatchlist(tmdbId: Int!, mediaType: MediaType!): Watchlist!
  removeFromWatchlist(tmdbId: Int!, mediaType: MediaType!): Watchlist!
}

scalar DateTime
```

### Service Layer

#### TMDBService

Handles all communication with TMDB API:

```typescript
interface TMDBService {
  searchMulti(query: string, page?: number): Promise<TMDBSearchResponse>;
  searchMovies(
    query: string,
    filters?: MovieFilters,
  ): Promise<TMDBSearchResponse>;
  searchTV(query: string, filters?: TVFilters): Promise<TMDBSearchResponse>;
  getMovieDetails(movieId: number): Promise<TMDBMovieDetails>;
  getTVDetails(tvId: number): Promise<TMDBTVDetails>;
  getMovieCredits(movieId: number): Promise<TMDBCredits>;
  getTVCredits(tvId: number): Promise<TMDBCredits>;
  getMovieRecommendations(movieId: number): Promise<TMDBSearchResponse>;
  getTVRecommendations(tvId: number): Promise<TMDBSearchResponse>;
  getTrending(
    mediaType: "movie" | "tv" | "all",
    timeWindow?: "day" | "week",
  ): Promise<TMDBSearchResponse>;
  discoverMovies(filters: DiscoverFilters): Promise<TMDBSearchResponse>;
  discoverTV(filters: DiscoverFilters): Promise<TMDBSearchResponse>;
}
```

#### AuthService

Handles user authentication:

```typescript
interface AuthService {
  register(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<AuthResult>;
  login(email: string, password: string): Promise<AuthResult>;
  loginWithGoogle(googleToken: string): Promise<AuthResult>;
  validateToken(token: string): Promise<TokenPayload>;
  generateToken(userId: string): string;
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, hash: string): Promise<boolean>;
}
```

#### RankingService

Manages user rankings:

```typescript
interface RankingService {
  setRanking(
    userId: string,
    tmdbId: number,
    mediaType: MediaType,
    score: number,
  ): Promise<Ranking>;
  getRanking(
    userId: string,
    tmdbId: number,
    mediaType: MediaType,
  ): Promise<Ranking | null>;
  getUserRankings(userId: string, filters?: RankingFilters): Promise<Ranking[]>;
  removeRanking(
    userId: string,
    tmdbId: number,
    mediaType: MediaType,
  ): Promise<boolean>;
  getUserStats(userId: string): Promise<UserStats>;
}
```

#### ListService

Manages custom lists:

```typescript
interface ListService {
  createList(userId: string, input: CreateListInput): Promise<List>;
  updateList(
    userId: string,
    listId: string,
    input: UpdateListInput,
  ): Promise<List>;
  deleteList(userId: string, listId: string): Promise<boolean>;
  getList(listId: string, requestingUserId?: string): Promise<List | null>;
  getUserLists(userId: string): Promise<List[]>;
  addItem(
    userId: string,
    listId: string,
    tmdbId: number,
    mediaType: MediaType,
  ): Promise<List>;
  removeItem(
    userId: string,
    listId: string,
    tmdbId: number,
    mediaType: MediaType,
  ): Promise<List>;
  reorderItems(
    userId: string,
    listId: string,
    items: ReorderItem[],
  ): Promise<List>;
}
```

#### WatchlistService

Manages user watchlists:

```typescript
interface WatchlistService {
  getWatchlist(userId: string): Promise<Watchlist>;
  addItem(
    userId: string,
    tmdbId: number,
    mediaType: MediaType,
  ): Promise<Watchlist>;
  removeItem(
    userId: string,
    tmdbId: number,
    mediaType: MediaType,
  ): Promise<Watchlist>;
  isInWatchlist(
    userId: string,
    tmdbId: number,
    mediaType: MediaType,
  ): Promise<boolean>;
  createDefaultWatchlist(userId: string): Promise<Watchlist>;
}
```

#### RecommendationService

Generates personalized recommendations:

```typescript
interface RecommendationService {
  getRecommendations(userId: string, limit?: number): Promise<MediaItem[]>;
  getPopularFallback(limit?: number): Promise<MediaItem[]>;
}
```

## Data Models

### MongoDB Collections

#### Users Collection

```typescript
interface UserDocument {
  _id: ObjectId;
  email: string;
  passwordHash?: string; // null for OAuth users
  googleId?: string; // for Google OAuth users
  displayName?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Rankings Collection

```typescript
interface RankingDocument {
  _id: ObjectId;
  userId: ObjectId;
  tmdbId: number;
  mediaType: "movie" | "tv";
  score: number; // 1-10
  createdAt: Date;
  updatedAt: Date;
}

// Indexes:
// - { userId: 1, tmdbId: 1, mediaType: 1 } unique
// - { userId: 1, score: -1 }
// - { userId: 1, updatedAt: -1 }
```

#### Lists Collection

```typescript
interface ListDocument {
  _id: ObjectId;
  userId: ObjectId;
  name: string;
  description?: string;
  visibility: "public" | "private";
  items: ListItemDocument[];
  createdAt: Date;
  updatedAt: Date;
}

interface ListItemDocument {
  tmdbId: number;
  mediaType: "movie" | "tv";
  position: number;
  addedAt: Date;
}

// Indexes:
// - { userId: 1 }
// - { visibility: 1, _id: 1 }
```

#### Watchlists Collection

```typescript
interface WatchlistDocument {
  _id: ObjectId;
  userId: ObjectId; // unique
  items: WatchlistItemDocument[];
  updatedAt: Date;
}

interface WatchlistItemDocument {
  tmdbId: number;
  mediaType: "movie" | "tv";
  addedAt: Date;
}

// Indexes:
// - { userId: 1 } unique
```

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Registration Creates Valid User Session

_For any_ valid email and password combination that doesn't already exist in the database, registration SHALL create a user document in MongoDB and return a valid HTTP-only session cookie.

**Validates: Requirements 1.1**

### Property 2: Login Authentication Consistency

_For any_ registered user with email/password credentials, providing the correct password SHALL result in successful authentication, and providing any incorrect password SHALL result in authentication failure.

**Validates: Requirements 1.3**

### Property 3: Cookie-to-JWT Translation Integrity

_For any_ valid session cookie, the Netlify proxy SHALL produce a JWT that, when decoded, contains the same user ID as the session, and the JWT SHALL be valid according to the API's validation rules.

**Validates: Requirements 1.5, 11.2**

### Property 4: JWT Validation Correctness

_For any_ JWT token, the GraphQL API SHALL accept it if and only if it was signed with the correct secret, has not expired, and contains a valid user ID.

**Validates: Requirements 1.6, 10.3**

### Property 5: Authentication Error Opacity

_For any_ invalid credential submission (wrong email, wrong password, or both), the error message returned SHALL be identical and SHALL NOT reveal which field was incorrect.

**Validates: Requirements 1.8**

### Property 6: Search Filter Correctness

_For any_ combination of search filters (genre, year range, media type, director), all returned Media_Items SHALL satisfy ALL applied filter criteria (AND logic).

**Validates: Requirements 2.2, 2.3, 2.4, 2.5, 2.6**

### Property 7: Media Details Completeness

_For any_ Media_Item fetched from TMDB, the response SHALL contain title, overview, release date, genres, and poster path. _For any_ TV show, the response SHALL additionally contain number of seasons and episodes.

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 8: User-Specific Media Data Accuracy

_For any_ Media_Item viewed by an authenticated user, if the user has ranked that item, the ranking SHALL be displayed; if the item is in the user's watchlist, the watchlist indicator SHALL be true.

**Validates: Requirements 3.4, 3.5**

### Property 9: Ranking Validation and Storage

_For any_ ranking submission with a score between 1 and 10 inclusive, the ranking SHALL be stored in MongoDB with the correct user ID, TMDB ID, media type, and score. _For any_ ranking submission with a score outside 1-10, the submission SHALL be rejected with a validation error.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 9.3**

### Property 10: Ranking Update Idempotence

_For any_ user and media item, setting a ranking multiple times with the same score SHALL result in exactly one ranking record with that score.

**Validates: Requirements 4.1, 4.2**

### Property 11: List Operations Correctness

_For any_ list created by a user:

- The list SHALL default to private visibility
- Adding an item SHALL be idempotent (adding twice results in one entry)
- Removing an item SHALL remove only that item
- Reordering SHALL persist the exact order specified
- Deleting SHALL remove the list document entirely

**Validates: Requirements 5.1, 5.2, 5.3, 5.5, 5.6**

### Property 12: List Visibility Access Control

_For any_ list, if visibility is private, only the owner SHALL be able to view it. If visibility is public, any user SHALL be able to view it via the shareable link.

**Validates: Requirements 5.4, 5.7**

### Property 13: Watchlist Operations Correctness

_For any_ watchlist operation:

- Adding an item SHALL be idempotent
- Removing an item SHALL remove only that item
- Items SHALL be ordered by addedAt descending (newest first)

**Validates: Requirements 6.1, 6.2, 6.4**

### Property 14: Default Watchlist Creation

_For any_ newly created user account, a watchlist document SHALL be created in MongoDB associated with that user.

**Validates: Requirements 6.5**

### Property 15: Recommendation Exclusion

_For any_ set of recommendations returned to a user, the set SHALL NOT contain any Media_Item that the user has already ranked, AND the set SHALL NOT contain any Media_Item in the user's watchlist.

**Validates: Requirements 7.3, 7.4**

### Property 16: User Statistics Accuracy

_For any_ user profile:

- Total rankings count SHALL equal the actual count of ranking documents for that user
- Average ranking SHALL equal the arithmetic mean of all ranking scores
- Favorite genres SHALL be derived from items ranked 7 or higher

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 17: TMDB Response Transformation

_For any_ TMDB API response, the transformation to internal format SHALL preserve all required fields (tmdbId, title, overview, posterPath, releaseDate, genres) without data loss or corruption.

**Validates: Requirements 9.1**

### Property 18: Image URL Construction

_For any_ poster_path from TMDB, the constructed image URL SHALL follow the format `https://image.tmdb.org/t/p/{size}{poster_path}` where size is a valid TMDB image size.

**Validates: Requirements 9.4**

### Property 19: Protected Operation Authorization

_For any_ GraphQL operation marked as protected, requests without a valid JWT in the Authorization header SHALL return an authentication error.

**Validates: Requirements 10.4**

## Error Handling

### Authentication Errors

| Error Condition | HTTP Status | Error Code | User Message |
| --- | --- | --- | --- |
| Invalid credentials | 401 | `INVALID_CREDENTIALS` | "Invalid email or password" |
| Expired session | 401 | `SESSION_EXPIRED` | "Your session has expired. Please sign in again." |
| Invalid JWT | 401 | `INVALID_TOKEN` | "Authentication required" |
| Missing auth header | 401 | `UNAUTHORIZED` | "Authentication required" |
| Email already exists | 400 | `EMAIL_EXISTS` | "An account with this email already exists" |
| Invalid email format | 400 | `INVALID_EMAIL` | "Please enter a valid email address" |
| Weak password | 400 | `WEAK_PASSWORD` | "Password must be at least 8 characters" |

### Validation Errors

| Error Condition | HTTP Status | Error Code | User Message |
| --- | --- | --- | --- |
| Ranking out of range | 400 | `INVALID_RANKING` | "Ranking must be between 1 and 10" |
| Empty list name | 400 | `INVALID_LIST_NAME` | "List name is required" |
| List not found | 404 | `LIST_NOT_FOUND` | "List not found" |
| Media not found | 404 | `MEDIA_NOT_FOUND` | "Movie or TV show not found" |
| Access denied to list | 403 | `ACCESS_DENIED` | "You don't have access to this list" |

### External Service Errors

| Error Condition | HTTP Status | Error Code | User Message |
| --- | --- | --- | --- |
| TMDB unavailable | 503 | `TMDB_UNAVAILABLE` | "Unable to fetch movie data. Please try again later." |
| TMDB rate limited | 429 | `RATE_LIMITED` | "Too many requests. Please wait a moment." |
| MongoDB connection failed | 503 | `DATABASE_ERROR` | "Service temporarily unavailable" |

### Error Response Format

```typescript
interface GraphQLError {
  message: string;
  extensions: {
    code: string;
    userMessage: string;
    field?: string; // For validation errors
  };
}
```

## Testing Strategy

### Testing Approach

This project uses a dual testing approach:

- **Unit tests**: Verify specific examples, edge cases, and error conditions
- **Property-based tests**: Verify universal properties across many generated inputs

Both are complementary—unit tests catch concrete bugs while property tests verify general correctness.

### Testing Framework

- **Unit Testing**: Vitest (fast, TypeScript-native)
- **Property-Based Testing**: fast-check (JavaScript/TypeScript PBT library)
- **API Testing**: Supertest for HTTP endpoint testing
- **Mocking**: Vitest mocks for external dependencies (TMDB API)

### Property-Based Test Configuration

Each property test MUST:

- Run minimum 100 iterations
- Be tagged with the property number and requirements reference
- Use fast-check's `fc.assert` with `fc.property`

Example annotation format:

```typescript
/**
 * Feature: reelrank-app, Property 9: Ranking Validation and Storage
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4
 */
```

### Test Organization

```
packages/api/src/
├── services/
│   ├── auth.service.ts
│   ├── auth.service.test.ts        # Unit tests
│   ├── auth.service.property.test.ts  # Property tests
│   ├── ranking.service.ts
│   ├── ranking.service.test.ts
│   ├── ranking.service.property.test.ts
│   └── ...
├── resolvers/
│   ├── auth.resolver.test.ts
│   ├── ranking.resolver.test.ts
│   └── ...
└── middleware/
    ├── auth.middleware.test.ts
    └── auth.middleware.property.test.ts

packages/web/src/
├── lib/
│   ├── auth.ts
│   ├── auth.test.ts
│   └── ...
└── components/
    ├── MediaCard.tsx
    ├── MediaCard.test.tsx
    └── ...
```

### Key Test Scenarios

#### Authentication Tests

- Valid registration creates user and session
- Duplicate email registration fails
- Valid login returns session
- Invalid password returns generic error
- JWT validation accepts valid tokens
- JWT validation rejects expired/invalid tokens

#### Ranking Tests (Property-Based)

- Any score 1-10 is accepted and stored correctly
- Any score outside 1-10 is rejected
- Updating a ranking replaces the previous value
- Removing a ranking deletes the record

#### List Tests (Property-Based)

- New lists default to private
- Adding items is idempotent
- Removing items only affects that item
- Reordering persists exact order
- Private lists are not accessible to other users
- Public lists are accessible to all users

#### Recommendation Tests (Property-Based)

- Results never include already-ranked items
- Results never include watchlisted items

#### TMDB Integration Tests

- Response transformation preserves required fields
- Image URLs are correctly constructed
- Error handling for unavailable API

### Test Data Generators (fast-check)

```typescript
// Email generator
const emailArb = fc.emailAddress();

// Password generator (valid passwords)
const validPasswordArb = fc.string({ minLength: 8, maxLength: 100 });

// Ranking score generators
const validScoreArb = fc.integer({ min: 1, max: 10 });
const invalidScoreArb = fc.oneof(
  fc.integer({ max: 0 }),
  fc.integer({ min: 11 }),
);

// TMDB ID generator
const tmdbIdArb = fc.integer({ min: 1, max: 999999 });

// Media type generator
const mediaTypeArb = fc.constantFrom("movie", "tv");

// List name generator
const listNameArb = fc.string({ minLength: 1, maxLength: 100 });
```
