import type { ImageEditorStroke } from "~/types/media/imageEditor.js";
import type layers from "./__layers.js";

import stroke from "./__stroke.js";

/**
 * Compose cached layers and an optional in-progress stroke without changing them.
 *
 * @param source - Borrowed committed photo and annotation layers.
 * @param draft - Stroke currently being drawn, absent for export.
 * @return Owned composited canvas; the caller releases its pixel buffer.
 */
export default function (
  source: ReturnType<typeof layers>,
  draft?: ImageEditorStroke | null,
) {
  const canvas = document.createElement("canvas");
  const ink = document.createElement("canvas");
  const mask = document.createElement("canvas");
  try {
    canvas.width = source.photo.width;
    canvas.height = source.photo.height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Image canvas is unavailable");
    }
    context.drawImage(source.photo, 0, 0);
    if (draft) {
      ink.width = canvas.width;
      ink.height = canvas.height;
      mask.width = canvas.width;
      mask.height = canvas.height;
      const inkContext = ink.getContext("2d");
      const maskContext = mask.getContext("2d");
      if (!(inkContext && maskContext)) {
        throw new Error("Image annotations are unavailable");
      }
      inkContext.drawImage(source.ink, 0, 0);
      maskContext.scale(source.scale, source.scale);
      stroke(maskContext, draft);
      inkContext.globalAlpha = draft.tool === "eraser" ? 1 : draft.opacity;
      inkContext.globalCompositeOperation =
        draft.tool === "eraser" ? "destination-out" : "source-over";
      inkContext.drawImage(mask, 0, 0);
      if (draft.tool === "eraser" && source.protectedText) {
        maskContext.setTransform(1, 0, 0, 1, 0, 0);
        maskContext.globalCompositeOperation = "source-in";
        maskContext.drawImage(source.protectedText, 0, 0);
        inkContext.globalCompositeOperation = "lighter";
        inkContext.drawImage(mask, 0, 0);
      }
      context.drawImage(ink, 0, 0);
    } else {
      context.drawImage(source.ink, 0, 0);
    }
    return canvas;
  } catch (error) {
    canvas.width = 0;
    canvas.height = 0;
    throw error;
  } finally {
    ink.width = 0;
    ink.height = 0;
    mask.width = 0;
    mask.height = 0;
  }
}
