/**
 * Tests for files.
 *
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import UiMediaPreviewDialog from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("UiMediaPreviewDialog", () => {
  it("keeps keyboard focus inside the ready viewer and resets readiness for another source", async () => {
    const wrapper = await mountSuspended(UiMediaPreviewDialog, {
      props: {
        modelValue: true,
        src: "/first.png",
        title: "Image",
        type: "image",
      },
      slots: {
        footer: '<a href="/download">Download original</a>',
      },
    });
    const image = document.body.querySelector("img");
    if (!image) {
      throw new Error("Missing original");
    }
    Object.defineProperties(image, {
      naturalWidth: {
        value: 600,
      },
      naturalHeight: {
        value: 400,
      },
    });
    image.dispatchEvent(new Event("load"));
    await flushPromises();
    const close =
      document.body.querySelector<HTMLButtonElement>("section button");
    const download = document.body.querySelector<HTMLAnchorElement>(
      'a[href="/download"]',
    );
    close?.focus();
    globalThis.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(download);
    globalThis.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Tab",
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(close);
    await wrapper.setProps({
      src: "/second.png",
    });
    expect(
      document.body.querySelector('[role="dialog"]')?.getAttribute("aria-busy"),
    ).toBe("true");
    wrapper.unmount();
  });
  it("announces preparation and uses a named modal with consumer footer", async () => {
    const wrapper = await mountSuspended(UiMediaPreviewDialog, {
      props: {
        modelValue: true,
        src: "/original.png",
        title: "Original image",
        type: "image",
      },
      slots: {
        footer: '<a href="/download">Download original</a>',
      },
    });
    const dialog = document.body.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(dialog?.getAttribute("aria-busy")).toBe("true");
    expect(
      document.getElementById(dialog?.getAttribute("aria-labelledby") ?? "")
        ?.textContent,
    ).toBe("Original image");
    expect(dialog?.querySelector("img")?.getAttribute("alt")).toBe(
      "Original image",
    );
    expect(dialog?.textContent).toContain("Download original");
    wrapper.unmount();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });

  it("waits for image dimensions before reporting readiness", async () => {
    const wrapper = await mountSuspended(UiMediaPreviewDialog, {
      props: {
        modelValue: true,
        src: "/image.png",
        title: "Image",
        type: "image",
      },
    });
    const image = document.body.querySelector("img");
    if (!image) {
      throw new Error("Missing image");
    }
    Object.defineProperties(image, {
      naturalWidth: {
        value: 600,
      },
      naturalHeight: {
        value: 400,
      },
    });
    image.dispatchEvent(new Event("load"));
    await nextTick();
    expect(
      document.body.querySelector('[role="dialog"]')?.getAttribute("aria-busy"),
    ).toBe("false");
    wrapper.unmount();
  });

  it("offers an accessible failure state when decoding fails", async () => {
    const wrapper = await mountSuspended(UiMediaPreviewDialog, {
      props: {
        modelValue: true,
        src: "/broken.png",
        title: "Broken",
        type: "image",
      },
    });
    document.body.querySelector("img")?.dispatchEvent(new Event("error"));
    await nextTick();
    expect(
      document.body.querySelector('[role="status"]')?.textContent,
    ).toContain("unavailable");
    expect(
      document.body.querySelector('[role="dialog"]')?.getAttribute("aria-busy"),
    ).toBe("false");
    wrapper.unmount();
  });

  it("closes on Escape, reports cancellation and restores the opening focus", async () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    trigger.focus();
    const wrapper = await mountSuspended(UiMediaPreviewDialog, {
      props: {
        modelValue: true,
        src: "/image.png",
        title: "Image",
        type: "image",
      },
    });
    globalThis.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
      }),
    );
    await nextTick();
    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        false,
      ],
    ]);
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    await wrapper.setProps({
      modelValue: false,
    });
    expect(document.activeElement).toBe(trigger);
    wrapper.unmount();
  });

  it("stops video before closing and also on unmount", async () => {
    const pause = vi
      .spyOn(HTMLVideoElement.prototype, "pause")
      .mockImplementation(() => undefined);
    const wrapper = await mountSuspended(UiMediaPreviewDialog, {
      props: {
        modelValue: true,
        src: "/video.mp4",
        title: "Video",
        type: "video",
      },
    });
    expect(document.body.querySelector("video")?.hasAttribute("controls")).toBe(
      true,
    );
    document.body
      .querySelector<HTMLButtonElement>('button[tabindex="-1"]')
      ?.click();
    await nextTick();
    expect(pause).toHaveBeenCalled();
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    pause.mockClear();
    wrapper.unmount();
    const open = await mountSuspended(UiMediaPreviewDialog, {
      props: {
        modelValue: true,
        src: "/video.mp4",
        title: "Video",
        type: "video",
      },
    });
    open.unmount();
    expect(pause).toHaveBeenCalled();
  });
});

it("intercepts all close paths and suspends its overlay while another dialog owns focus", async () => {
  const wrapper = await mountSuspended(UiMediaPreviewDialog, {
    props: {
      modelValue: true,
      src: "/draft.png",
      title: "Draft",
      type: "image",
      interceptClose: true,
    },
  });
  document.body.querySelector<HTMLButtonElement>("section button")?.click();
  globalThis.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
    }),
  );
  document.body
    .querySelector<HTMLButtonElement>('button[tabindex="-1"]')
    ?.click();
  await nextTick();
  expect(wrapper.emitted("requestClose")).toHaveLength(3);
  expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  await wrapper.setProps({
    suspended: true,
  });
  const overlay = document.body.querySelector<HTMLElement>('[role="dialog"]');
  expect(overlay?.hasAttribute("inert")).toBe(true);
  const before = wrapper.emitted("requestClose")?.length;
  globalThis.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
    }),
  );
  await nextTick();
  expect(wrapper.emitted("requestClose")).toHaveLength(before ?? 0);
  await wrapper.setProps({
    suspended: false,
  });
  expect(document.body.querySelector("img")?.getAttribute("src")).toBe(
    "/draft.png",
  );
  wrapper.unmount();
});
