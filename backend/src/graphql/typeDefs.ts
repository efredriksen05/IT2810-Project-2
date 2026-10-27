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

  type Query {
    hello: String!
    artworks(limit: Int!, offset: Int!): ArtworkPage!
  }

  type Mutation {
    register(username: String!, password: String!): User!
    login(username: String!, password: String!): User!
  }
`;
