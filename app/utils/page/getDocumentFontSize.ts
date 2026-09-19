/** Return document font-size in pixels */
export default function () {
  return document
    ? Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize.replaceAll(
          /[^0-9]/g,
          "",
        ),
      )
    : 16;
}
