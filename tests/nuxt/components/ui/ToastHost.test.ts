import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import useToastsStore from "~/stores/toasts/index.ts";

import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";

afterEach(() => {
  useToastsStore().reset();
  document.body.innerHTML = "";
});

describe("UiToastHost", () => {
  it("renders queued toasts in a teleported list", async () => {
    const wrapper = await mountSuspended(UiToastHost);
    useToastsStore().show({
      description: "Saved successfully",
      title: "Saved",
      type: "success",
    });
    await nextTick();

    const host = document.body.querySelector(".ui_toast_host");
    expect(host?.getAttribute("tag")).toBe("ul");
    expect(host?.querySelectorAll(":scope > li")).toHaveLength(1);
    expect(host?.textContent).toContain("Saved");
    expect(host?.textContent).toContain("Saved successfully");
    wrapper.unmount();
  });

  it("shows at most three queued toasts", async () => {
    const wrapper = await mountSuspended(UiToastHost);
    const store = useToastsStore();

    for (let index = 1; index <= 4; index += 1) {
      store.show({
        description: `Toast ${index}`,
        title: `Title ${index}`,
        type: "info",
      });
    }
    await nextTick();

    expect(document.body.querySelectorAll(".ui_toast_host > li")).toHaveLength(
      3,
    );
    expect(document.body.textContent).not.toContain("Toast 4");
    wrapper.unmount();
  });

  it("dismisses a toast and advances the queue", async () => {
    const wrapper = await mountSuspended(UiToastHost);
    const store = useToastsStore();

    for (let index = 1; index <= 4; index += 1) {
      store.show({
        description: `Toast ${index}`,
        title: null,
        type: "warning",
      });
    }
    await nextTick();

    document.body.querySelector<HTMLElement>(".ui_toast")?.dispatchEvent(
      new MouseEvent("click", {
        bubbles: true,
      }),
    );
    await nextTick();

    expect(store.toasts).toHaveLength(3);
    expect(document.body.textContent).toContain("Toast 4");
    wrapper.unmount();
  });

  it("uses a localized type title when no title is provided", async () => {
    const wrapper = await mountSuspended(UiToastHost);
    useToastsStore().show({
      description: "Background task completed",
      type: "success",
    });
    await nextTick();

    expect(document.body.querySelector(".title")?.textContent).not.toBe("");
    wrapper.unmount();
  });
});
