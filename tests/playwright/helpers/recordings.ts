import type { Page } from "@playwright/test";

/**
 * Choose capture from an existing note without replacing its text form.
 *
 * @param page - Authenticated Notes page.
 * @param name - Stable fixture note name.
 * @param action - Visible attachment action.
 * @return Note locator for controls and result assertions.
 */
export default async function (page: Page, name: string, action: string) {
  const note = page
    .getByRole("heading", {
      name,
      exact: true,
    })
    .locator("xpath=ancestor::li[1]");
  const attachment = note.getByRole("button", {
    name: "Add attachment",
    exact: true,
  });
  if (!(await attachment.isVisible())) {
    await note
      .getByRole("button", {
        name: "Add note item",
        exact: true,
      })
      .click();
  }
  await attachment.click();
  await page
    .getByRole("button", {
      name: action,
      exact: true,
    })
    .click();
  return note;
}
