import { describe, expect, it } from "vitest";

import color from "~~/app/utils/color/picker/index.js";

describe("color conversions", () => {
  it.each([
    [
      "#000",
      "#000000",
    ],
    [
      "#fff",
      "#ffffff",
    ],
    [
      " AbC ",
      "#aabbcc",
    ],
    [
      "#ef4444",
      "#ef4444",
    ],
    [
      "00ff00",
      "#00ff00",
    ],
    [
      "#0000ff",
      "#0000ff",
    ],
  ])("round trips %s through HSV", (input, output) => {
    const hsv = color.fromHex(input);
    expect(hsv).not.toBeNull();
    if (hsv) {
      expect(color.toHex(hsv)).toBe(output);
    }
  });
  it.each([
    "",
    "#",
    "#1234",
    "#12345678",
    "#gg0000",
    "rgb(0,0,0)",
    "##fff",
  ])("rejects invalid HEX %s", (input) => {
    expect(color.fromHex(input)).toBeNull();
  });
  it.each([
    [
      0,
      {
        red: 255,
        green: 0,
        blue: 0,
      },
    ],
    [
      60,
      {
        red: 255,
        green: 255,
        blue: 0,
      },
    ],
    [
      120,
      {
        red: 0,
        green: 255,
        blue: 0,
      },
    ],
    [
      180,
      {
        red: 0,
        green: 255,
        blue: 255,
      },
    ],
    [
      240,
      {
        red: 0,
        green: 0,
        blue: 255,
      },
    ],
    [
      300,
      {
        red: 255,
        green: 0,
        blue: 255,
      },
    ],
    [
      360,
      {
        red: 255,
        green: 0,
        blue: 0,
      },
    ],
    [
      -120,
      {
        red: 0,
        green: 0,
        blue: 255,
      },
    ],
  ])("converts hue %s to RGB", (hue, expected) => {
    expect(
      color.toRgb({
        hue,
        saturation: 100,
        value: 100,
      }),
    ).toEqual(expected);
  });
  it.each([
    {
      hue: 0,
      saturation: 0,
      lightness: 0,
    },
    {
      hue: 120,
      saturation: 0,
      lightness: 100,
    },
    {
      hue: 210,
      saturation: 75,
      lightness: 30,
    },
    {
      hue: 350,
      saturation: 100,
      lightness: 50,
    },
  ])("converts HSL without losing hue or lightness: %j", (input) => {
    const result = color.toHsl(color.fromHsl(input));
    expect(result.hue).toBe(input.hue);
    expect(result.lightness).toBeCloseTo(input.lightness);
    expect(result.saturation).toBeCloseTo(
      input.lightness === 100 ? 0 : input.saturation,
    );
  });
  it("encodes achromatic colors with padded channels", () => {
    expect(
      color.toHex({
        hue: 280,
        saturation: 0,
        value: 50,
      }),
    ).toBe("#808080");
    expect(
      color.toHex({
        hue: 100,
        saturation: 100,
        value: 0,
      }),
    ).toBe("#000000");
  });
});
