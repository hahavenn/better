import type { ImageEditorHistory } from "~/types/media/imageEditor.js";

import compose from "./__compose.js";
import layers from "./__layers.js";

/**
 * Export a native-resolution photo directly from the original bitmap.
 *
 * @param source - Borrowed bitmap owned by the editor instance.
 * @param history - Commands at the accepted undo position.
 * @return Owned composited canvas, released by zeroing its dimensions.
 */
export default function (source: ImageBitmap, history: ImageEditorHistory) {
  const rendered = layers(source, history);
  try {
    return compose(rendered);
  } finally {
    rendered.dispose();
  }
}
