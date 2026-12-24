/**
 * Carousel-local edits and explicit publication.
 *
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Confirm from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import Editor from "~/components/ui/ImageEditor/UiImageEditor.vue";
import Preview from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

vi.mock("~/utils/media/imageEditor/__decode.js", () => ({
  default: async () => ({
    close: vi.fn(),
  }),
}));

const file = new File(
  [
    "original",
  ],
  "first.png",
  {
    type: "image/png",
  },
);
const items = [
  {
    id: "a",
    src: "/first.png",
    title: "First",
    type: "image" as const,
    file,
  },
  {
    id: "b",
    src: "/second.mp4",
    title: "Second",
    type: "video" as const,
    file: null,
  },
];
function mount() {
  return mountSuspended(Preview, {
    props: {
      modelValue: true,
      items,
      editable: true,
      replaceable: true,
      saveLabel: "Save",
    },
    global: {
      stubs: {
        Teleport: true,
        UiImageEditor: {
          props: [
            "source",
            "history",
          ],
          template: '<div role="group" aria-label="Editor stub" />',
        },
      },
    },
  });
}
beforeEach(() => {
  let count = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(
    () => `blob:edited-${++count}`,
  );
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});
async function openEditor(wrapper: Awaited<ReturnType<typeof mount>>) {
  const editButton = wrapper
    .findAll("button")
    .find((button) => button.text() === "Edit");
  if (!editButton) {
    throw new Error("Missing Edit action");
  }
  await editButton.trigger("click");
  await flushPromises();
}
async function ready(wrapper: Awaited<ReturnType<typeof mount>>) {
  const img = wrapper.find("img");
  if (img.exists()) {
    Object.defineProperties(img.element, {
      naturalWidth: {
        value: 40,
        configurable: true,
      },
      naturalHeight: {
        value: 40,
        configurable: true,
      },
    });
    await img.trigger("load");
    await flushPromises();
  }
}
describe("media drafts", () => {
  it("keeps edited bytes in their slide, returns to the original history and saves in carousel order", async () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    const wrapper = await mount();
    await ready(wrapper);
    await openEditor(wrapper);
    expect(wrapper.getComponent(Editor).props("source")).toBe(file);
    const edited = new File(
      [
        "edited",
      ],
      "edited.png",
      {
        type: "image/png",
      },
    );
    const history = {
      cursor: 1,
      operations: [
        {
          kind: "flip" as const,
          axis: "horizontal" as const,
        },
      ],
    };
    wrapper.getComponent(Editor).vm.$emit("apply", {
      file: edited,
      history,
    });
    await flushPromises();
    await ready(wrapper);
    expect(wrapper.emitted("save")).toBeUndefined();
    await wrapper.get('button[aria-label="Next media"]').trigger("click");
    expect(wrapper.find("video").exists()).toBe(true);
    expect(
      wrapper.findAll("button").some((button) => button.text() === "Edit"),
    ).toBe(false);
    await wrapper.get('button[aria-label="Previous media"]').trigger("click");
    await ready(wrapper);
    await openEditor(wrapper);
    expect(wrapper.getComponent(Editor).props()).toMatchObject({
      source: file,
      history,
    });
    wrapper.getComponent(Editor).vm.$emit("cancel");
    await flushPromises();
    await ready(wrapper);
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Save")
      ?.trigger("click");
    expect(wrapper.emitted("save")?.[0]?.[0]).toMatchObject([
      {
        id: "a",
        file: edited,
        changed: true,
      },
      {
        id: "b",
        file: null,
        changed: false,
      },
    ]);
    wrapper.unmount();
    expect(revoke).toHaveBeenCalled();
  });
  it("releases applied edits immediately when closing the preview", async () => {
    const wrapper = await mount();
    await ready(wrapper);
    await openEditor(wrapper);
    wrapper.getComponent(Editor).vm.$emit("apply", {
      file: new File(
        [
          "edit",
        ],
        "edit.png",
      ),
      history: {
        cursor: 1,
        operations: [
          {
            kind: "flip",
            axis: "vertical",
          },
        ],
      },
    });
    await flushPromises();
    await ready(wrapper);
    await wrapper.get('button[aria-label="Close dialog"]').trigger("click");
    expect(wrapper.findComponent(Confirm).exists()).toBe(false);
    await flushPromises();
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      false,
    ]);
    wrapper.unmount();
  });
  it("discards a replacement without confirmation or publication and releases its URL", async () => {
    const wrapper = await mount();
    await ready(wrapper);
    const input = wrapper.get('input[type="file"]');
    const replacement = new File(
      [
        "replacement",
      ],
      "replacement.png",
      {
        type: "image/png",
      },
    );
    Object.defineProperty(input.element, "files", {
      value: [
        replacement,
      ],
    });
    await input.trigger("change");
    await flushPromises();
    await ready(wrapper);
    expect(wrapper.get("img").attributes("src")).toBe("blob:edited-1");
    await wrapper.get('button[aria-label="Close dialog"]').trigger("click");
    await flushPromises();
    expect(wrapper.findComponent(Confirm).exists()).toBe(false);
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    expect(wrapper.emitted("save")).toBeUndefined();
    wrapper.unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:edited-1");
  });

  it("aborts remote byte loading on unmount and ignores late results", async () => {
    let finish: ((blob: Blob) => void) | undefined;
    let signal: AbortSignal | undefined;
    const wrapper = await mountSuspended(Preview, {
      props: {
        modelValue: true,
        editable: true,
        src: "/remote.png",
        title: "Remote",
        loadImage: (_, next) => {
          signal = next;
          return new Promise((resolve) => {
            finish = resolve;
          });
        },
      },
      global: {
        stubs: {
          Teleport: true,
          UiImageEditor: true,
        },
      },
    });
    await ready(wrapper);
    await openEditor(wrapper);
    wrapper.unmount();
    expect(signal?.aborted).toBe(true);
    finish?.(file);
    await flushPromises();
    expect(wrapper.emitted("save")).toBeUndefined();
  });
});
