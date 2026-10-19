import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import PATHS from "~/constants/app/paths.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import WorkspacesActions from "~/components/workspaces/WorkspacesActions.vue";

describe("WorkspacesActions", () => {
  it("renders an accessible link to workspace creation", async () => {
    const wrapper = await mountSuspended(WorkspacesActions);
    const link = wrapper.getComponent(UiLinkButton);

    expect(link.props("icon")).toEqual({
      icon: "add",
    });
    expect(link.props("to")).toBe(`/en${PATHS.CREATE}`);
    expect(link.attributes("aria-label")).not.toBe("");
    expect(link.attributes("data-action-log")).toBe("workspace.create.open");
  });
});
