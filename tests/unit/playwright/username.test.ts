import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

import { MAX_USERNAME_LENGTH } from "~~/shared/constants/users.js";

import usernameFromTest from "~~/tests/playwright/helpers/username.js";

function testFile(path: string) {
  return fileURLToPath(
    new URL(`../../playwright/tests/${path}`, import.meta.url),
  );
}

describe("Playwright username", () => {
  test.each([
    [
      "dl",
      "pw_dl_auth_registrationAndLogou_35629e5a",
    ],
    [
      "dd",
      "pw_dd_auth_registrationAndLogou_35629e5a",
    ],
    [
      "tl",
      "pw_tl_auth_registrationAndLogou_35629e5a",
    ],
    [
      "td",
      "pw_td_auth_registrationAndLogou_35629e5a",
    ],
    [
      "ml",
      "pw_ml_auth_registrationAndLogou_35629e5a",
    ],
    [
      "md",
      "pw_md_auth_registrationAndLogou_35629e5a",
    ],
  ])("uses the %s project abbreviation", (project, expected) => {
    expect(
      usernameFromTest(testFile("auth/registrationAndLogout.test.ts"), project),
    ).toBe(expected);
  });

  test("uses the complete nested scenario path and stays stable", () => {
    const file = testFile("workspaces/notes/reorder.test.ts");
    expect(usernameFromTest(file, "dl")).toBe(
      "pw_dl_workspaces_notes_reorder_c2709300",
    );
    expect(usernameFromTest(file, "dl")).toBe(usernameFromTest(file, "dl"));
  });

  test("limits long usernames to the shared maximum", () => {
    const username = usernameFromTest(
      testFile(`${"nested/".repeat(10)}scenario.test.ts`),
      "dl",
    );
    expect(username).toHaveLength(MAX_USERNAME_LENGTH);
  });

  test("distinguishes paths with the same normalized readable portion", () => {
    const first = usernameFromTest(
      testFile("settings/same name.test.ts"),
      "dl",
    );
    const second = usernameFromTest(
      testFile("settings/same+name.test.ts"),
      "dl",
    );
    expect(first.slice(0, -8)).toBe(second.slice(0, -8));
    expect(first).not.toBe(second);
  });
});
