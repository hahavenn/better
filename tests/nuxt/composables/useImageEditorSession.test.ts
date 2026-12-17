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

import useGestures from "~/composables/useImageEditorGestures.js";
import useNavigation from "~/composables/useImageEditorNavigation.js";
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
async function create(history?: ImageEditorHistory, avatar = false) {
  const apply = vi.fn();
  const cancel = vi.fn();
  const action = vi.fn();
  const finish = vi.fn(() => true);
  let session: ReturnType<typeof useSession> | undefined;
  let controls:
    | {
        navigation: ReturnType<typeof useNavigation>;
        gestures: ReturnType<typeof useGestures>;
      }
    | undefined;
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
          ...(avatar
            ? {
                requiredAspectRatio: 1,
                previewRadius: 0.2,
                maxOutputSide: 1024,
                initialTool: "crop" as const,
              }
            : {}),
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
      if (avatar) {
        const navigation = useNavigation({
          size: session.size,
          signal: session.signal,
          action,
          finishInteraction: finish,
        });
        controls = {
          navigation,
          gestures: useGestures(session, navigation, {
            draw: vi.fn(),
          }),
        };
      }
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
    controls,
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
  it("keeps avatar export square after reset and tool changes and never returns original bytes", async () => {
    const canvas = {
      width: 600,
      height: 600,
    };
    mocks.render.mockReturnValue(canvas);
    const { wrapper, session, apply, cancel } = await create(undefined, true);
    expect(session.tool.value).toBe("crop");
    expect(session.crop.value.width).toBe(session.crop.value.height);
    session.restoreOriginal();
    session.selectTool("brush");
    await session.apply();
    expect(cancel).not.toHaveBeenCalled();
    expect(apply).toHaveBeenCalledOnce();
    const exportedHistory = mocks.render.mock.calls.at(
      -1,
    )?.[1] as ImageEditorHistory;
    expect(exportedHistory.operations.at(-1)).toMatchObject({
      kind: "crop",
      width: 600,
      height: 600,
    });
    expect(mocks.render.mock.calls.at(-1)?.[2]).toBe(1024);
    expect(apply.mock.calls[0]?.[0].file.type).toBe("image/png");
    expect(canvas.width).toBe(0);
    wrapper.unmount();
  });
  it("keeps pointer crop movement tied to the starting geometry and supports keyboard scaling", async () => {
    const { wrapper, session, controls } = await create(undefined, true);
    if (!controls) {
      throw new Error("Missing avatar controls");
    }
    const { navigation, gestures } = controls;
    const canvas = document.createElement("canvas");
    let left = 0;
    vi.spyOn(canvas, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(left, 0, 1000, 600),
    );
    Object.assign(canvas, {
      setPointerCapture: vi.fn(),
      hasPointerCapture: () => true,
      releasePointerCapture: vi.fn(),
    });
    navigation.canvasRef.value = canvas;
    session.scaleCrop(2);
    const contact = (type: string, x: number, y: number) =>
      new PointerEvent(type, {
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientX: x,
        clientY: y,
      });
    gestures.pointerDown(contact("pointerdown", 500, 300));
    gestures.pointerMove(contact("pointermove", 520, 310));
    expect(session.crop.value).toMatchObject({
      x: 330,
      y: 140,
      width: 300,
      height: 300,
    });
    left = 20;
    gestures.pointerMove(contact("pointermove", 540, 320));
    gestures.pointerUp(contact("pointerup", 540, 320));
    expect(session.crop.value).toMatchObject({
      x: 310,
      y: 130,
    });
    gestures.canvasKeydown(
      new KeyboardEvent("keydown", {
        key: "+",
      }),
    );
    expect(session.crop.value.width).toBe(240);
    const before = session.crop.value.x;
    gestures.canvasKeydown(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        shiftKey: true,
      }),
    );
    expect(session.crop.value.x).toBe(before + 10);
    gestures.canvasKeydown(
      new KeyboardEvent("keydown", {
        key: "Enter",
      }),
    );
    expect(session.history.value.operations.at(-1)).toMatchObject({
      kind: "crop",
      width: 240,
      height: 240,
    });
    wrapper.unmount();
  });
  it("scales and pans the retained square with two fingers and logs one completed action", async () => {
    const { wrapper, session, controls, action } = await create(
      undefined,
      true,
    );
    if (!controls) {
      throw new Error("Missing avatar controls");
    }
    const { navigation, gestures } = controls;
    const canvas = document.createElement("canvas");
    const viewport = document.createElement("div");
    viewport.append(canvas);
    navigation.canvasRef.value = canvas;
    navigation.viewportRef.value = viewport;
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 1000, 600),
    );
    session.scaleCrop(2);
    action.mockClear();
    const event = (xs: number[]) =>
      ({
        target: canvas,
        touches: xs.map((clientX, identifier) => ({
          target: canvas,
          clientX,
          clientY: 300,
          identifier,
        })),
        changedTouches: [],
      }) as unknown as TouchEvent;
    gestures.touchStart(
      event([
        400,
        600,
      ]),
    );
    gestures.touchMove(
      event([
        370,
        670,
      ]),
    );
    expect(session.crop.value).toMatchObject({
      x: 380,
      y: 200,
      width: 200,
      height: 200,
    });
    expect(navigation.zoom.value).toBe(1);
    expect(session.history.value.operations).toEqual([]);
    gestures.touchEnd(event([]));
    expect(action).toHaveBeenCalledExactlyOnceWith("crop.scale");
    gestures.touchMove(
      event([
        100,
        900,
      ]),
    );
    expect(session.crop.value.width).toBe(200);
    wrapper.unmount();
  });
});
