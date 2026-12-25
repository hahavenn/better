import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, expect, it } from "vitest";

import UiTag from "~/components/ui/Tag/UiTag.vue";

enableAutoUnmount(afterEach);
it("keeps the label accessible and only collapses it when an icon exists", async () => {
  const wrapper = await mountSuspended(UiTag, {
    props: {
      label: "Bug",
      iconOnly: true,
    },
  });
  expect(wrapper.text()).toBe("Bug");
  expect(wrapper.attributes("title")).toBeUndefined();
  await wrapper.setProps({
    icon: "bug_report",
  });
  expect(wrapper.text()).toContain("Bug");
  expect(wrapper.attributes("title")).toBe("Bug");
});
