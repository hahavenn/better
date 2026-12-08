/**
 * Native image geometry and text layout.
 *
 * @module-tag files
 */
import { describe, expect, it } from "vitest";

import type { ImageEditorHistory } from "~~/app/types/media/imageEditor.js";

import transforms from "~~/app/utils/media/imageEditor/__transforms.js";
import editor from "~~/app/utils/media/imageEditor/index.js";

const size = {
  width: 1000,
  height: 600,
};
describe("image geometry", () => {
  it("uses only accepted history and leaves the source untouched", () => {
    const history: ImageEditorHistory = {
      operations: [
        {
          kind: "crop",
          x: 20,
          y: 30,
          width: 900,
          height: 500,
        },
        {
          kind: "rotate",
          angle: 90,
          width: 500,
          height: 900,
        },
      ],
      cursor: 1,
    };
    expect(editor.dimensions(size, history)).toEqual({
      width: 900,
      height: 500,
    });
    expect(size).toEqual({
      width: 1000,
      height: 600,
    });
    expect(transforms(size, history).photo).toMatchObject({
      a: 1,
      d: 1,
      e: -20,
      f: -30,
    });
    expect(
      editor.dimensions(size, {
        ...history,
        cursor: 0,
      }),
    ).toEqual(size);
  });
  it("maps photo and annotations through subsequent transforms only", () => {
    const result = transforms(size, {
      operations: [
        {
          kind: "crop",
          x: 100,
          y: 50,
          width: 800,
          height: 500,
        },
        {
          kind: "flip",
          axis: "horizontal",
        },
        {
          kind: "crop",
          x: 20,
          y: 10,
          width: 300,
          height: 200,
        },
      ],
      cursor: 3,
    });
    expect(result.size).toEqual({
      width: 300,
      height: 200,
    });
    expect(result.photo).toEqual({
      a: -1,
      b: 0,
      c: 0,
      d: 1,
      e: 880,
      f: -60,
    });
    expect(result.annotations[1]).toEqual({
      a: 1,
      b: 0,
      c: 0,
      d: 1,
      e: -20,
      f: -10,
    });
  });
  it("quarter turns exchange dimensions while slider rotation preserves aspect", () => {
    expect(editor.rotationSize(size, 90)).toEqual({
      width: 600,
      height: 1000,
    });
    expect(editor.rotationSize(size, -90)).toEqual({
      width: 600,
      height: 1000,
    });
    expect(editor.rotationSize(size, 180, true)).toEqual(size);
    expect(editor.rotationSize(size, 90, true)).toEqual({
      width: 600,
      height: 360,
    });
    expect(
      editor.rotationSize(
        {
          width: 1000,
          height: 1000,
        },
        45,
        true,
      ),
    ).toEqual({
      width: 707,
      height: 707,
    });
  });
  it.each([
    -180,
    -135,
    -90,
    -45,
    -1,
    0,
    1,
    45,
    90,
    135,
    180,
  ])(
    "keeps the crop inside the original at %s degrees without upscale",
    (angle) => {
      const crop = editor.rotationSize(size, angle, true);
      const r = (angle * Math.PI) / 180;
      const c = Math.abs(Math.cos(r));
      const s = Math.abs(Math.sin(r));
      expect(crop.width * c + crop.height * s).toBeLessThanOrEqual(
        size.width + 1e-8,
      );
      expect(crop.width * s + crop.height * c).toBeLessThanOrEqual(
        size.height + 1e-8,
      );
      expect(crop.width).toBeLessThanOrEqual(size.width);
      expect(crop.height).toBeLessThanOrEqual(size.height);
      expect(editor.rotationSize(size, -angle, true)).toEqual(crop);
    },
  );
  it("reports a crop too small to contain one pixel", () => {
    expect(
      editor.rotationSize(
        {
          width: 1,
          height: 1,
        },
        45,
        true,
      ),
    ).toEqual({
      width: 0,
      height: 0,
    });
  });
});
describe("text wrapping", () => {
  const context = {
    font: "",
    measureText: (text: string) => ({
      width: Array.from(new Intl.Segmenter().segment(text)).length * 10,
    }),
  } as CanvasRenderingContext2D;
  it("preserves manual empty lines and normalizes CRLF", () => {
    expect(editor.layoutText(context, "a\r\n\r\nb", 100, 10)).toEqual([
      "a",
      "",
      "b",
    ]);
  });
  it("wraps words at available width after padding", () => {
    expect(editor.layoutText(context, "ab cd ef", 55, 10)).toEqual([
      "ab cd",
      "ef",
    ]);
  });
  it("keeps combining characters and emoji intact when breaking long words", () => {
    expect(editor.layoutText(context, "👩‍💻áb", 15, 10)).toEqual([
      "👩‍💻",
      "á",
      "b",
    ]);
  });
  it("still emits text for a zero-width frame and an empty value", () => {
    expect(editor.layoutText(context, "ab", 0, 10)).toEqual([
      "a",
      "b",
    ]);
    expect(editor.layoutText(context, "", 0, 10)).toEqual([
      "",
    ]);
  });
});
