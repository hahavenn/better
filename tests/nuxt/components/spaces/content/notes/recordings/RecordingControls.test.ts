/**
 * Note-owned capture controls and shared-menu integration.
 *
 * @module-tag files
 * @module-tag space/notes
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import type { NoteRecording } from "~/types/spaces/values/notes/recordings.js";

import SharedAttachmentMenu from "~/components/shared/AttachmentMenu/AttachmentMenu.vue";
import AttachmentMenu from "~/components/spaces/content/notes/attachments/AttachmentMenu.vue";
import CaptureDialog from "~/components/spaces/content/notes/recordings/CaptureDialog.vue";
import RecordingDrafts from "~/components/spaces/content/notes/recordings/RecordingDrafts.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiMediaPreviewDialog from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

const mocks = vi.hoisted(() => ({
  store: {
    records: [] as NoteRecording[],
    current: null as NoteRecording | null,
    previewUrl: null as string | null,
    liveStream: null,
    start: vi.fn(),
    restore: vi.fn(),
    send: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    discard: vi.fn(),
    finish: vi.fn(),
    getPhoto: vi.fn(),
    showPreview: vi.fn(),
  },
  copy: vi.fn(),
  toast: vi.fn(),
}));
vi.mock("~/stores/spaces/values/notes/recordings/index.js", () => ({
  default: () => mocks.store,
}));
vi.mock("~/utils/media/copyImage.js", () => ({
  default: mocks.copy,
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.toast,
  }),
}));

function __record(overrides: Partial<NoteRecording> = {}): NoteRecording {
  return {
    id: "draft",
    kind: "audio",
    name: "Audio",
    duration: 12,
    issue: null,
    level: 0.4,
    microphone: true,
    persisted: true,
    sourceAudio: false,
    status: "recording",
    noteId: "note",
    spaceId: "space",
    uploadId: null,
    createdAt: "2026-11-30T00:00:00.000Z",
    updatedAt: "2026-11-30T00:00:00.000Z",
    ...overrides,
  };
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.store = reactive({
    ...mocks.store,
    records: [],
    current: null,
    previewUrl: null,
  });
  mocks.store.discard.mockResolvedValue(undefined);
  mocks.store.getPhoto.mockReturnValue(
    new Blob([
      "photo",
    ]),
  );
  mocks.copy.mockResolvedValue(undefined);
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("recording draft controls", () => {
  it("filters note/sending drafts, preserves one outlined pause/continue button and exposes the microphone level", async () => {
    mocks.store.records = [
      __record(),
      __record({
        id: "other",
        noteId: "other",
      }),
      __record({
        id: "sent",
        status: "sending",
      }),
    ];
    const wrapper = await mountSuspended(RecordingDrafts, {
      props: {
        noteId: "note",
        disabled: false,
      },
    });
    expect(wrapper.findAll("meter")).toHaveLength(1);
    expect(wrapper.get("meter").attributes("value")).toBe("0.4");
    const pause = wrapper.get('[data-action-log="noteRecording.pause"]');
    const element = pause.element;
    await pause.trigger("click");
    expect(mocks.store.pause).toHaveBeenCalledWith("draft");
    const draft = mocks.store.records[0];
    if (!draft) {
      throw new Error("Missing fixture draft");
    }
    draft.status = "paused";
    await flushPromises();
    expect(
      wrapper.get('[data-action-log="noteRecording.resume"]').element,
    ).toBe(element);
    expect(
      wrapper
        .findAllComponents(UiButton)
        .find(
          (button) =>
            button.attributes("data-action-log") === "noteRecording.resume",
        )
        ?.props("noBackground"),
    ).toBe(true);
    await wrapper
      .get('[data-action-log="noteRecording.resume"]')
      .trigger("click");
    expect(mocks.store.resume).toHaveBeenCalledWith("draft");
    wrapper.unmount();
  });

  it("shows persistence warnings and confirms nonempty deletion only once", async () => {
    mocks.store.records = [
      __record({
        persisted: false,
      }),
    ];
    const wrapper = await mountSuspended(RecordingDrafts, {
      props: {
        noteId: "note",
        disabled: false,
      },
      global: {
        stubs: {
          Teleport: true,
        },
      },
    });
    expect(wrapper.text()).toContain("not being saved");
    const cancel = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) =>
          button.attributes("data-action-log") ===
          "noteRecording.delete.request",
      );
    expect(cancel?.props()).toMatchObject({
      palette: "red",
      noBackground: true,
      useThematicPalette: false,
    });
    await cancel?.trigger("click");
    const confirm = wrapper.getComponent(UiConfirmDialog);
    expect(confirm.props("modelValue")).toBe(true);
    let finish: (() => void) | undefined;
    mocks.store.discard.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    confirm.vm.$emit("confirm");
    confirm.vm.$emit("confirm");
    await flushPromises();
    expect(mocks.store.discard).toHaveBeenCalledOnce();
    finish?.();
    await flushPromises();
    expect(confirm.props("modelValue")).toBe(false);
    wrapper.unmount();
  });

  it("removes an empty draft without confirmation and disables sending it", async () => {
    mocks.store.records = [
      __record({
        duration: 0,
      }),
    ];
    const wrapper = await mountSuspended(RecordingDrafts, {
      props: {
        noteId: "note",
        disabled: false,
      },
    });
    expect(
      wrapper.get('[data-action-log="noteRecording.send"]').attributes(),
    ).toHaveProperty("disabled");
    await wrapper
      .get('[data-action-log="noteRecording.delete.request"]')
      .trigger("click");
    expect(mocks.store.discard).toHaveBeenCalledOnce();
    expect(wrapper.getComponent(UiConfirmDialog).props("modelValue")).toBe(
      false,
    );
    wrapper.unmount();
  });
});

describe("note capture wrapper", () => {
  it("offers Retake, Copy, Add for photos and cancels late clipboard feedback on unmount", async () => {
    mocks.store.current = __record({
      kind: "photo",
      status: "preview",
    });
    mocks.store.previewUrl = "blob:photo";
    const wrapper = await mountSuspended(CaptureDialog, {
      props: {
        noteId: "note",
      },
      global: {
        stubs: {
          UiMediaPreviewDialog: {
            template:
              '<section><slot name="footer" :close-actions="() => {}" :in-menu="false" :file="null" /><slot name="primary-footer" :file="null" /></section>',
            props: [
              "suspended",
              "src",
              "interceptClose",
            ],
          },
        },
      },
    });
    expect(wrapper.findAll("button").map((button) => button.text())).toEqual([
      "Retake",
      "Copy",
      "Add",
    ]);
    let finish: (() => void) | undefined;
    mocks.copy.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    await wrapper
      .get('[data-action-log="noteRecording.photo.copy"]')
      .trigger("click");
    const signal = mocks.copy.mock.calls[0]?.[1] as AbortSignal;
    expect(
      wrapper.get('[data-action-log="noteRecording.photo.copy"]').attributes(),
    ).toHaveProperty("disabled");
    wrapper.unmount();
    expect(signal.aborted).toBe(true);
    finish?.();
    await flushPromises();
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it("intercepts preview closure and keeps its source when deletion is cancelled", async () => {
    mocks.store.current = __record({
      kind: "photo",
      status: "preview",
    });
    mocks.store.previewUrl = "blob:photo";
    const wrapper = await mountSuspended(CaptureDialog, {
      props: {
        noteId: "note",
      },
      global: {
        stubs: {
          UiMediaPreviewDialog: {
            template:
              '<section><slot name="footer" :close-actions="() => {}" :in-menu="false" :file="null" /><slot name="primary-footer" :file="null" /></section>',
            props: [
              "suspended",
              "src",
              "interceptClose",
            ],
          },
          Teleport: true,
        },
      },
    });
    const preview = wrapper.getComponent(UiMediaPreviewDialog);
    preview.vm.$emit("requestClose");
    await flushPromises();
    expect(preview.props("suspended")).toBe(true);
    const confirm = wrapper.getComponent(UiConfirmDialog);
    expect(confirm.props("modelValue")).toBe(true);
    confirm.vm.$emit("update:modelValue", false);
    await flushPromises();
    expect(preview.props("suspended")).toBe(false);
    expect(preview.props("src")).toBe("blob:photo");
    expect(mocks.store.discard).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("forwards shared attachment intent with destination and preserves busy/selected events", async () => {
    const wrapper = await mountSuspended(AttachmentMenu, {
      props: {
        noteId: "note",
        spaceId: "space",
        disabled: false,
      },
    });
    const menu = wrapper.getComponent(SharedAttachmentMenu);
    menu.vm.$emit("capture", "screen", true);
    expect(mocks.store.start).toHaveBeenCalledWith(
      "screen",
      "note",
      "space",
      true,
    );
    expect(wrapper.emitted("selected")).toHaveLength(1);
    menu.vm.$emit("busy", true);
    await flushPromises();
    expect(wrapper.emitted("busy")?.at(-1)).toEqual([
      true,
    ]);
    await wrapper.setProps({
      disabled: true,
    });
    menu.vm.$emit("capture", "audio");
    expect(mocks.store.start).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
});
