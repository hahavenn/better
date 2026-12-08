import type { ImageEditorText } from "~/types/media/imageEditor.js";

import IMAGE_EDITOR_TEXT from "~/constants/imageEditorText.js";

/**
 * Paint one accepted text block using its frozen wrapping and native geometry.
 *
 * @param context - Borrowed annotation context with its image transform set.
 * @param text - Immutable text command at its original history position.
 */
export default function (
  context: CanvasRenderingContext2D,
  text: ImageEditorText,
) {
  context.save();
  try {
    context.beginPath();
    context.rect(text.x, text.y, text.width, text.height);
    context.clip();
    if (text.background) {
      context.globalAlpha = text.background.opacity;
      context.fillStyle = text.background.color;
      context.fillRect(text.x, text.y, text.width, text.height);
    }
    context.globalAlpha = text.opacity;
    context.fillStyle = text.color;
    context.font = `${text.fontSize}px ${IMAGE_EDITOR_TEXT.fontFamily}`;
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    const padding = text.fontSize * IMAGE_EDITOR_TEXT.padding;
    const lineHeight = text.fontSize * IMAGE_EDITOR_TEXT.lineHeight;
    const metrics = context.measureText("Mg");
    const ascent = Number.isFinite(metrics.fontBoundingBoxAscent)
      ? metrics.fontBoundingBoxAscent
      : text.fontSize * 0.8;
    const descent = Number.isFinite(metrics.fontBoundingBoxDescent)
      ? metrics.fontBoundingBoxDescent
      : text.fontSize * 0.2;
    const baseline = (lineHeight - ascent - descent) / 2 + ascent;
    for (const [index, line] of text.lines.entries()) {
      context.fillText(
        line,
        text.x + padding,
        text.y + padding + index * lineHeight + baseline,
      );
    }
  } finally {
    context.restore();
  }
}
