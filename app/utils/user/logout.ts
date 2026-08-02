import { useUserSession } from "#imports";

/**
 * Logout function, that clears user session and all other data
 */
export default async function logout() {
  const { clear: clearUserSession } = useUserSession();

  await clearUserSession();

  // clear other state
}
