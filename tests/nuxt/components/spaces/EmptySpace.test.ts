/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import EmptyStateAction from "~/components/shared/EmptyStateAction/EmptyStateAction.vue";
import EmptySpace from "~/components/spaces/EmptySpace.vue";

describe("EmptySpace", () => {
  it("returns guests to the creation dialog after sign-in", async () => {
    const wrapper = await mountSuspended(EmptySpace);
    const action = wrapper.getComponent(EmptyStateAction);

    expect(action.props()).toMatchObject({
      actionLabel: "Create your first space",
      title: "You currently have no active spaces",
      to: expect.objectContaining({
        query: expect.objectContaining({
          backUrl: expect.stringContaining("create=1"),
        }),
      }),
    });
    expect(wrapper.get("a").attributes("data-action-log")).toBe(
      "space.create.open",
    );
  });
});
