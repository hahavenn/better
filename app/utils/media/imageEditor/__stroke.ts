import type {
  ImageEditorPoint,
  ImageEditorStroke,
} from "~/types/media/imageEditor.js";

/**
 * Paint one opaque stroke mask; its caller applies opacity once per stroke.
 *
 * @param context - Annotation mask context in source-pixel coordinates.
 * @param stroke - Freehand trace or arrow, including its optional curve handle.
 */
export default function (
  context: CanvasRenderingContext2D,
  stroke: ImageEditorStroke,
) {
  const first = stroke.points[0];
  const last = stroke.points.at(-1);
  if (!(first && last)) {
    return;
  }
  context.strokeStyle = stroke.color;
  context.fillStyle = stroke.color;
  context.lineWidth = stroke.thickness;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(first.x, first.y);
  if (stroke.tool === "arrow") {
    if (stroke.control) {
      context.quadraticCurveTo(
        stroke.control.x,
        stroke.control.y,
        last.x,
        last.y,
      );
    } else {
      context.lineTo(last.x, last.y);
    }
    if (stroke.dashed) {
      context.setLineDash([
        stroke.thickness * 3,
        stroke.thickness * 2,
      ]);
    }
  } else {
    for (const point of stroke.points.slice(1)) {
      context.lineTo(point.x, point.y);
    }
  }
  context.stroke();
  context.setLineDash([]);
  if (
    stroke.points.length === 1 ||
    (Math.hypot(first.x - last.x, first.y - last.y) < 0.01 &&
      stroke.points.length === 2)
  ) {
    context.beginPath();
    context.arc(first.x, first.y, stroke.thickness / 2, 0, Math.PI * 2);
    context.fill();
  }
  if (stroke.tool !== "arrow") {
    return;
  }
  const head = (tip: ImageEditorPoint, from: ImageEditorPoint) => {
    const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
    const length = Math.max(stroke.thickness * 4, 8);
    context.beginPath();
    context.moveTo(tip.x, tip.y);
    context.lineTo(
      tip.x - length * Math.cos(angle - Math.PI / 6),
      tip.y - length * Math.sin(angle - Math.PI / 6),
    );
    context.lineTo(
      tip.x - length * Math.cos(angle + Math.PI / 6),
      tip.y - length * Math.sin(angle + Math.PI / 6),
    );
    context.closePath();
    context.fill();
  };
  head(last, stroke.control ?? first);
  if (stroke.doubleHead) {
    head(first, stroke.control ?? last);
  }
}
