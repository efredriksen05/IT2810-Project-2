import { GraphQLError } from "graphql";

// Checks the length of a new username and password before an account is made
export function validateCredentials(username: string, password: string) {
  if (username.length < 3 || username.length > 20) {
    throw new GraphQLError("Username must be between 3 and 20 characters");
  }

  if (password.length < 8 || password.length > 100) {
    throw new GraphQLError("Password must be between 8 and 100 characters");
  }
}
