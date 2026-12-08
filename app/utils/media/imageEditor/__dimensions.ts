import type {
  ImageEditorHistory,
  ImageEditorSize,
} from "~/types/media/imageEditor.js";

/**
 * Resolve dimensions at the current history position without decoding pixels.
 *
 * @param source - Intrinsic source dimensions.
 * @param history - Applied operations and redo boundary.
 * @return Dimensions after all committed transforms.
 */
export default function (
  source: ImageEditorSize,
  history: ImageEditorHistory,
): ImageEditorSize {
  let size = {
    width: source.width,
    height: source.height,
  };
  for (const operation of history.operations.slice(0, history.cursor)) {
    if (operation.kind === "crop" || operation.kind === "rotate") {
      size = {
        width: operation.width,
        height: operation.height,
      };
    }
  }
  return size;
}
