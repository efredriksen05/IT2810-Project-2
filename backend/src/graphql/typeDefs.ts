// The GraphQL schema. The descriptions in quotes are part of the schema, so
// they also show up in tools such as Apollo Sandbox.
export const typeDefs = `#graphql
  "An artwork from the Metropolitan Museum of Art's open collection"
  type Artwork {
    id: Int!
    title: String!
    artist_display: String
    date_display: String
    date_start: Int
    date_end: Int
    image_url: String
    medium: String
    dimensions: String
    country: String
    city: String
    culture: String
    period: String
  }

  "One page of artworks and the number of artworks matching the filters"
  type ArtworkPage {
    artworks: [Artwork!]!
    totalCount: Int!
  }

  "A value that can be chosen in a filter and how many artworks it would match"
  type ArtworkFilterOption {
    value: String!
    count: Int!
  }

  """
  The options for every filter. Each list is counted with all the other
  selected filters applied, but not its own, so more values can still be
  added to a filter that is already in use.
  """
  type ArtworkFilterOptions {
    artists: [ArtworkFilterOption!]!
    countries: [ArtworkFilterOption!]! @deprecated(reason: "Use origins")
    cultures: [ArtworkFilterOption!]! @deprecated(reason: "Use origins")
    "Countries, regions and cultures grouped by where the artworks come from"
    origins: [ArtworkFilterOption!]!
    artPeriods: [ArtworkFilterOption!]!
    "Time periods that have matching artworks"
    periods: [ArtworkFilterOption!]!
    "The earliest and latest year of the matching artworks, or null if none have a year"
    yearBounds: ArtworkYearBounds
  }

  "A user's public details"
  type User {
    id: ID!
    username: String!
    profileImage: String
    coverImage: String
  }

  "Returned on login. The token is sent as a Bearer token in the Authorization header."
  type AuthPayload {
    user: User!
    token: String!
  }

  "A user's gallery, with the IDs of the artworks saved in it"
  type Gallery {
    id: ID!
    userId: ID!
    title: String!
    artworkIds: [Int!]!
  }

  "A gallery with one page of its artworks"
  type GalleryPage {
    id: ID!
    title: String!
    artworks: [Artwork!]!
    totalCount: Int!
  }

  type GalleryPreview {
    id: ID!
    title: String!
    artworkCount: Int!
    coverImageUrls: [String!]!
  }

  type ProfileGalleriesPage {
    galleries: [GalleryPreview!]!
    totalCount: Int!
  }

  "Sort orders. When sorting by artist or year, artworks without one come last."
  enum ArtworkSort {
    TITLE_ASC
    TITLE_DESC
    ARTIST_ASC
    ARTIST_DESC
    YEAR_ASC
    YEAR_DESC
  }

  "Fixed time periods. An artwork matches if its dates overlap the period."
  enum ArtworkPeriod {
    BEFORE_1500
    YEARS_1500_1799
    YEARS_1800_1899
    YEARS_1900_PLUS
  }

  type ArtworkYearBounds {
    minYear: Int!
    maxYear: Int!
  }

  type Query {
    artwork(id: Int!): Artwork
    "The logged-in user"
    me: User!

    """
    Searches, filters, sorts and pages through the artworks. Filters are
    combined, so an artwork must match all of them. Without a sort order,
    exact title matches for the search come first.
    """
    artworks(
      "Between 1 and 100"
      limit: Int!
      offset: Int!
      "Every word must match the start of a word in the title or artist, ignoring case and accents"
      search: String
      artist: String @deprecated(reason: "Use artists")
      "Artworks by any of these artists"
      artists: [String!]
      country: String @deprecated(reason: "Use origins")
      countries: [String!] @deprecated(reason: "Use origins")
      culture: String @deprecated(reason: "Use origins")
      cultures: [String!] @deprecated(reason: "Use origins")
      "Artworks from any of these origins"
      origins: [String!]
      artPeriod: String @deprecated(reason: "Use artPeriods")
      "Artworks from any of these art periods, ignoring case"
      artPeriods: [String!]
      sort: ArtworkSort
      period: ArtworkPeriod
      "Artworks whose dates overlap the years from dateFrom to dateTo"
      dateFrom: Int
      dateTo: Int
    ): ArtworkPage!

    "Artist names in alphabetical order, optionally narrowed by a search"
    artists(
      limit: Int!
      offset: Int!
      search: String
    ): [String!]!

    "Every country in the collection"
    countries: [String!]!
    "Every culture in the collection"
    cultures: [String!]!
    "Every art period in the collection"
    artPeriods: [String!]!

    "The options for each filter, based on the filters that are already chosen"
    artworkFilterOptions(
      search: String
      "Narrows the artist options to names containing this text"
      artistSearch: String
      artists: [String!]
      countries: [String!] @deprecated(reason: "Use origins")
      cultures: [String!] @deprecated(reason: "Use origins")
      origins: [String!]
      artPeriods: [String!]
      period: ArtworkPeriod
      dateFrom: Int
      dateTo: Int
    ): ArtworkFilterOptions!

    "The logged-in user's galleries"
    myGalleries: [Gallery!]!

    "One page of gallery previews for the logged-in user's profile"
    profileGalleries(limit: Int!, offset: Int!): ProfileGalleriesPage!
    
    "One of the logged-in user's galleries, or null if they have no gallery with this ID"
    gallery(
      id: ID!
      limit: Int!
      offset: Int!
    ): GalleryPage
  }

  """
  Everything except register and login requires a logged-in user, and users
  can only change their own galleries.
  """
  type Mutation {
    register(username: String!, password: String!): User!
    login(username: String!, password: String!): AuthPayload!
    "Deletes the account and its galleries. The test account cannot be deleted."
    deleteAccount: Boolean!
    createGallery(title: String!): Gallery!
    "Adding an artwork that is already in the gallery has no effect"
    addArtworkToGallery(galleryId: ID!, artworkId: Int!): Gallery!
    removeArtworkFromGallery(galleryId: ID!, artworkId: Int!): Gallery!
    renameGallery(galleryId: ID!, title: String!): Gallery!
    "Returns the ID of the deleted gallery"
    deleteGallery(galleryId: ID!): ID!
    "Saves a JPEG, PNG or WebP image as a data URL, or removes it when image is null"
    updateProfileImage(image: String): User!
    "Same as updateProfileImage, for the cover image"
    updateCoverImage(image: String): User!
  }
`;
