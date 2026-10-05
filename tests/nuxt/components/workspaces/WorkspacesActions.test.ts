import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import UiButton from "~/components/ui/Button/UiButton.vue";
import WorkspacesActions from "~/components/workspaces/WorkspacesActions.vue";

describe("WorkspacesActions", () => {
  it("renders an accessible create action and emits create", async () => {
    const wrapper = await mountSuspended(WorkspacesActions);
    const button = wrapper.getComponent(UiButton);

    expect(button.props("icon")).toEqual({
      icon: "add",
    });
    expect(button.attributes("aria-label")).not.toBe("");

    await button.trigger("click");
    expect(wrapper.emitted("create")).toHaveLength(1);
  });
});
