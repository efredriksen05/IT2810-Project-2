// Public on purpose: the backend creates this account and the README documents it.
export const TEST_USER = {
  username: "VanGoggi",
  password: "Artex2026",
} as const;

export function isTestUser(username: string | undefined) {
  return username?.trim().toLowerCase() === TEST_USER.username.toLowerCase();
}
