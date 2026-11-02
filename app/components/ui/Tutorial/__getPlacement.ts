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
 * @param viewport - Layout viewport size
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
  const orderedPlacements = [
    preferred,
    ...PLACEMENTS.filter((candidate) => candidate !== preferred),
  ];

  const fittingPlacement = orderedPlacements.find((candidate) => {
    const coordinates = __coordinates(candidate, target, tooltip, gap);
    return (
      coordinates.left >= gap &&
      coordinates.top >= gap &&
      coordinates.left + tooltip.width <= viewport.width - gap &&
      coordinates.top + tooltip.height <= viewport.height - gap
    );
  });

  const availableSpace: Record<UiTutorialPlacement, number> = {
    bottom: viewport.height - target.bottom,
    left: target.left,
    right: viewport.width - target.right,
    top: target.top,
  };
  const selectedPlacement =
    fittingPlacement ??
    orderedPlacements.toSorted(
      (first, second) => availableSpace[second] - availableSpace[first],
    )[0] ??
    preferred;
  const coordinates = __coordinates(selectedPlacement, target, tooltip, gap);

  return {
    left: __clamp(coordinates.left, gap, viewport.width - tooltip.width - gap),
    placement: selectedPlacement,
    top: __clamp(coordinates.top, gap, viewport.height - tooltip.height - gap),
  };
}
