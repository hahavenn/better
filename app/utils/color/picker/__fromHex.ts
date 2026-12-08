import type { ColorPickerHsv } from "~/components/ui/ColorPicker/types.js";

const HEX_COLOR = /^(?:[\da-f]{3}|[\da-f]{6})$/i;

/**
 * Decode a short or full hexadecimal sRGB color.
 *
 * @param value - Three or six hexadecimal digits, optionally prefixed by a hash.
 * @return HSV coordinates, or null for an invalid color.
 */
export default (value: string): ColorPickerHsv | null => {
  const trimmed = value.trim();
  const digits = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
  if (!HEX_COLOR.test(digits)) {
    return null;
  }
  const full =
    digits.length === 3
      ? [
          ...digits,
        ]
          .map((digit) => digit.repeat(2))
          .join("")
      : digits;
  const red = Number.parseInt(full.slice(0, 2), 16) / 255;
  const green = Number.parseInt(full.slice(2, 4), 16) / 255;
  const blue = Number.parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  let hue = 0;
  if (delta) {
    hue =
      max === red
        ? ((green - blue) / delta) % 6
        : max === green
          ? (blue - red) / delta + 2
          : (red - green) / delta + 4;
  }
  return {
    hue: (hue * 60 + 360) % 360,
    saturation: max ? (delta / max) * 100 : 0,
    value: max * 100,
  };
};
