import { GraphQLError } from "graphql";

// Rejects page sizes outside 1–100 and negative offsets. The error is marked as
// bad user input, so it is reported as a mistake in the request rather than as
// a server failure.
export function validatePagination(limit: number, offset: number) {
  if (limit < 1 || limit > 100 || offset < 0) {
    throw new GraphQLError("Invalid pagination parameters", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }
}
