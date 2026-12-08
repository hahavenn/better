import type {
  ColorPickerHsv,
  ColorPickerRgb,
} from "~/components/ui/ColorPicker/types.js";

/**
 * Convert HSV coordinates to integer sRGB channels.
 *
 * @param color - HSV color with percentage saturation and brightness.
 * @return Integer red, green and blue channels.
 */
export default (color: ColorPickerHsv): ColorPickerRgb => {
  const hue = (((color.hue % 360) + 360) % 360) / 60;
  const chroma = (color.value / 100) * (color.saturation / 100);
  const intermediate = chroma * (1 - Math.abs((hue % 2) - 1));
  const offset = color.value / 100 - chroma;
  const red =
    hue < 1 || hue >= 5 ? chroma : hue < 2 || hue >= 4 ? intermediate : 0;
  const green = hue >= 1 && hue < 3 ? chroma : hue < 4 ? intermediate : 0;
  const blue = hue >= 3 && hue < 5 ? chroma : hue >= 2 ? intermediate : 0;
  return {
    red: Math.round((red + offset) * 255),
    green: Math.round((green + offset) * 255),
    blue: Math.round((blue + offset) * 255),
  };
};
