export const typeDefs = `#graphql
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

  type ArtworkPage {
    artworks: [Artwork!]!
    totalCount: Int!
  }

  type ArtworkFilterOption {
    value: String!
    count: Int!
  }

  type ArtworkFilterOptions {
    artists: [ArtworkFilterOption!]!
    countries: [ArtworkFilterOption!]!
    cultures: [ArtworkFilterOption!]!
    origins: [ArtworkFilterOption!]!
    artPeriods: [ArtworkFilterOption!]!
    periods: [ArtworkFilterOption!]!
    yearBounds: ArtworkYearBounds
  }

  type User {
    id: ID!
    username: String!
    profileImage: String
    coverImage: String
  }

  type AuthPayload {
    user: User!
    token: String!
  }

  type Gallery {
    id: ID!
    userId: ID!
    title: String!
    artworkIds: [Int!]!
  }

  type GalleryPage {
    id: ID!
    title: String!
    artworks: [Artwork!]!
    totalCount: Int!
  }

  enum ArtworkSort {
    TITLE_ASC
    TITLE_DESC
    ARTIST_ASC
    ARTIST_DESC
    YEAR_ASC
    YEAR_DESC
  }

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
    artworkYearBounds: ArtworkYearBounds
    artwork(id: Int!): Artwork
    hello: String!
    me: User!

    artworks(
      limit: Int!
      offset: Int!
      search: String
      artist: String
      artists: [String!]
      country: String
      countries: [String!]
      culture: String
      cultures: [String!]
      origins: [String!]
      artPeriod: String
      artPeriods: [String!]
      sort: ArtworkSort
      period: ArtworkPeriod
      dateFrom: Int
      dateTo: Int
    ): ArtworkPage!

    artists(
      limit: Int!
      offset: Int!
      search: String
    ): [String!]!

    countries: [String!]!
    cultures: [String!]!
    artPeriods: [String!]!

    artworkFilterOptions(
      search: String
      artistSearch: String
      artists: [String!]
      countries: [String!]
      cultures: [String!]
      origins: [String!]
      artPeriods: [String!]
      period: ArtworkPeriod
      dateFrom: Int
      dateTo: Int
    ): ArtworkFilterOptions!

    myGalleries: [Gallery!]!
    
    gallery(
      id: ID!
      limit: Int!
      offset: Int!
    ): GalleryPage
  }

  type Mutation {
    register(username: String!, password: String!): User!
    login(username: String!, password: String!): AuthPayload!
    deleteAccount: Boolean!
    createGallery(title: String!): Gallery!
    addArtworkToGallery(galleryId: ID!, artworkId: Int!): Gallery!
    removeArtworkFromGallery(galleryId: ID!, artworkId: Int!): Gallery!
    renameGallery(galleryId: ID!, title: String!): Gallery!
    deleteGallery(galleryId: ID!): ID!
    updateProfileImage(image: String): User!
    updateCoverImage(image: String): User!
  }
`;
