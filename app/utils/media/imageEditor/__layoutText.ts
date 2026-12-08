import IMAGE_EDITOR_TEXT from "~/constants/imageEditorText.js";

/**
 * Wrap plain text within a frame using the same font as preview and export.
 *
 * @description
 * Explicit newlines remain intact. Long words break at grapheme boundaries
 * when supported, preserving emoji and combining characters. Trailing spaces
 * hang at line endings as they do in a native pre-wrap textarea.
 *
 * @param context - Borrowed, instance-owned text measurement context.
 * @param value - Unformatted text from the current input.
 * @param width - Frame width in native image pixels, including padding.
 * @param fontSize - Current font size in native image pixels.
 * @return Visual lines to freeze when the user scales or accepts the frame.
 */
export default function (
  context: CanvasRenderingContext2D,
  value: string,
  width: number,
  fontSize: number,
): string[] {
  context.font = `${fontSize}px ${IMAGE_EDITOR_TEXT.fontFamily}`;
  const available = Math.max(
    0,
    width - fontSize * IMAGE_EDITOR_TEXT.padding * 2,
  );
  const segmenter =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, {
          granularity: "grapheme",
        })
      : null;
  const lines: string[] = [];
  for (const paragraph of value.replace(/\r\n?/g, "\n").split("\n")) {
    let line = "";
    for (const word of paragraph.match(/\S+\s*|\s+/gu) ?? []) {
      if (context.measureText((line + word).trimEnd()).width <= available) {
        line += word;
        continue;
      }
      if (line) {
        lines.push(line.trimEnd());
        line = "";
      }
      const characters = segmenter
        ? Array.from(segmenter.segment(word), (part) => part.segment)
        : Array.from(word);
      for (const character of characters) {
        if (
          line &&
          context.measureText((line + character).trimEnd()).width > available
        ) {
          lines.push(line.trimEnd());
          line = "";
        }
        line += character;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}
