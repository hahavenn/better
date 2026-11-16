/**
 * Tests for files.
 *
 * @module-tag files
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiMediaPreview from "~/components/ui/MediaPreview/UiMediaPreview.vue";

const mocks = vi.hoisted(() => ({
  observers: [] as ((
    entries: {
      isIntersecting: boolean;
    }[],
  ) => void)[],
}));
mockNuxtImport(
  "useIntersectionObserver",
  () => (_target: unknown, callback: (typeof mocks.observers)[number]) => {
    mocks.observers.push(callback);
    return {
      stop: vi.fn(),
    };
  },
);

beforeEach(() => {
  mocks.observers.length = 0;
});

describe("UiMediaPreview", () => {
  it("renders an accessible button, photo fallback and consumer caption", async () => {
    const wrapper = await mountSuspended(UiMediaPreview, {
      props: {
        label: "Open landscape",
        src: null,
      },
      attrs: {
        "data-action-log": "example.media.open",
        "aria-busy": "true",
      },
      slots: {
        default: '<span title="landscape.png">landscape.png (1.5 kB)</span>',
      },
    });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("aria-label")).toBe("Open landscape");
    expect(button.attributes("aria-busy")).toBe("true");
    expect(button.attributes("data-action-log")).toBe("example.media.open");
    expect(button.element.disabled).toBe(false);
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("photo");
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.get('[title="landscape.png"]').text()).toBe(
      "landscape.png (1.5 kB)",
    );
    expect(wrapper.text()).not.toContain("Preparing preview");
    wrapper.unmount();
  });

  it("shows preparation without preventing deliberate opening", async () => {
    const wrapper = await mountSuspended(UiMediaPreview, {
      props: {
        label: "Open video",
        src: null,
        isLoading: true,
      },
    });
    expect(wrapper.text()).toContain("Preparing preview");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("photo");
    wrapper.get("button").element.click();
    expect(wrapper.emitted("click")).toHaveLength(1);
    await wrapper.setProps({
      isLoading: false,
    });
    expect(wrapper.text()).not.toContain("Preparing preview");
    wrapper.unmount();
  });

  it("updates thumbnail sources and reports image loads until unmount", async () => {
    const resize = vi.fn();
    const wrapper = await mountSuspended(UiMediaPreview, {
      props: {
        label: "Open image",
        src: null,
      },
      attrs: {
        onResize: resize,
      },
    });
    await wrapper.setProps({
      src: "blob:first",
    });
    expect(wrapper.findComponent(UiIcon).exists()).toBe(false);
    expect(wrapper.get("img").attributes("alt")).toBe("");
    expect(wrapper.get("img").attributes("src")).toBe("blob:first");
    await wrapper.get("img").trigger("load");
    expect(wrapper.emitted("resize")).toEqual([
      [],
    ]);
    await wrapper.setProps({
      src: "blob:second",
    });
    expect(wrapper.get("img").attributes("src")).toBe("blob:second");
    await wrapper.get("img").trigger("load");
    expect(wrapper.emitted("resize")).toHaveLength(2);
    const removedImage = wrapper.get("img").element;
    await wrapper.setProps({
      src: null,
    });
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("photo");
    removedImage.dispatchEvent(new Event("load"));
    expect(wrapper.emitted("resize")).toHaveLength(2);
    await wrapper.setProps({
      src: "blob:third",
    });
    const image = wrapper.get("img").element;
    wrapper.unmount();
    image.dispatchEvent(new Event("load"));
    expect(resize).toHaveBeenCalledTimes(2);
  });

  it("blocks native activation while disabled and forwards the accepted click", async () => {
    const wrapper = await mountSuspended(UiMediaPreview, {
      props: {
        label: "Open image",
        src: null,
        disabled: true,
      },
    });
    const button = wrapper.get("button");
    expect(button.element.disabled).toBe(true);
    button.element.click();
    expect(wrapper.emitted("click")).toBeUndefined();
    await wrapper.setProps({
      disabled: false,
      label: "Open replacement",
    });
    expect(button.attributes("aria-label")).toBe("Open replacement");
    const click = new MouseEvent("click", {
      bubbles: true,
    });
    button.element.dispatchEvent(click);
    expect(wrapper.emitted("click")).toEqual([
      [
        click,
      ],
    ]);
    wrapper.unmount();
  });

  it("reports visibility for lazy preparation without requesting media itself", async () => {
    const wrapper = await mountSuspended(UiMediaPreview, {
      props: {
        label: "Open image",
        src: null,
      },
    });
    const notify = mocks.observers[0];
    expect(notify).toBeDefined();
    notify?.([
      {
        isIntersecting: false,
      },
    ]);
    notify?.([
      {
        isIntersecting: true,
      },
    ]);
    notify?.([
      {
        isIntersecting: false,
      },
    ]);
    expect(wrapper.emitted("visibilityChange")).toEqual([
      [
        false,
      ],
      [
        true,
      ],
      [
        false,
      ],
    ]);
    expect(wrapper.emitted("click")).toBeUndefined();
    expect(wrapper.find("img").exists()).toBe(false);
    wrapper.unmount();
  });

  it("keeps separate instances' rendering and events independent", async () => {
    const first = await mountSuspended(UiMediaPreview, {
      props: {
        label: "First",
        src: "blob:first",
      },
    });
    const second = await mountSuspended(UiMediaPreview, {
      props: {
        label: "Second",
        src: null,
        isLoading: true,
      },
    });
    mocks.observers[0]?.([
      {
        isIntersecting: true,
      },
    ]);
    first.get("button").element.click();
    await first.get("img").trigger("load");
    expect(first.emitted("visibilityChange")).toEqual([
      [
        true,
      ],
    ]);
    expect(first.emitted("click")).toHaveLength(1);
    expect(first.emitted("resize")).toHaveLength(1);
    expect(second.emitted("visibilityChange")).toBeUndefined();
    expect(second.emitted("click")).toBeUndefined();
    expect(second.emitted("resize")).toBeUndefined();
    expect(second.text()).toContain("Preparing preview");
    expect(second.find("img").exists()).toBe(false);
    first.unmount();
    second.unmount();
  });
});
