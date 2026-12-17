import { SPACE_TYPES_TUPLE } from "../shared/constants/spaces/types.js";

export default [
  {
    name: "admin",
    description:
      "User groups, administrative access policy, bootstrap and administration UI.",
  },
  {
    name: "profile",
    description:
      "Private user profile validation, persistence, editing and presentation.",
  },
  {
    name: "settings",
    description:
      "Application preferences and account settings, excluding space-type settings.",
  },
  {
    name: "auth",
    description:
      "Sign-in, registration, sign-out, credential verification and session lifecycle.",
  },
  {
    name: "spaces",
    description:
      "Common space contracts, lifecycle, navigation and type dispatch.",
  },
  {
    name: "files",
    description:
      "File validation, transfer, storage, recovery, previews, original access and cleanup.",
  },
  {
    name: "error-reports",
    description:
      "Error report forms, drafts, diagnostic capture, submission and report/attachment lifecycle.",
  },
  ...SPACE_TYPES_TUPLE.map((type) => ({
    name: `space/${type}`,
    description: `Behavior owned by the ${type} space type, including its settings and child entities.`,
  })),
];
