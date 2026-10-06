import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";

const { useEventListenerMock } = vi.hoisted(() => ({
  useEventListenerMock: vi.fn(),
}));

mockNuxtImport("useEventListener", () => useEventListenerMock);

describe("UiDropdown SSR", () => {
  it("uses the SSR-safe default window for the resize listener", async () => {
    const wrapper = await mountSuspended(UiDropdown);

    expect(useEventListenerMock).toHaveBeenCalledWith(
      "resize",
      expect.any(Function),
    );
    wrapper.unmount();
  });
});
