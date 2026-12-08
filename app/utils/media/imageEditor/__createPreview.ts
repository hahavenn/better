import type {
  ImageEditorHistory,
  ImageEditorStroke,
} from "~/types/media/imageEditor.js";

import compose from "./__compose.js";
import layers from "./__layers.js";

/**
 * Cache one bounded set of preview layers per editor instance.
 *
 * @description
 * Pointer moves redraw only the pending stroke over committed layers; an
 * optional protected-text surface keeps eraser previews independent of history
 * length. A history change releases previous layers, and the caller disposes the cache
 * before closing its bitmap on editor unmount. No cache crosses sessions.
 *
 * @param source - Borrowed bitmap with the same lifetime as this preview owner.
 * @return Preview rendering and explicit cache disposal operations.
 */
export default function (source: ImageBitmap) {
  let cached: ReturnType<typeof layers> | null = null;
  let previous: ImageEditorHistory | null = null;
  const dispose = () => {
    cached?.dispose();
    cached = null;
    previous = null;
  };
  const render = (
    history: ImageEditorHistory,
    draft?: ImageEditorStroke | null,
  ) => {
    if (!cached || previous !== history) {
      dispose();
      cached = layers(source, history, 1200);
      previous = history;
    }
    return compose(cached, draft);
  };
  return {
    render,
    dispose,
  };
}
