import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import PATHS from "~/constants/app/paths.js";

import EmptySpace from "~/components/spaces/EmptySpace.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";

describe("EmptySpace", () => {
  it("links the empty state to space creation", async () => {
    const wrapper = await mountSuspended(EmptySpace);
    const link = wrapper.getComponent(UiLinkButton);

    expect(link.props("to")).toBe(`/en${PATHS.CREATE}`);
    expect(link.attributes("data-action-log")).toBe("space.create.open");
  });
});
