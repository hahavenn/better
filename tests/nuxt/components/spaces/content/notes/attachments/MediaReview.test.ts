/**
 * Notes review and publication handoff.
 *
 * @module-tag files
 * @module-tag space/notes
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import createTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";

import MediaReview from "~/components/spaces/content/notes/attachments/MediaReview.vue";
import Preview from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

const mocks = vi.hoisted(() => ({
  enqueue: vi.fn(),
  tasks: [] as Array<{
    status: string;
    target: ReturnType<typeof createTarget>;
  }>,
  request: vi.fn(),
  controller: new AbortController(),
}));
vi.mock("~/stores/uploads/index.js", () => ({
  default: () => ({
    tasks: mocks.tasks,
    enqueue: mocks.enqueue,
  }),
}));
vi.mock("~/stores/requests.js", () => ({
  default: () => ({
    isBlocked: false,
    getSignal: () => mocks.controller.signal,
  }),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.tasks.length = 0;
  mocks.controller = new AbortController();
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:review");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
});
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});
const photo = new File(
  [
    "photo",
  ],
  "photo.png",
  {
    type: "image/png",
  },
);
const video = new File(
  [
    "video",
  ],
  "video.mp4",
  {
    type: "video/mp4",
  },
);
const other = new File(
  [
    "text",
  ],
  "notes.txt",
  {
    type: "text/plain",
  },
);
function mount(files: File[]) {
  return mountSuspended(MediaReview, {
    props: {
      noteId: "11111111-1111-4111-8111-111111111111",
      spaceId: "22222222-2222-4222-8222-222222222222",
      files,
    },
    global: {
      stubs: {
        UiMediaPreviewDialog: true,
      },
    },
  });
}
const original: NoteItemBase = {
  id: "33333333-3333-4333-8333-333333333333",
  type: "image",
  value: "Caption",
  complete: false,
  noteId: "11111111-1111-4111-8111-111111111111",
  fileId: "44444444-4444-4444-8444-444444444444",
  file: {
    id: "44444444-4444-4444-8444-444444444444",
    mime: "image/png",
    name: "photo.png",
    size: 5,
  },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
function mountExisting() {
  return mountSuspended(MediaReview, {
    props: {
      noteId: "11111111-1111-4111-8111-111111111111",
      spaceId: "22222222-2222-4222-8222-222222222222",
      noteItems: [
        original,
      ],
      initialItemId: "33333333-3333-4333-8333-333333333333",
    },
    global: {
      stubs: {
        UiMediaPreviewDialog: true,
      },
    },
  });
}
describe("media review", () => {
  it("filters ordinary files from the carousel, preserves order and waits for final save", async () => {
    const wrapper = await mount([
      photo,
      other,
      video,
    ]);
    const preview = wrapper.getComponent(Preview);
    expect(preview.props("items")?.map((item) => item.title)).toEqual([
      "photo.png",
      "video.mp4",
    ]);
    expect(mocks.enqueue).not.toHaveBeenCalled();
    preview.vm.$emit("save", [
      {
        id: "0",
        file: photo,
        changed: false,
      },
      {
        id: "2",
        file: video,
        changed: false,
      },
    ]);
    await flushPromises();
    expect(mocks.enqueue).toHaveBeenCalledExactlyOnceWith(
      [
        photo,
        video,
      ],
      {
        consumer: "notes",
        key: "11111111-1111-4111-8111-111111111111",
        context: {
          noteId: "11111111-1111-4111-8111-111111111111",
          spaceId: "22222222-2222-4222-8222-222222222222",
          replacement: null,
        },
      },
    );
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
  });
  it("keeps review open on queue failure and allows retry", async () => {
    mocks.enqueue.mockRejectedValueOnce(new Error("quota"));
    const wrapper = await mount([
      photo,
    ]);
    const preview = wrapper.getComponent(Preview);
    preview.vm.$emit("save", [
      {
        id: "0",
        file: photo,
        changed: false,
      },
    ]);
    await flushPromises();
    expect(wrapper.emitted("close")).toBeUndefined();
    expect(preview.props("isSaving")).toBe(false);
    preview.vm.$emit("save", [
      {
        id: "0",
        file: photo,
        changed: false,
      },
    ]);
    await flushPromises();
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
  });
  it("cancels authenticated loading and releases URLs after unmount", async () => {
    mocks.request.mockResolvedValue({
      ok: true,
      data: photo,
    });
    const wrapper = await mount([
      photo,
    ]);
    const load = wrapper.getComponent(Preview).props("loadImage");
    const item = wrapper.getComponent(Preview).props("items")?.[0];
    if (!(load && item)) {
      throw new Error("Missing loading contract");
    }
    await load(item, new AbortController().signal);
    const signal = mocks.request.mock.calls[0]?.[1].signal as AbortSignal;
    expect(signal.aborted).toBe(false);
    wrapper.unmount();
    expect(signal.aborted).toBe(true);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:review");
  });
  it("hands edited remote bytes to replacement with the original item/file identity", async () => {
    const wrapper = await mountExisting();
    const preview = wrapper.getComponent(Preview);
    expect(preview.props("items")?.[0]).toMatchObject({
      id: "33333333-3333-4333-8333-333333333333",
      title: "photo.png",
      file: null,
    });
    preview.vm.$emit("save", [
      {
        id: "33333333-3333-4333-8333-333333333333",
        file: photo,
        changed: true,
      },
    ]);
    await flushPromises();
    expect(mocks.enqueue).toHaveBeenCalledExactlyOnceWith(
      [
        photo,
      ],
      createTarget({
        noteId: "11111111-1111-4111-8111-111111111111",
        spaceId: "22222222-2222-4222-8222-222222222222",
        replacement: {
          itemId: "33333333-3333-4333-8333-333333333333",
          fileId: "44444444-4444-4444-8444-444444444444",
        },
      }),
    );
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });
  it("rejects an in-flight or stale replacement and can retry once the original is current", async () => {
    mocks.tasks.push({
      status: "paused",
      target: createTarget({
        noteId: "11111111-1111-4111-8111-111111111111",
        spaceId: "22222222-2222-4222-8222-222222222222",
        replacement: {
          itemId: "33333333-3333-4333-8333-333333333333",
          fileId: "44444444-4444-4444-8444-444444444444",
        },
      }),
    });
    const wrapper = await mountExisting();
    const preview = wrapper.getComponent(Preview);
    const output = [
      {
        id: "33333333-3333-4333-8333-333333333333",
        file: photo,
        changed: true,
      },
    ];
    preview.vm.$emit("save", output);
    await flushPromises();
    expect(mocks.enqueue).not.toHaveBeenCalled();
    expect(wrapper.emitted("close")).toBeUndefined();
    mocks.tasks.length = 0;
    await wrapper.setProps({
      noteItems: [
        {
          ...original,
          fileId: "55555555-5555-4555-8555-555555555555",
          file: {
            ...original.file,
            id: "55555555-5555-4555-8555-555555555555",
            mime: "image/png",
            name: "newer.png",
            size: 5,
          },
        },
      ],
    });
    preview.vm.$emit("save", output);
    await flushPromises();
    expect(mocks.enqueue).not.toHaveBeenCalled();
    await wrapper.setProps({
      noteItems: [
        original,
      ],
    });
    preview.vm.$emit("save", output);
    await flushPromises();
    expect(mocks.enqueue).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});
