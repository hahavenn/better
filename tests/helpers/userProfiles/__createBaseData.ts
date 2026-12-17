import type { UserProfile } from "~~/shared/types/profile.js";

/**
 * Build a complete independent profile fixture.
 *
 * @param overrides - Valid fields to replace in the fixture
 * @return Complete profile update
 */
export default function (overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    avatar: null,
    about: "First line\nSecond line",
    birthDate: "2000-02-29",
    emails: [
      {
        label: "Personal",
        value: "person@example.test",
      },
    ],
    fullname: "Alex Example",
    gender: "female",
    links: [
      {
        label: "Website",
        value: "https://example.test/profile",
      },
    ],
    phones: [
      {
        label: "Work",
        value: "+1 555 0100",
      },
    ],
    ...overrides,
  };
}
