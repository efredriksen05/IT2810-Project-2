import { GraphQLError } from "graphql";

// Validates the format and size of a profile or cover image
export function validateProfileImage(image: unknown) {
  // Allows null to remove an existing image
  if (image === null) return;

  if (typeof image !== "string") {
    throw new GraphQLError("Invalid image format");
  }

  // Rejects images that exceed the maximum allowed size
  if (Buffer.byteLength(image, "utf8") > 7_000_000) {
    throw new GraphQLError("Image is too large");
  }

  // Accepts only base64-encoded JPEG, PNG and WebP images
  if (
    !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image)
  ) {
    throw new GraphQLError("Invalid image format");
  }
}
