/**
 * Editor history, pending tools and resource boundaries.
 *
 * @module-tag files
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent } from "vue";

import type {
  ImageEditorHistory,
  ImageEditorStroke,
} from "~/types/media/imageEditor.js";

import editor from "~/utils/media/imageEditor/index.js";

import useSession from "~/composables/useImageEditorSession.js";

const mocks = vi.hoisted(() => ({
  decode: vi.fn(),
  render: vi.fn(),
  encode: vi.fn(),
}));
vi.mock("~/utils/media/imageEditor/index.js", async (original) => ({
  default: {
    ...(await original<typeof import("~/utils/media/imageEditor/index.js")>())
      .default,
    ...mocks,
  },
}));
const close = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  mocks.decode.mockResolvedValue({
    width: 1000,
    height: 600,
    close,
  });
  mocks.encode.mockResolvedValue(
    new Blob(
      [
        "png",
      ],
      {
        type: "image/png",
      },
    ),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
});
async function create(history?: ImageEditorHistory) {
  const apply = vi.fn();
  const cancel = vi.fn();
  const action = vi.fn();
  const finish = vi.fn(() => true);
  let session: ReturnType<typeof useSession> | undefined;
  const wrapper = await mountSuspended(
    defineComponent(() => {
      session = useSession(
        {
          source: new Blob(
            [
              "photo",
            ],
            {
              type: "image/jpeg",
            },
          ),
          name: "photo.jpg",
          history,
          onAction: action,
        },
        {
          translate: (key) => key,
          apply,
          cancel,
          interaction: () => ({
            finishInteraction: finish,
            finishEditing: vi.fn(),
            cancelDraft: vi.fn(),
            clearCropGesture: vi.fn(),
            clampCursor: vi.fn(),
          }),
        },
      );
      return () => null;
    }),
  );
  await flushPromises();
  if (!session) {
    throw new Error("Missing session");
  }
  return {
    wrapper,
    session,
    apply,
    cancel,
    action,
    finish,
  };
}
const stroke: ImageEditorStroke = {
  kind: "stroke",
  tool: "brush",
  points: [
    {
      x: 1,
      y: 2,
    },
    {
      x: 20,
      y: 30,
    },
  ],
  thickness: 8,
  color: "#ff0000",
  opacity: 1,
  control: null,
  dashed: false,
  doubleHead: false,
};
describe("editor session", () => {
  it("starts in pan, keeps independent eraser thickness and releases bitmap on disposal", async () => {
    const { wrapper, session } = await create();
    expect(session.tool.value).toBe("pan");
    expect(session.loading.value).toBe(false);
    session.selectTool("brush");
    session.thickness.value = 16;
    session.selectTool("eraser");
    session.thickness.value = 30;
    session.selectTool("brush");
    expect(session.thickness.value).toBe(16);
    session.selectTool("eraser");
    expect(session.thickness.value).toBe(30);
    wrapper.unmount();
    expect(session.signal.aborted).toBe(true);
    expect(close).toHaveBeenCalledOnce();
    expect(session.bitmap.value).toBeNull();
  });
  it("discards crop and strokes on tool switch until the explicit check action", async () => {
    const { wrapper, session } = await create();
    session.selectTool("crop");
    session.crop.value = {
      x: 10,
      y: 20,
      width: 500,
      height: 300,
    };
    session.selectTool("pan");
    expect(session.history.value.cursor).toBe(0);
    session.selectTool("brush");
    session.draft.value = stroke;
    session.selectTool("arrow");
    expect(session.draft.value).toBeNull();
    expect(session.history.value.cursor).toBe(0);
    session.selectTool("crop");
    session.crop.value = {
      x: 10,
      y: 20,
      width: 500,
      height: 300,
    };
    expect(session.confirmTool()).toBe(true);
    expect(session.history.value.operations).toEqual([
      {
        kind: "crop",
        x: 10,
        y: 20,
        width: 500,
        height: 300,
      },
    ]);
    session.selectTool("pan");
    expect(session.size.value).toEqual({
      width: 500,
      height: 300,
    });
    wrapper.unmount();
  });
  it("preserves a confirmed stroke through switching, undo and redo; new edits replace redo", async () => {
    const { wrapper, session } = await create();
    session.selectTool("brush");
    session.draft.value = stroke;
    session.confirmTool();
    session.selectTool("pan");
    expect(session.history.value.cursor).toBe(1);
    session.undo();
    expect(session.history.value.cursor).toBe(0);
    session.redo();
    expect(session.history.value.cursor).toBe(1);
    session.undo();
    session.selectTool("crop");
    session.crop.value = {
      x: 0,
      y: 0,
      width: 200,
      height: 200,
    };
    session.confirmTool();
    expect(session.history.value.operations).toHaveLength(1);
    expect(session.history.value.operations[0]?.kind).toBe("crop");
    wrapper.unmount();
  });
  it("toggles one ratio and returns to free cropping when deselected", async () => {
    const { wrapper, session } = await create();
    session.selectTool("crop");
    session.toggleRatio("0.75");
    expect(session.ratio.value).toBe("0.75");
    expect(session.crop.value.width / session.crop.value.height).toBeCloseTo(
      0.75,
      1,
    );
    session.toggleRatio("0.75");
    expect(session.ratio.value).toBe("free");
    wrapper.unmount();
  });
  it("previews rotation within ±180 and discards unconfirmed transforms", async () => {
    const { wrapper, session } = await create();
    session.previewAngleValue(300);
    expect(session.angle.value).toBe(180);
    session.previewAngleValue(-20.6);
    expect(session.angle.value).toBe(-21);
    expect(session.history.value.cursor).toBe(0);
    session.selectTool("brush");
    expect(session.angle.value).toBe(0);
    expect(session.history.value.cursor).toBe(0);
    session.rotateQuarterTurn(90);
    expect(session.size.value).toEqual({
      width: 600,
      height: 1000,
    });
    session.confirmTool();
    session.selectTool("brush");
    expect(session.history.value.cursor).toBe(1);
    wrapper.unmount();
  });
  it("keeps arrow options independent and updates the current arrow", async () => {
    const { wrapper, session } = await create();
    session.selectTool("arrow");
    session.draft.value = {
      ...stroke,
      tool: "arrow",
    };
    session.toggleArrowCurve();
    session.toggleArrowStyle("doubleHead");
    session.toggleArrowStyle("dashed");
    expect(session.draft.value).toMatchObject({
      control: {
        x: 10.5,
        y: 16,
      },
      doubleHead: true,
      dashed: true,
    });
    session.toggleArrowCurve();
    expect(session.draft.value.control).toBeNull();
    wrapper.unmount();
  });
  it("clones initial history and retains pending text through cancelled close confirmation", async () => {
    const history: ImageEditorHistory = {
      cursor: 0,
      operations: [],
    };
    const { wrapper, session, cancel } = await create(history);
    session.selectTool("text");
    session.textDraft.value = {
      kind: "text",
      x: 0,
      y: 0,
      width: 100,
      height: 50,
      fontSize: 24,
      lines: [
        "Draft",
      ],
      color: "#fff",
      opacity: 1,
      background: null,
    };
    session.textValue.value = "Draft";
    session.requestClose();
    expect(session.confirmation.value).toBe("close");
    expect(cancel).not.toHaveBeenCalled();
    session.confirmation.value = null;
    expect(session.textValue.value).toBe("Draft");
    session.confirmTool();
    expect(history.operations).toEqual([]);
    expect(session.history.value.operations[0]?.kind).toBe("text");
    session.undo();
    expect(session.history.value.cursor).toBe(0);
    wrapper.unmount();
  });
  it("resets immediately without confirmation and can redo accepted work", async () => {
    const { wrapper, session } = await create();
    session.selectTool("brush");
    session.draft.value = stroke;
    session.confirmTool();
    session.restoreOriginal();
    expect(session.confirmation.value).toBeNull();
    expect(session.history.value.cursor).toBe(0);
    session.redo();
    expect(session.history.value.cursor).toBe(1);
    wrapper.unmount();
  });
  it("returns a PNG and immutable history, releases output buffers", async () => {
    const canvas = {
      width: 1000,
      height: 600,
    };
    mocks.render.mockReturnValue(canvas);
    const { wrapper, session, apply } = await create();
    session.selectTool("brush");
    session.draft.value = stroke;
    await session.apply();
    const result = apply.mock.calls[0]?.[0];
    expect(result.file.name).toBe("photo.png");
    expect(result.file.type).toBe("image/png");
    expect(result.history).toEqual(session.history.value);
    expect(result.history).not.toBe(session.history.value);
    expect(canvas).toEqual({
      width: 0,
      height: 0,
    });
    wrapper.unmount();
  });
  it("retains accepted edits after export failure and permits retry", async () => {
    const canvas = {
      width: 1000,
      height: 600,
    };
    mocks.render.mockReturnValue(canvas);
    mocks.encode.mockRejectedValueOnce(new Error("native failure"));
    const { wrapper, session, apply } = await create();
    session.selectTool("brush");
    session.draft.value = stroke;
    await session.apply();
    expect(session.error.value).toBe("export_failed");
    expect(session.busy.value).toBe(false);
    expect(session.history.value.cursor).toBe(1);
    expect(apply).not.toHaveBeenCalled();
    await session.apply();
    expect(apply).toHaveBeenCalledOnce();
    wrapper.unmount();
  });
  it("ignores a late export after owner disposal", async () => {
    let finish: ((blob: Blob) => void) | undefined;
    mocks.encode.mockImplementationOnce(
      () =>
        new Promise<Blob>((resolve) => {
          finish = resolve;
        }),
    );
    const canvas = {
      width: 1000,
      height: 600,
    };
    mocks.render.mockReturnValue(canvas);
    const { wrapper, session, apply } = await create();
    session.selectTool("brush");
    session.draft.value = stroke;
    const pending = session.apply();
    await flushPromises();
    wrapper.unmount();
    finish?.(
      new Blob([
        "late",
      ]),
    );
    await pending;
    expect(apply).not.toHaveBeenCalled();
    expect(canvas.width).toBe(0);
    expect(close).toHaveBeenCalledOnce();
  });
  it("reports decode errors and lets an unchanged image close without exporting", async () => {
    mocks.decode.mockRejectedValueOnce(new Error("broken"));
    const failed = await create();
    expect(failed.session.error.value).toBe("load_failed");
    failed.wrapper.unmount();
    const { wrapper, session, cancel } = await create();
    await session.apply();
    expect(cancel).toHaveBeenCalledOnce();
    expect(editor.render).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
