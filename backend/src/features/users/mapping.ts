import type { WithId } from "mongodb";
import type { UserDocument } from "../../types/documents.js";

// Converts a MongoDB user document into basic user identity data
export function toUserIdentity(user: WithId<UserDocument>) {
  return {
    id: user._id.toString(),
    username: user.displayUsername ?? user.username,
  };
}

// Returns user identity data along with profile and cover images
export function toUser(user: WithId<UserDocument>) {
  return {
    ...toUserIdentity(user),
    profileImage: user.profileImage ?? null,
    coverImage: user.coverImage ?? null,
  };
}
