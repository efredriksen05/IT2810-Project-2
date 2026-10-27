export const typeDefs = `#graphql
  type Artwork {
    id: Int!
    title: String!
    artist_display: String
    date_display: String
    image_url: String
  }

  type ArtworkPage {
    artworks: [Artwork!]!
    totalCount: Int!
  }

  type User {
    id: ID!
    username: String!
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

  type Query {
    hello: String!
    artworks(limit: Int!, offset: Int!): ArtworkPage!
    myGalleries: [Gallery!]!
  }

  type Mutation {
    register(username: String!, password: String!): User!
    login(username: String!, password: String!): AuthPayload!
    createGallery(title: String!): Gallery!
  }
`;
