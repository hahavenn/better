import type { ImageEditorSize } from "~/types/media/imageEditor.js";

/**
 * Find the largest centered crop of the original aspect inside a rotated image.
 *
 * @param size - Pixel dimensions before rotation.
 * @param angle - Clockwise degrees, without upscaling source pixels.
 * @param preserveAspect - Keep the original aspect at right angles too;
 * otherwise quarter turns exchange width and height without cropping.
 * @return Integer dimensions inside the source; zero signals that no
 * pixel-sized crop fits at this angle.
 */
export default function (
  size: ImageEditorSize,
  angle: number,
  preserveAspect = false,
): ImageEditorSize {
  const radians = (angle * Math.PI) / 180;
  const cosine = Math.abs(Math.cos(radians));
  const sine = Math.abs(Math.sin(radians));
  if (sine < 1e-10) {
    return {
      width: size.width,
      height: size.height,
    };
  }
  if (cosine < 1e-10) {
    if (preserveAspect) {
      const factor = Math.min(
        size.width / size.height,
        size.height / size.width,
      );
      return {
        width: Math.floor(size.width * factor),
        height: Math.floor(size.height * factor),
      };
    }
    return {
      width: size.height,
      height: size.width,
    };
  }
  const factor = Math.min(
    size.width / (cosine * size.width + sine * size.height),
    size.height / (sine * size.width + cosine * size.height),
  );
  return {
    width: Math.floor(size.width * factor),
    height: Math.floor(size.height * factor),
  };
}
