/** Return document font-size in pixels */
export default function () {
  if (typeof document === "undefined") {
    return 16;
  }

  return Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
}
