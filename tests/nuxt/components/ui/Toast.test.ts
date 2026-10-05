import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiToast from "~/components/ui/Toast/UiToast.vue";

describe("UiToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders its content and type-specific semantics", async () => {
    const wrapper = await mountSuspended(UiToast, {
      props: {
        description: "Could not save",
        duration: 5000,
        title: "Error",
        type: "error",
      },
    });

    expect(wrapper.get(".ui_toast").attributes("role")).toBe("alert");
    expect(wrapper.get(".title").text()).toBe("Error");
    expect(wrapper.get(".description").text()).toBe("Could not save");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("error");
  });

  it("uses polite status semantics and hides an empty title", async () => {
    const wrapper = await mountSuspended(UiToast, {
      props: {
        description: "Saved",
        duration: 5000,
        title: null,
        type: "success",
      },
    });

    expect(wrapper.get(".ui_toast").attributes("role")).toBe("status");
    expect(wrapper.find(".title").exists()).toBe(false);
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("check_circle");
  });

  it("closes from the toast surface", async () => {
    const wrapper = await mountSuspended(UiToast, {
      props: {
        description: "Information",
        duration: 5000,
        title: null,
        type: "info",
      },
    });

    await wrapper.get(".ui_toast").trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("emits one close event from its close button", async () => {
    const wrapper = await mountSuspended(UiToast, {
      props: {
        description: "Warning",
        duration: 5000,
        title: null,
        type: "warning",
      },
    });

    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("automatically closes after its duration", async () => {
    const wrapper = await mountSuspended(UiToast, {
      props: {
        description: "Information",
        duration: 1000,
        title: null,
        type: "info",
      },
    });

    await vi.advanceTimersByTimeAsync(1000);
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("pauses auto-dismiss while hovered", async () => {
    const wrapper = await mountSuspended(UiToast, {
      props: {
        description: "Information",
        duration: 1000,
        title: null,
        type: "info",
      },
    });

    await vi.advanceTimersByTimeAsync(400);
    await wrapper.get(".ui_toast").trigger("mouseenter");
    await vi.advanceTimersByTimeAsync(1000);
    expect(wrapper.emitted("close")).toBeUndefined();

    await wrapper.get(".ui_toast").trigger("mouseleave");
    await vi.advanceTimersByTimeAsync(600);
    expect(wrapper.emitted("close")).toHaveLength(1);
  });
});
