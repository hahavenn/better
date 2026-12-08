import type {
  ColorPickerHsl,
  ColorPickerHsv,
} from "~/components/ui/ColorPicker/types.js";

/**
 * Convert HSL input coordinates to the square's HSV coordinates.
 *
 * @param color - Hue in degrees and percentage saturation and lightness.
 * @return HSV coordinates without RGB rounding.
 */
export default (color: ColorPickerHsl): ColorPickerHsv => {
  const lightness = color.lightness / 100;
  const value =
    lightness + (color.saturation / 100) * Math.min(lightness, 1 - lightness);
  return {
    hue: color.hue,
    saturation: value ? 200 * (1 - lightness / value) : 0,
    value: value * 100,
  };
};
