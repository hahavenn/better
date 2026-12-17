import type { ImageEditorHistory } from "~/types/media/imageEditor.js";

import compose from "./__compose.js";
import layers from "./__layers.js";

/**
 * Export the original photo and annotations at native or bounded dimensions.
 *
 * @param source - Borrowed bitmap owned by the editor instance.
 * @param history - Commands at the accepted undo position.
 * @param maxSide - Optional output bound, applied before allocating layers.
 * @return Owned composited canvas, released by zeroing its dimensions.
 */
export default function (
  source: ImageBitmap,
  history: ImageEditorHistory,
  maxSide?: number,
) {
  const rendered = layers(source, history, maxSide);
  try {
    return compose(rendered);
  } finally {
    rendered.dispose();
  }
}
