# Requirements Document

## Introduction

ReelRank is a web application for movie and TV show enthusiasts to discover, track, rank, and organize their viewing experiences. Users can create custom lists, maintain watchlists, rate content on a 1-10 scale, and receive personalized recommendations based on their viewing history and preferences. The application integrates with The Movie Database (TMDB) API for comprehensive catalog data and uses MongoDB for persistent storage.

## Glossary

- **User**: A registered person who interacts with the ReelRank application
- **Media_Item**: A movie or TV show entity with associated metadata, referenced by TMDB ID
- **List**: A user-created collection of Media_Items with a custom name, description, and visibility setting
- **Watchlist**: A special system List containing Media_Items the User intends to watch
- **Ranking**: A numerical score (1-10) assigned by a User to a Media_Item
- **Recommendation_Engine**: The component that suggests Media_Items based on User preferences and history
- **TMDB_API**: The Movie Database external API providing catalog data
- **GraphQL_API**: The backend service handling data operations via GraphQL (Fastify + Mercurius on AWS Lambda)
- **Netlify_Proxy**: Serverless functions that proxy frontend requests to the GraphQL backend, handling cookie-to-JWT translation
- **Catalog**: The complete collection of available movies and TV shows from TMDB
- **Session_Cookie**: HTTP-only cookie used for frontend authentication
- **JWT**: JSON Web Token used for GraphQL API authentication

## Requirements

### Requirement 1: User Authentication

**User Story:** As a visitor, I want to create an account and sign in, so that I can save my lists, rankings, and preferences.

#### Acceptance Criteria

1. WHEN a visitor submits valid email and password registration details THEN THE Authentication_System SHALL create a new User account in MongoDB and set an HTTP-only session cookie
2. WHEN a visitor registers with Google OAuth THEN THE Authentication_System SHALL create or link a User account and set an HTTP-only session cookie
3. WHEN a User submits valid email and password credentials THEN THE Authentication_System SHALL authenticate the User and set an HTTP-only session cookie
4. WHEN a User authenticates via Google OAuth THEN THE Authentication_System SHALL validate the OAuth token and set an HTTP-only session cookie
5. WHEN the Netlify_Proxy receives a request with a valid session cookie THEN IT SHALL translate the session to a JWT and pass it in the Authorization Bearer header to the GraphQL_API
6. WHEN the GraphQL_API receives a request THEN IT SHALL validate the JWT from the Authorization header
7. WHEN a User requests to sign out THEN THE Authentication_System SHALL clear the session cookie
8. IF invalid credentials are submitted THEN THE Authentication_System SHALL return an appropriate error message without revealing which field was incorrect
9. WHEN a session expires THEN THE Authentication_System SHALL require re-authentication

### Requirement 2: Media Catalog Search and Discovery

**User Story:** As a user, I want to search and filter movies and TV shows, so that I can discover content to watch.

#### Acceptance Criteria

1. WHEN a User enters a search query THEN THE Catalog_Service SHALL return matching Media_Items from TMDB_API ranked by relevance
2. WHEN a User applies genre filters THEN THE Catalog_Service SHALL return only Media_Items matching the selected genres
3. WHEN a User applies a release year range filter THEN THE Catalog_Service SHALL return only Media_Items released within that range
4. WHEN a User filters by director THEN THE Catalog_Service SHALL return only Media_Items directed by the specified person
5. WHEN a User filters by media type THEN THE Catalog_Service SHALL return only movies or only TV shows as specified
6. WHEN multiple filters are applied THEN THE Catalog_Service SHALL return Media_Items matching all filter criteria (AND logic)
7. WHEN search results exceed page size THEN THE Catalog_Service SHALL support pagination of results

### Requirement 3: Media Item Details

**User Story:** As a user, I want to view detailed information about a movie or TV show, so that I can decide if I want to watch it.

#### Acceptance Criteria

1. WHEN a User selects a Media_Item THEN THE System SHALL fetch and display title, overview, release date, genres, runtime, and poster image from TMDB_API
2. WHEN viewing a TV show THEN THE System SHALL additionally display number of seasons and episodes
3. WHEN viewing a Media_Item THEN THE System SHALL display cast and crew information
4. WHEN viewing a Media_Item THEN THE System SHALL display the User's ranking if one exists in MongoDB
5. WHEN viewing a Media_Item THEN THE System SHALL indicate if the item is in the User's Watchlist

### Requirement 4: User Rankings

**User Story:** As a user, I want to rank movies and TV shows on a 1-10 scale, so that I can track my opinions and get better recommendations.

#### Acceptance Criteria

1. WHEN a User submits a ranking for a Media_Item THEN THE Ranking_Service SHALL store the ranking in MongoDB with a value between 1 and 10 inclusive
2. WHEN a User updates an existing ranking THEN THE Ranking_Service SHALL replace the previous value
3. WHEN a User removes a ranking THEN THE Ranking_Service SHALL delete the ranking record from MongoDB
4. IF a User submits a ranking outside the 1-10 range THEN THE Ranking_Service SHALL reject the submission with a validation error
5. WHEN a ranking is submitted THEN THE System SHALL store the TMDB ID reference in the User's catalog

### Requirement 5: Custom Lists

**User Story:** As a user, I want to create and manage custom lists of movies and TV shows, so that I can organize content by themes or categories.

#### Acceptance Criteria

1. WHEN a User creates a list with a name THEN THE List_Service SHALL create a new empty List in MongoDB with visibility defaulting to private
2. WHEN a User adds a Media_Item to a List THEN THE List_Service SHALL add the TMDB ID reference if not already present
3. WHEN a User removes a Media_Item from a List THEN THE List_Service SHALL remove only that item from the List
4. WHEN a User updates list details THEN THE List_Service SHALL update the name, description, and visibility setting
5. WHEN a User deletes a List THEN THE List_Service SHALL remove the List document from MongoDB
6. WHEN a User reorders items in a List THEN THE List_Service SHALL persist the new ordering
7. WHEN a User sets a List to public THEN THE List SHALL be viewable by other users via a shareable link
8. THE System SHALL allow a User to have multiple Lists

### Requirement 6: Watchlist Management

**User Story:** As a user, I want to maintain a watchlist, so that I can track movies and TV shows I plan to watch.

#### Acceptance Criteria

1. WHEN a User adds a Media_Item to their Watchlist THEN THE Watchlist_Service SHALL add the TMDB ID reference if not already present
2. WHEN a User removes a Media_Item from their Watchlist THEN THE Watchlist_Service SHALL remove only that item
3. WHEN a User ranks a Media_Item THEN THE System SHALL offer to remove it from the Watchlist
4. WHEN viewing the Watchlist THEN THE System SHALL display items in the order they were added (newest first)
5. WHEN a new User account is created THEN THE System SHALL create a default Watchlist document in MongoDB

### Requirement 7: Personalized Recommendations

**User Story:** As a user, I want to receive recommendations based on my rankings and viewing history, so that I can discover new content I might enjoy.

#### Acceptance Criteria

1. WHEN a User requests recommendations THEN THE Recommendation_Engine SHALL return Media_Items similar to highly-ranked items (7+) using TMDB recommendations API
2. WHEN generating recommendations THEN THE Recommendation_Engine SHALL consider genre preferences from User rankings
3. WHEN generating recommendations THEN THE Recommendation_Engine SHALL exclude Media_Items the User has already ranked
4. WHEN generating recommendations THEN THE Recommendation_Engine SHALL exclude Media_Items in the User's Watchlist
5. IF a User has insufficient ranking history THEN THE Recommendation_Engine SHALL return popular Media_Items from TMDB as fallback

### Requirement 8: User Profile and Statistics

**User Story:** As a user, I want to view my profile with statistics about my viewing habits, so that I can understand my preferences.

#### Acceptance Criteria

1. WHEN a User views their profile THEN THE System SHALL display total count of ranked Media_Items
2. WHEN a User views their profile THEN THE System SHALL display average ranking score
3. WHEN a User views their profile THEN THE System SHALL display favorite genres based on highly-ranked items
4. WHEN a User views their profile THEN THE System SHALL display all custom Lists with item counts
5. WHEN a User views their profile THEN THE System SHALL display recent ranking activity

### Requirement 9: TMDB Integration

**User Story:** As a system, I need to integrate with TMDB API, so that users have access to a comprehensive media catalog.

#### Acceptance Criteria

1. WHEN searching for Media_Items THEN THE TMDB_Integration SHALL query the TMDB API and transform responses to internal format
2. WHEN fetching Media_Item details THEN THE TMDB_Integration SHALL retrieve extended metadata from TMDB
3. WHEN a Media_Item is ranked or added to a list THEN THE System SHALL store the TMDB ID and media type reference in MongoDB
4. WHEN displaying Media_Item images THEN THE System SHALL construct image URLs using TMDB's image base URL and the poster_path from API responses
5. WHEN generating recommendations THEN THE System SHALL use stored TMDB IDs from user rankings to query TMDB's recommendations endpoints
6. IF TMDB_API is unavailable THEN THE System SHALL return an error indicating the service is temporarily unavailable
7. THE System SHALL implement response caching to reduce API calls and respect rate limits
8. THE System SHALL cache TMDB responses for no longer than the period allowed by TMDB terms of service
9. THE Frontend SHALL display TMDB attribution as required by their terms of use

### Requirement 10: GraphQL API

**User Story:** As a frontend application, I need a GraphQL API, so that I can efficiently query and mutate data.

#### Acceptance Criteria

1. THE GraphQL_API SHALL expose queries for User data, Lists, Rankings, and Media_Items
2. THE GraphQL_API SHALL expose mutations for authentication, List management, and Rankings
3. THE GraphQL_API SHALL validate JWT tokens from the Authorization Bearer header for protected operations
4. WHEN an unauthorized request is made to a protected operation THEN THE GraphQL_API SHALL return an authentication error
5. THE GraphQL_API SHALL be deployed as an AWS Lambda function using Fastify and Mercurius
6. THE GraphQL_API SHALL connect to MongoDB for data persistence

### Requirement 11: Frontend Application

**User Story:** As a user, I want a responsive web application, so that I can access ReelRank from any device.

#### Acceptance Criteria

1. THE Frontend SHALL be built with Next.js (latest version) and deployed to Netlify
2. THE Frontend SHALL proxy API requests through Netlify Functions which translate session cookies to JWT for the GraphQL backend
3. THE Frontend SHALL be responsive and functional on mobile, tablet, and desktop devices
4. THE Frontend SHALL provide visual feedback during loading states
5. THE Frontend SHALL handle and display errors gracefully
6. THE Frontend SHALL support email/password and Google OAuth authentication flows
