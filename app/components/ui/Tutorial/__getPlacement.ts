import type { UiTutorialPlacement } from "./types.js";

type Rect = {
  bottom: number;
  height: number;
  left: number;
  right: number;
  top: number;
  width: number;
};

type Viewport = {
  height: number;
  width: number;
  left?: number;
  top?: number;
};

export type TutorialPlacementResult = {
  left: number;
  placement: UiTutorialPlacement;
  top: number;
};

const PLACEMENTS: readonly UiTutorialPlacement[] = [
  "bottom",
  "right",
  "top",
  "left",
];

function __clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function __coordinates(
  placement: UiTutorialPlacement,
  target: Rect,
  tooltip: Pick<Rect, "height" | "width">,
  gap: number,
) {
  switch (placement) {
    case "top": {
      return {
        left: target.left + (target.width - tooltip.width) / 2,
        top: target.top - tooltip.height - gap,
      };
    }
    case "right": {
      return {
        left: target.right + gap,
        top: target.top + (target.height - tooltip.height) / 2,
      };
    }
    case "left": {
      return {
        left: target.left - tooltip.width - gap,
        top: target.top + (target.height - tooltip.height) / 2,
      };
    }
    default: {
      return {
        left: target.left + (target.width - tooltip.width) / 2,
        top: target.bottom + gap,
      };
    }
  }
}

/**
 * Place a tutorial tooltip near its target and keep it inside the viewport
 *
 * @param target - Current target rectangle
 * @param tooltip - Measured tooltip size
 * @param viewport - Visible viewport size and optional layout-relative offsets
 * @param preferred - Consumer-preferred side
 * @param gap - Minimum target/viewport spacing in pixels
 * @return Selected side and clamped fixed coordinates
 */
export default function (
  target: Rect,
  tooltip: Pick<Rect, "height" | "width">,
  viewport: Viewport,
  preferred: UiTutorialPlacement,
  gap: number,
): TutorialPlacementResult {
  const left = viewport.left ?? 0;
  const top = viewport.top ?? 0;
  const right = left + viewport.width;
  const bottom = top + viewport.height;
  const orderedPlacements = [
    preferred,
    ...PLACEMENTS.filter((candidate) => candidate !== preferred),
  ];

  const fittingPlacement = orderedPlacements.find((candidate) => {
    const coordinates = __coordinates(candidate, target, tooltip, gap);
    return (
      coordinates.left >= left + gap &&
      coordinates.top >= top + gap &&
      coordinates.left + tooltip.width <= right - gap &&
      coordinates.top + tooltip.height <= bottom - gap
    );
  });

  const availableSpace: Record<UiTutorialPlacement, number> = {
    bottom: bottom - target.bottom,
    left: target.left - left,
    right: right - target.right,
    top: target.top - top,
  };
  const selectedPlacement =
    fittingPlacement ??
    orderedPlacements.toSorted(
      (first, second) => availableSpace[second] - availableSpace[first],
    )[0] ??
    preferred;
  const coordinates = __coordinates(selectedPlacement, target, tooltip, gap);

  return {
    left: __clamp(coordinates.left, left + gap, right - tooltip.width - gap),
    placement: selectedPlacement,
    top: __clamp(coordinates.top, top + gap, bottom - tooltip.height - gap),
  };
}
