import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import UiSelect from "~/components/ui/Select/UiSelect.vue";

const { useEventListenerMock } = vi.hoisted(() => ({
  useEventListenerMock: vi.fn(),
}));

mockNuxtImport("useEventListener", () => useEventListenerMock);

describe("UiSelect SSR", () => {
  it("uses the SSR-safe default window for the resize listener", async () => {
    const wrapper = await mountSuspended(UiSelect, {
      props: {
        modelValue: null,
        options: [],
      },
    });

    expect(useEventListenerMock).toHaveBeenCalledWith(
      "resize",
      expect.any(Function),
    );
    wrapper.unmount();
  });
});
