/**
 * Profile departure confirmation.
 *
 * @module-tag profile
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import useProfileDraftStore from "~/stores/profile/draft.js";

import ProfileUnsavedDialog from "~/components/profile/ProfileUnsavedDialog.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});
describe("ProfileUnsavedDialog", () => {
  it.each([
    true,
    false,
  ])("resolves departure with %s and closes the question", async (accepted) => {
    const store = useProfileDraftStore();
    const owner = store.claim();
    store.update(owner, true, false);
    const pending = store.confirmDiscard();
    const wrapper = await mountSuspended(ProfileUnsavedDialog, {
      attachTo: document.body,
    });
    expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();
    wrapper
      .getComponent(UiConfirmDialog)
      .vm.$emit(accepted ? "confirm" : "cancel");
    await expect(pending).resolves.toBe(accepted);
    expect(store.isConfirmationOpen).toBe(false);
  });
});
