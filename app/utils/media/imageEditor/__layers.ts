import type { ImageEditorHistory } from "~/types/media/imageEditor.js";

import stroke from "./__stroke.js";
import text from "./__text.js";
import transforms from "./__transforms.js";

/**
 * Render photo and annotations independently in the final coordinate space.
 *
 * @description
 * Text also updates a protected annotation surface. Erasing interpolates the
 * current annotations toward that surface only inside its mask, preserving
 * text while removing earlier ink above or below it. This keeps chronological
 * stacking and permits the same bounded operation for pending eraser previews.
 *
 * @param source - Borrowed source bitmap.
 * @param history - Committed transformations and annotations.
 * @param maxSide - Optional preview raster bound.
 * @return Owned layers and an idempotent release operation.
 */
export default function (
  source: ImageBitmap,
  history: ImageEditorHistory,
  maxSide?: number,
) {
  const geometry = transforms(source, history);
  const size = geometry.size;
  const scale = maxSide
    ? Math.min(1, maxSide / Math.max(size.width, size.height))
    : 1;
  const surfaces = new Set<HTMLCanvasElement>();
  const dispose = () => {
    for (const surface of surfaces) {
      surface.width = 0;
      surface.height = 0;
    }
    surfaces.clear();
  };
  const make = () => {
    const canvas = document.createElement("canvas");
    surfaces.add(canvas);
    canvas.width = Math.max(1, Math.floor(size.width * scale));
    canvas.height = Math.max(1, Math.floor(size.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Image canvas is unavailable");
    }
    return {
      canvas,
      context,
    };
  };
  try {
    const photo = make();
    const ink = make();
    const mask = make();
    const commands = history.operations.slice(0, history.cursor);
    const protectedText = commands.some((command) => command.kind === "text")
      ? make()
      : null;
    const matrix = geometry.photo;
    photo.context.setTransform(
      scale * matrix.a,
      scale * matrix.b,
      scale * matrix.c,
      scale * matrix.d,
      scale * matrix.e,
      scale * matrix.f,
    );
    photo.context.drawImage(source, 0, 0);
    for (const [index, command] of commands.entries()) {
      if (command.kind !== "stroke" && command.kind !== "text") {
        continue;
      }
      const transform = geometry.annotations[index];
      if (!transform) {
        continue;
      }
      mask.context.setTransform(1, 0, 0, 1, 0, 0);
      mask.context.clearRect(0, 0, mask.canvas.width, mask.canvas.height);
      mask.context.setTransform(
        scale * transform.a,
        scale * transform.b,
        scale * transform.c,
        scale * transform.d,
        scale * transform.e,
        scale * transform.f,
      );
      if (command.kind === "text") {
        text(mask.context, command);
        protectedText?.context.drawImage(mask.canvas, 0, 0);
      } else {
        stroke(mask.context, command);
      }
      const erasing = command.kind === "stroke" && command.tool === "eraser";
      ink.context.globalAlpha =
        command.kind === "text" || erasing ? 1 : command.opacity;
      ink.context.globalCompositeOperation = erasing
        ? "destination-out"
        : "source-over";
      ink.context.drawImage(mask.canvas, 0, 0);
      if (erasing && protectedText) {
        mask.context.setTransform(1, 0, 0, 1, 0, 0);
        mask.context.globalCompositeOperation = "source-in";
        mask.context.drawImage(protectedText.canvas, 0, 0);
        mask.context.globalCompositeOperation = "source-over";
        ink.context.globalCompositeOperation = "lighter";
        ink.context.drawImage(mask.canvas, 0, 0);
      }
    }
    mask.canvas.width = 0;
    mask.canvas.height = 0;
    surfaces.delete(mask.canvas);
    return {
      photo: photo.canvas,
      ink: ink.canvas,
      protectedText: protectedText?.canvas ?? null,
      scale,
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
