import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import EmptyStateAction from "~/components/shared/EmptyStateAction/EmptyStateAction.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";

describe("EmptyStateAction", () => {
  it("emits activation from a button and preserves feature attributes", async () => {
    const wrapper = await mountSuspended(EmptyStateAction, {
      attrs: {
        "data-action-log": "entity.create.open",
      },
      props: {
        actionLabel: "Create your first entity",
        title: "Nothing here yet",
      },
    });
    const button = wrapper.get("button");

    expect(button.text()).toContain("Nothing here yet");
    expect(button.text()).toContain("Create your first entity");
    expect(button.attributes("data-action-log")).toBe("entity.create.open");

    await button.trigger("click");

    expect(wrapper.emitted("activate")).toEqual([
      [],
    ]);
  });

  it("renders navigation as a link and preserves feature attributes", async () => {
    const wrapper = await mountSuspended(EmptyStateAction, {
      attrs: {
        "data-action-log": "entity.create.navigate",
      },
      props: {
        actionLabel: "Create your first entity",
        title: "Nothing here yet",
        to: "/en/create",
      },
    });
    const link = wrapper.getComponent(UiLinkButton);

    expect(link.props("to")).toBe("/en/create");
    expect(wrapper.get("a").attributes("data-action-log")).toBe(
      "entity.create.navigate",
    );
    expect(wrapper.text()).toContain("Nothing here yet");
    expect(wrapper.text()).toContain("Create your first entity");
    expect(wrapper.emitted("activate")).toBeUndefined();
  });
  it.each([
    false,
    true,
  ])(
    "forwards thematic defaults and opt-out for link mode %s",
    async (asLink) => {
      const wrapper = await mountSuspended(EmptyStateAction, {
        props: {
          title: "Empty",
          actionLabel: "Create",
          ...(asLink
            ? {
                to: "/en/create",
              }
            : {}),
        },
      });
      const button = asLink
        ? wrapper.getComponent(UiLinkButton)
        : wrapper.getComponent(UiButton);
      expect(button.props().useThematicPalette).toBe(true);
      await wrapper.setProps({
        useThematicPalette: false,
      });
      expect(button.props().useThematicPalette).toBe(false);
      expect(button.text()).toContain("Create");
      wrapper.unmount();
    },
  );
});
