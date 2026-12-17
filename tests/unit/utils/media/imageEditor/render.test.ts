/**
 * Image compositing and owned surface disposal.
 *
 * @module-tag files
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  ImageEditorHistory,
  ImageEditorStroke,
} from "~~/app/types/media/imageEditor.js";

import editor from "~~/app/utils/media/imageEditor/index.js";

const stroke: ImageEditorStroke = {
  kind: "stroke",
  tool: "arrow",
  points: [
    {
      x: 10,
      y: 10,
    },
    {
      x: 90,
      y: 90,
    },
  ],
  control: {
    x: 50,
    y: 20,
  },
  thickness: 4,
  color: "#ff0000",
  opacity: 0.4,
  dashed: true,
  doubleHead: true,
};
const source = {
  width: 8000,
  height: 6000,
  close: vi.fn(),
} as unknown as ImageBitmap;
const surfaces: Array<
  HTMLCanvasElement & {
    width: number;
    height: number;
    getContext: ReturnType<typeof vi.fn>;
    context: CanvasRenderingContext2D;
  }
> = [];
beforeEach(() => {
  surfaces.length = 0;
  vi.stubGlobal("document", {
    createElement: () => {
      const context = new Proxy(
        {
          measureText: () => ({
            fontBoundingBoxAscent: 10,
            fontBoundingBoxDescent: 2,
          }),
          drawImage: vi.fn(),
          fillText: vi.fn(),
          setTransform: vi.fn(),
          setLineDash: vi.fn(),
          quadraticCurveTo: vi.fn(),
        },
        {
          get(target, key) {
            if (key in target) {
              return Reflect.get(target, key);
            }
            const value = vi.fn();
            Reflect.set(target, key, value);
            return value;
          },
        },
      ) as unknown as CanvasRenderingContext2D;
      const canvas = {
        width: 0,
        height: 0,
        getContext: vi.fn(() => context),
        context,
      };
      surfaces.push(canvas as unknown as (typeof surfaces)[number]);
      return canvas;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const history: ImageEditorHistory = {
  cursor: 3,
  operations: [
    stroke,
    {
      kind: "text",
      x: 5,
      y: 5,
      width: 100,
      height: 40,
      fontSize: 12,
      lines: [
        "A",
        "B",
      ],
      color: "#ffffff",
      opacity: 1,
      background: {
        color: "#000000",
        opacity: 0.5,
      },
    },
    {
      ...stroke,
      tool: "eraser",
    },
  ],
};
describe("image rendering", () => {
  it("exports over 40MP at native size and releases intermediate buffers", () => {
    const output = editor.render(source, history);
    expect(output.width).toBe(8000);
    expect(output.height).toBe(6000);
    expect(
      surfaces
        .filter((canvas) => canvas !== output)
        .every((canvas) => canvas.width === 0 && canvas.height === 0),
    ).toBe(true);
    expect(
      surfaces.some((canvas) =>
        vi
          .mocked(canvas.context.fillText)
          .mock.calls.some(([text]) => text === "A"),
      ),
    ).toBe(true);
    expect(source.close).not.toHaveBeenCalled();
  });
  it("allocates only final crop-sized surfaces when cropping a large original", () => {
    const output = editor.render(source, {
      operations: [
        {
          kind: "crop",
          x: 100,
          y: 100,
          width: 40,
          height: 40,
        },
      ],
      cursor: 1,
    });
    expect(output.width).toBe(40);
    expect(output.height).toBe(40);
    expect(surfaces[0]?.context.setTransform).toHaveBeenCalledWith(
      1,
      0,
      0,
      1,
      -100,
      -100,
    );
  });
  it("caches bounded preview layers, invalidates on history changes and disposes idempotently", () => {
    const preview = editor.createPreview(source);
    const first = preview.render(history);
    expect(Math.max(first.width, first.height)).toBe(1200);
    const allocation = surfaces.length;
    const second = preview.render(history, {
      ...stroke,
      tool: "eraser",
    });
    expect(surfaces.length - allocation).toBe(3);
    const old = surfaces.slice(0, 4);
    const third = preview.render({
      ...history,
      cursor: 1,
    });
    expect(old.every((canvas) => canvas.width === 0)).toBe(true);
    preview.dispose();
    preview.dispose();
    const outputs = [
      first,
      second,
      third,
    ];
    for (const output of outputs) {
      output.width = 0;
      output.height = 0;
    }
    expect(
      surfaces.every((canvas) => canvas.width === 0 && canvas.height === 0),
    ).toBe(true);
  });
  it("releases all owned layers when a native draw fails", () => {
    const original = document.createElement.bind(document);
    let count = 0;
    vi.spyOn(document, "createElement").mockImplementation(((
      ...args: Parameters<typeof document.createElement>
    ) => {
      const canvas = original(...args) as HTMLCanvasElement;
      if (++count === 1) {
        vi.mocked(canvas.getContext).mockReturnValue(null);
      }
      return canvas;
    }) as typeof document.createElement);
    expect(() => editor.render(source, history)).toThrow(
      "Image canvas is unavailable",
    );
    expect(
      surfaces.every((canvas) => canvas.width === 0 && canvas.height === 0),
    ).toBe(true);
  });
  it("bounds export allocation before compositing a large source without upscaling small crops", () => {
    const boundedHistory: ImageEditorHistory = {
      operations: [
        {
          kind: "crop",
          x: 100,
          y: 0,
          width: 6000,
          height: 6000,
        },
      ],
      cursor: 1,
    };
    const result = editor.render(source, boundedHistory, 1024);
    expect([
      result.width,
      result.height,
    ]).toEqual([
      1024,
      1024,
    ]);
    expect(
      surfaces.every((canvas) => canvas.width <= 1024 && canvas.height <= 1024),
    ).toBe(true);
    const small = editor.render(
      source,
      {
        operations: [
          {
            kind: "crop",
            x: 0,
            y: 0,
            width: 32,
            height: 32,
          },
        ],
        cursor: 1,
      },
      1024,
    );
    expect([
      small.width,
      small.height,
    ]).toEqual([
      32,
      32,
    ]);
  });
});
