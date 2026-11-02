import { describe, expect, it } from "vitest";

import getPlacement from "~~/app/components/ui/Tutorial/__getPlacement.js";

const TARGET = {
  bottom: 140,
  height: 40,
  left: 100,
  right: 180,
  top: 100,
  width: 80,
};
const TOOLTIP = {
  height: 60,
  width: 120,
};
const VIEWPORT = {
  height: 400,
  width: 500,
};

describe("tutorial getPlacement", () => {
  it("uses the preferred placement when it fits", () => {
    expect(getPlacement(TARGET, TOOLTIP, VIEWPORT, "right", 12)).toEqual({
      left: 192,
      placement: "right",
      top: 90,
    });
  });

  it("selects another fitting side when the preferred side overflows", () => {
    expect(
      getPlacement(
        {
          ...TARGET,
          bottom: 390,
          top: 350,
        },
        TOOLTIP,
        VIEWPORT,
        "bottom",
        12,
      ),
    ).toEqual({
      left: 80,
      placement: "top",
      top: 278,
    });
  });

  it("clamps an oversized tooltip to the viewport gap", () => {
    expect(
      getPlacement(
        TARGET,
        {
          height: 500,
          width: 600,
        },
        VIEWPORT,
        "bottom",
        12,
      ),
    ).toEqual({
      left: 12,
      placement: "right",
      top: 12,
    });
  });
});
