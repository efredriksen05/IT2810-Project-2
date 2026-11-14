// Validates pagination parameters and allows custom error types
export function validatePagination(
  limit: number,
  offset: number,
  error: (message: string) => Error = (message) => new Error(message),
) {
  // Rejects invalid limits and negative offsets
  if (limit < 1 || limit > 100 || offset < 0) {
    throw error("Invalid pagination parameters");
  }
}
