import type { ColorPickerHsv } from "~/components/ui/ColorPicker/types.js";

import toRgb from "./__toRgb.js";

/**
 * Encode HSV coordinates as a full lowercase HEX color.
 *
 * @param color - HSV coordinates.
 * @return Six hexadecimal digits with a leading hash.
 */
export default (color: ColorPickerHsv): string => {
  const rgb = toRgb(color);
  return `#${[
    rgb.red,
    rgb.green,
    rgb.blue,
  ]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
};
