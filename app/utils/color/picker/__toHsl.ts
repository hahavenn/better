import type {
  ColorPickerHsl,
  ColorPickerHsv,
} from "~/components/ui/ColorPicker/types.js";

/**
 * Convert HSV coordinates without quantizing through RGB.
 *
 * @param color - HSV coordinates.
 * @return HSL coordinates with percentage saturation and lightness.
 */
export default (color: ColorPickerHsv): ColorPickerHsl => {
  const value = color.value / 100;
  const lightness = value * (1 - color.saturation / 200);
  return {
    hue: color.hue,
    saturation:
      lightness === 0 || lightness === 1
        ? 0
        : ((value - lightness) / Math.min(lightness, 1 - lightness)) * 100,
    lightness: lightness * 100,
  };
};
