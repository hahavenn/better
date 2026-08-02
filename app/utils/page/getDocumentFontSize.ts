/** Return document font-size in pixels */
export default function () {
  return Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize.replaceAll(
      /[^0-9]/g,
      "",
    ),
  );
}
