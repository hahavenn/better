import getDocumentFontSize from "./getDocumentFontSize";

/**
 * Transforms pixels to rem values
 * @param px to transform
 */
export default function (px: number) {
  return px / getDocumentFontSize();
}
