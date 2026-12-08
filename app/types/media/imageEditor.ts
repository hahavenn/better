/**
 * Locate annotation points and crop origins independently of workspace zoom.
 *
 * @description
 * Coordinates use native pixels of the image at the operation's history
 * position, with the origin at its top-left, x rightward and y downward.
 * Earlier crops and rotations therefore change the coordinate space.
 */
export type ImageEditorPoint = {
  x: number;

  y: number;
};

/**
 * Carry image dimensions through geometry calculations and rendering.
 *
 * @description
 * Width and height use native pixels, never CSS or zoomed preview dimensions.
 * A geometry calculation may return zero when no valid crop fits.
 */
export type ImageEditorSize = {
  width: number;

  height: number;
};

/**
 * Identify the image region retained by a crop without resizing its pixels.
 *
 * @description
 * Combines the top-left origin and dimensions in the current image's native
 * coordinate space so the same crop can be replayed for preview and export.
 */
export type ImageEditorRect = ImageEditorPoint & ImageEditorSize;

/**
 * Select how pointer input interacts with the editor workspace.
 *
 * @description
 * Drawing tools create strokes, text accepts one pending text frame, crop
 * changes image geometry, and pan only moves the viewport without producing
 * an image operation or history entry.
 */
export type ImageEditorTool =
  | "brush"
  | "marker"
  | "eraser"
  | "arrow"
  | "text"
  | "crop"
  | "pan";

/**
 * Preserve one drawing or erasing action for replay at any preview scale.
 *
 * @description
 * Point and style data avoid storing a raster snapshot for every action.
 * Strokes affect a separate annotation layer, so erasing never removes photo
 * pixels. Coordinates and thickness use the image's native pixels at the
 * time the stroke was created.
 */
export type ImageEditorStroke = {
  kind: "stroke";

  tool: "brush" | "marker" | "eraser" | "arrow";

  /**
   * @description Ordered freehand trace; arrows use the first and last points.
   */
  points: ImageEditorPoint[];

  /**
   * @description Quadratic Bezier control point; null for straight arrows
   * and freehand strokes.
   */
  control: ImageEditorPoint | null;

  /**
   * @description Stroke color as a six-digit HEX value; ignored by the eraser.
   */
  color: string;

  /**
   * @description Alpha from 0 to 1, applied once per stroke to avoid darkening
   * self-intersections. The eraser always removes annotations fully.
   */
  opacity: number;

  /**
   * @description Line width or eraser diameter in native image pixels.
   */
  thickness: number;

  /**
   * @description Use a dashed arrow shaft with solid heads; ignored otherwise.
   */
  dashed: boolean;

  /**
   * @description Add an arrowhead at the start as well as the end; ignored
   * for other drawing tools.
   */
  doubleHead: boolean;
};

/**
 * Replay an accepted text block without retaining an editable text object.
 *
 * @description
 * Lines already contain the accepted wrapping. Geometry and font size use
 * native image pixels; resizing the pending frame scales both proportionally.
 * Text and its optional full-frame background are protected from the eraser.
 * Undo/redo treats the entire block as one operation.
 */
export type ImageEditorText = ImageEditorRect & {
  kind: "text";

  /**
   * @description Fixed visual lines, including explicit empty lines.
   */
  lines: string[];

  /**
   * @description Font size in native pixels, independent of workspace zoom.
   */
  fontSize: number;

  /**
   * @description Text color as a six-digit HEX value.
   */
  color: string;

  /**
   * @description Text alpha from zero to one, independent of background alpha.
   */
  opacity: number;

  /**
   * @description Optional fill for the whole frame, including its padding.
   */
  background: {
    /**
     * @description Frame fill as a six-digit HEX value.
     */
    color: string;

    /**
     * @description Frame fill alpha from zero to one.
     */
    opacity: number;
  } | null;
};

/**
 * Replay image changes in order for rendering and shared undo/redo.
 *
 * @description
 * Crops retain the specified region of the current image. Rotations carry
 * their resulting dimensions so the output stays inside the rotated photo
 * without empty corners or upscaling. Transforms affect both the photo and
 * preceding annotations; later strokes use the transformed coordinate space.
 */
export type ImageEditorOperation =
  | ImageEditorStroke
  | ImageEditorText
  | ({
      kind: "crop";
    } & ImageEditorRect)
  | ({
      kind: "rotate";

      /**
       * @description Clockwise rotation in degrees around the image center.
       */
      angle: number;
    } & ImageEditorSize)
  | {
      kind: "flip";

      /**
       * @description Horizontal mirrors left/right; vertical mirrors top/bottom.
       */
      axis: "horizontal" | "vertical";
    };

/**
 * Keep edits reversible when returning from the preview to the editor.
 *
 * @description
 * The preview owns this local history until final sending or saving. Rendering
 * replays its applied prefix from the original image; it is not persisted to
 * the server with the flattened result.
 */
export type ImageEditorHistory = {
  /**
   * @description All commands, including the unapplied redo suffix. Adding an
   * action after undo discards that suffix.
   */
  operations: ImageEditorOperation[];

  /**
   * @description Number of applied commands, from 0 to operations.length.
   * Undo/redo moves this boundary; restoring the original sets it to zero.
   */
  cursor: number;
};

/**
 * Return an applied edit for inspection before the caller sends or saves it.
 *
 * @description
 * The file updates the carousel preview while history allows reopening the
 * original editing session instead of drawing over the flattened result.
 */
export type ImageEditorResult = {
  /**
   * @description Flattened PNG for changed images, or the original file bytes
   * when restoring the unedited image.
   */
  file: File;

  /**
   * @description Reversible operations tied to the session's original source.
   */
  history: ImageEditorHistory;
};
