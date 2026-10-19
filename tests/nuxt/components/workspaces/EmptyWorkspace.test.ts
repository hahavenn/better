import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import PATHS from "~/constants/app/paths.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import EmptyWorkspace from "~/components/workspaces/EmptyWorkspace.vue";

describe("EmptyWorkspace", () => {
  it("links the empty state to workspace creation", async () => {
    const wrapper = await mountSuspended(EmptyWorkspace);
    const link = wrapper.getComponent(UiLinkButton);

    expect(link.props("to")).toBe(`/en${PATHS.CREATE}`);
    expect(link.attributes("data-action-log")).toBe("workspace.create.open");
  });
});
