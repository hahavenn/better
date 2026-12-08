import { expect, type Page } from "@playwright/test";

/**
 * Activate a secondary preview action through its responsive More menu.
 *
 * @param page - Page with an active media preview.
 * @param name - Accessible action name.
 */
export default async function (page: Page, name: string) {
  const dialog = page.getByRole("dialog");
  const action = dialog.getByRole("button", {
    name,
    exact: true,
  });
  const more = dialog.getByRole("button", {
    name: "More",
    exact: true,
  });
  await expect(action.or(more).first()).toBeVisible();
  if (!(await action.isVisible())) {
    await more.click();
  }
  await action.click();
}
