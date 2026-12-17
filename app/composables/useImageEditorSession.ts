import {
  computed,
  nextTick,
  onMounted,
  onScopeDispose,
  ref,
  shallowRef,
  watch,
} from "vue";

import type { UiColorPickerValue } from "~/components/ui/ColorPicker/types.js";
import type {
  UiImageEditorError,
  UiImageEditorProps,
  UiImageEditorSessionOptions,
} from "~/components/ui/ImageEditor/types.js";
import type {
  ImageEditorHistory,
  ImageEditorOperation,
  ImageEditorRect,
  ImageEditorStroke,
  ImageEditorText,
  ImageEditorTool,
} from "~/types/media/imageEditor.js";

import imageEditor from "~/utils/media/imageEditor/index.js";

const MAX_HISTORY = 200;
const FILE_EXTENSION = /\.[^.]+$/;

/**
 * Own one photo's accepted history and unconfirmed tool edits.
 *
 * @description
 * DOM controls may disappear while the close confirmation is shown. This scope
 * retains edits and the source until the editor itself is disposed. Physical
 * input is delegated to the workspace before history or tool transitions.
 *
 * @param props - Source and initial history for this opening.
 * @param options - Translation, result handlers and the current input owner.
 * @return Reactive editor state and semantic editing operations.
 */
export default function (
  props: UiImageEditorProps,
  options: UiImageEditorSessionOptions,
) {
  const history = shallowRef<ImageEditorHistory>(
    props.history
      ? structuredClone(props.history)
      : {
          operations: [],
          cursor: 0,
        },
  );

  const baseline = JSON.stringify(history.value);

  const confirmedHistory = shallowRef(history.value);

  const bitmap = shallowRef<ImageBitmap | null>(null);

  const controller = new AbortController();

  const loading = shallowRef(true);

  const busy = shallowRef(false);

  const error = shallowRef("");

  const confirmation = shallowRef<"close" | null>(null);

  const toolSettingsOpen = shallowRef(false);

  const transformSettingsOpen = shallowRef(false);

  const requiredAspectRatio =
    Number.isFinite(props.requiredAspectRatio) &&
    (props.requiredAspectRatio ?? 0) > 0
      ? props.requiredAspectRatio
      : undefined;
  const lockedRatio = Boolean(requiredAspectRatio);
  const defaultRatio = requiredAspectRatio
    ? String(requiredAspectRatio)
    : "free";
  const previewRadius = Math.min(0.5, Math.max(0, props.previewRadius ?? 0));
  const tool = shallowRef<ImageEditorTool>(props.initialTool ?? "pan");

  const drawingThickness = shallowRef(8);

  const eraserThickness = shallowRef(8);

  const thickness = computed({
    get: () =>
      tool.value === "eraser" ? eraserThickness.value : drawingThickness.value,
    set: (value: number) => {
      if (tool.value === "eraser") {
        eraserThickness.value = value;
      } else {
        drawingThickness.value = value;
      }
    },
  });

  const opacity = shallowRef(100);

  const color = shallowRef("#ef4444");

  const curved = shallowRef(false);

  const doubleHead = shallowRef(false);

  const dashed = shallowRef(false);

  const draft = shallowRef<ImageEditorStroke | null>(null);

  const textDraft = shallowRef<ImageEditorText | null>(null);

  const textValue = shallowRef("");

  watch(
    textDraft,
    (frame) => {
      if (!frame) {
        textValue.value = "";
      }
    },
    {
      flush: "sync",
    },
  );

  const textColor = shallowRef<UiColorPickerValue>({
    hex: "#ef4444",
    opacity: 100,
  });

  const textBackground = shallowRef<UiColorPickerValue>({
    hex: "#ffffff",
    opacity: 100,
  });

  const textBackgroundEnabled = shallowRef(false);

  const angle = shallowRef(0);

  const ratio = shallowRef(defaultRatio);

  const crop = ref<ImageEditorRect>({
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  });

  const angleInput = shallowRef(String(angle.value));

  const cropInputs = ref({
    x: String(crop.value.x),
    y: String(crop.value.y),
    width: String(crop.value.width),
    height: String(crop.value.height),
  });

  const size = computed(() =>
    imageEditor.dimensions(
      bitmap.value ?? {
        width: 1,
        height: 1,
      },
      history.value,
    ),
  );

  const outputSize = computed(() =>
    angle.value
      ? imageEditor.rotationSize(size.value, angle.value, true)
      : size.value,
  );

  function centeredFrame(geometry = size.value) {
    const aspect = requiredAspectRatio ?? geometry.width / geometry.height;
    const width = Math.max(
      1,
      Math.floor(Math.min(geometry.width, geometry.height * aspect)),
    );
    const height = Math.max(1, Math.floor(width / aspect));
    return {
      x: Math.floor((geometry.width - width) / 2),
      y: Math.floor((geometry.height - height) / 2),
      width,
      height,
    };
  }
  const previewFrame = computed(() =>
    tool.value === "crop" && !angle.value
      ? crop.value
      : centeredFrame(outputSize.value),
  );

  const exportSize = computed(() => {
    const frame = requiredAspectRatio ? previewFrame.value : outputSize.value;
    const scale = props.maxOutputSide
      ? Math.min(1, props.maxOutputSide / Math.max(frame.width, frame.height))
      : 1;
    return {
      width: Math.max(1, Math.floor(frame.width * scale)),
      height: Math.max(1, Math.floor(frame.height * scale)),
    };
  });

  /**
   * Change the retained area around its centre without upscaling source pixels.
   *
   * @param factor - Magnification relative to the current crop.
   * @param log - Record a discrete action; touch gestures record on completion.
   */
  function scaleCrop(factor: number, log = true) {
    if (
      !lockedRatio ||
      tool.value !== "crop" ||
      !Number.isFinite(factor) ||
      factor <= 0 ||
      loading.value ||
      busy.value
    ) {
      return;
    }
    const before = crop.value;
    const width = Math.max(
      1,
      Math.min(
        size.value.width,
        size.value.height * (requiredAspectRatio ?? 1),
        Math.round(before.width / factor),
      ),
    );
    const height = Math.max(1, Math.floor(width / (requiredAspectRatio ?? 1)));
    if (width === before.width && height === before.height) {
      return;
    }
    crop.value = {
      x: before.x + (before.width - width) / 2,
      y: before.y + (before.height - height) / 2,
      width,
      height,
    };
    normalizeCrop();
    if (log) {
      action("crop.scale");
    }
  }
  /**
   * Move the retained area while keeping it entirely inside the current photo.
   *
   * @param dx - Horizontal displacement in native pixels.
   * @param dy - Vertical displacement in native pixels.
   */
  function moveCrop(dx: number, dy: number) {
    crop.value = {
      ...crop.value,
      x: crop.value.x + dx,
      y: crop.value.y + dy,
    };
    normalizeCrop();
  }

  const cropChanged = computed(
    () =>
      tool.value === "crop" &&
      (crop.value.x !== 0 ||
        crop.value.y !== 0 ||
        crop.value.width !== size.value.width ||
        crop.value.height !== size.value.height),
  );

  const hasToolChanges = computed(
    () =>
      Boolean(
        draft.value ||
          textDraft.value?.lines.some((line) => line.trim()) ||
          angle.value ||
          cropChanged.value,
      ) || history.value !== confirmedHistory.value,
  );

  function action(name: string) {
    props.onAction?.(name);
  }

  const pickerValue = computed<UiColorPickerValue>(() => ({
    hex: color.value,
    opacity: opacity.value,
  }));

  let acceptedPickerValue = pickerValue.value;

  /**
   * Keep editor style and the color picker in sync during live changes.
   *
   * @param value - Valid selected color and opacity percentage.
   */
  function updatePicker(value: UiColorPickerValue) {
    color.value = value.hex;
    opacity.value = value.opacity;
  }

  /**
   * Log accepted color changes without recording individual drag events.
   *
   * @param value - Color accepted by the reusable picker.
   */
  function acceptPickerChange(value: UiColorPickerValue) {
    if (acceptedPickerValue.hex !== value.hex) {
      action("color");
    }
    if (acceptedPickerValue.opacity !== value.opacity) {
      action("opacity");
    }
    acceptedPickerValue = value;
  }

  /**
   * Preserve pending text before opening either independent color picker.
   *
   * @param open - Whether the picker has opened.
   * @param target - Text fill or full-frame background fill.
   */
  function textPickerChanged(open: boolean, target: "color" | "background") {
    if (open) {
      finishInteraction();
      action(`text.${target}.open`);
    }
  }

  /**
   * End a canvas gesture without confirming it before editing its color.
   *
   * @param open - Whether the picker panel is visible.
   */
  function pickerOpenChanged(open: boolean) {
    if (open) {
      finishInteraction();
      acceptedPickerValue = pickerValue.value;
      action("color.open");
    } else {
      acceptPickerChange(pickerValue.value);
    }
  }

  /**
   * End the physical canvas gesture before exposing hidden tool settings.
   *
   * @param open - Whether the compact settings dropdown has opened.
   */
  function toolSettingsChanged(open: boolean) {
    if (open) {
      if (!finishInteraction()) {
        toolSettingsOpen.value = false;
        return;
      }
      transformSettingsOpen.value = false;
      action("settings.open");
    }
  }

  /**
   * Toggle the mobile rotation and flip panel above the shared tool row.
   *
   * @description
   * Switching to or leaving transformations discards unconfirmed tool work.
   * Confirmed history and the current viewport zoom remain available.
   */
  function toggleTransformSettings() {
    const open = !transformSettingsOpen.value;
    discardToolChanges();
    tool.value = "pan";
    toolSettingsOpen.value = false;
    transformSettingsOpen.value = open;
    if (open) {
      action("transforms.open");
    }
  }

  function resetCrop(fitRatio = true) {
    options.interaction()?.clampCursor();
    crop.value = {
      x: 0,
      y: 0,
      ...size.value,
    };
    if (lockedRatio) {
      crop.value = centeredFrame();
      syncCropInputs();
    } else if (fitRatio) {
      fitCrop();
    } else {
      syncCropInputs();
    }
  }

  function normalizeCrop() {
    const rect = crop.value;
    rect.width = Math.min(
      size.value.width,
      Math.max(1, Math.round(Number(rect.width) || 1)),
    );
    rect.height = Math.min(
      size.value.height,
      Math.max(1, Math.round(Number(rect.height) || 1)),
    );
    if (requiredAspectRatio) {
      rect.width = Math.max(
        1,
        Math.floor(
          Math.min(
            rect.width,
            rect.height * requiredAspectRatio,
            size.value.height * requiredAspectRatio,
          ),
        ),
      );
      rect.height = Math.max(1, Math.floor(rect.width / requiredAspectRatio));
    }
    rect.x = Math.min(
      size.value.width - rect.width,
      Math.max(0, Math.round(Number(rect.x) || 0)),
    );
    rect.y = Math.min(
      size.value.height - rect.height,
      Math.max(0, Math.round(Number(rect.y) || 0)),
    );
    syncCropInputs();
  }

  function syncCropInputs() {
    cropInputs.value = {
      x: String(crop.value.x),
      y: String(crop.value.y),
      width: String(crop.value.width),
      height: String(crop.value.height),
    };
  }

  function previewCropInput(axis: keyof ImageEditorRect, event: Event) {
    const input = event.target as HTMLInputElement;
    if (Number.isFinite(input.valueAsNumber)) {
      crop.value = {
        ...crop.value,
        [axis]: input.valueAsNumber,
      };
      if (lockedRatio && (axis === "width" || axis === "height")) {
        resizeCrop(axis);
      } else if (lockedRatio) {
        normalizeCrop();
      }
    }
  }

  function toggleRatio(value: string) {
    if (lockedRatio) {
      return;
    }
    if (finishInteraction()) {
      ratio.value = ratio.value === value ? "free" : value;
      fitCrop();
      action("crop.ratio");
    }
  }

  function fitCrop() {
    if (ratio.value !== "free") {
      const value = Number(ratio.value);
      crop.value.width = Math.min(
        crop.value.width,
        crop.value.height * value,
        size.value.width,
        size.value.height * value,
      );
      crop.value.height = crop.value.width / value;
    }
    normalizeCrop();
  }

  function resizeCrop(axis: "width" | "height") {
    if (ratio.value === "free") {
      normalizeCrop();
    } else {
      const value = Number(ratio.value);
      if (axis === "width") {
        crop.value.height = crop.value.width / value;
      } else {
        crop.value.width = crop.value.height * value;
      }
      fitCrop();
    }
  }

  /**
   * Discard edits made since the active tool was last explicitly confirmed.
   *
   * @description
   * History objects are immutable, so one bounded reference restores both the
   * accepted image and its redo branch without retaining raster snapshots.
   */
  function discardToolChanges() {
    finishInteraction();
    textDraft.value = null;
    cancelDraft();
    options.interaction()?.clearCropGesture();
    angle.value = 0;
    history.value = confirmedHistory.value;
    ratio.value = defaultRatio;
    resetCrop(false);
    error.value = "";
  }

  /**
   * Accept pending tool edits only after an explicit confirmation action.
   *
   * @return Whether every pending operation was accepted successfully.
   */
  function confirmTool(): boolean {
    options.interaction()?.finishEditing();
    if (!finishInteraction()) {
      return false;
    }
    const changed = hasToolChanges.value;
    const text = textDraft.value;
    if (text?.lines.some((line) => line.trim())) {
      if (!commit(text)) {
        return false;
      }
      action("text");
    }
    textDraft.value = null;
    const stroke = draft.value;
    if (stroke) {
      if (!commit(stroke)) {
        return false;
      }
      action(
        stroke.tool === "arrow"
          ? "arrow"
          : stroke.tool === "eraser"
            ? "erase"
            : "draw",
      );
    }
    commitAngle();
    if (angle.value || !acceptCrop()) {
      return false;
    }
    confirmedHistory.value = history.value;
    resetCrop(false);
    if (changed) {
      action("tool.confirm");
    }
    return true;
  }

  function selectTool(value: ImageEditorTool) {
    if (
      value === tool.value &&
      !(value !== "crop" && transformSettingsOpen.value)
    ) {
      finishInteraction();
      return;
    }
    discardToolChanges();
    tool.value = value;
    transformSettingsOpen.value = false;
    if (value === "crop") {
      resetCrop();
    }
    action(`tool.${value}`);
  }

  function commit(operation: ImageEditorOperation) {
    if (!canCommit()) {
      return false;
    }
    history.value = {
      operations: [
        ...history.value.operations.slice(0, history.value.cursor),
        operation,
      ],
      cursor: history.value.cursor + 1,
    };
    error.value = "";
    cancelDraft();
    angle.value = 0;
    resetCrop();
    return true;
  }

  function undo() {
    const pending = hasToolChanges.value;
    if (!finishInteraction()) {
      return;
    }
    if (textDraft.value) {
      textDraft.value = null;
      action("undo");
      return;
    }
    if (draft.value) {
      cancelDraft();
      action("undo");
      return;
    }
    if (angle.value) {
      angle.value = 0;
      return;
    }
    if (cropChanged.value) {
      ratio.value = defaultRatio;
      resetCrop();
      return;
    }
    if (history.value.cursor === 0) {
      return;
    }
    cancelDraft();
    angle.value = 0;
    history.value = {
      ...history.value,
      cursor: history.value.cursor - 1,
    };
    if (!pending) {
      confirmedHistory.value = history.value;
    }
    resetCrop();
    action("undo");
  }

  function redo() {
    const pending = hasToolChanges.value;
    if (!finishInteraction()) {
      return;
    }
    if (history.value.cursor === history.value.operations.length) {
      return;
    }
    textDraft.value = null;
    cancelDraft();
    angle.value = 0;
    history.value = {
      ...history.value,
      cursor: Math.min(
        history.value.operations.length,
        history.value.cursor + 1,
      ),
    };
    if (!pending) {
      confirmedHistory.value = history.value;
    }
    resetCrop();
    action("redo");
  }

  /**
   * Switch from an annotation or crop to unconfirmed transformation work.
   *
   * @return Whether pending physical input ended successfully.
   */
  function prepareTransforms(): boolean {
    if (tool.value !== "pan") {
      discardToolChanges();
      tool.value = "pan";
    }
    return finishInteraction();
  }

  function rotateQuarterTurn(degrees: number) {
    if (!prepareTransforms()) {
      return;
    }
    commitAngle();
    if (!angle.value) {
      rotate(degrees);
    }
  }

  function rotate(degrees: number, preserveAspect = false) {
    if (!finishInteraction()) {
      return;
    }
    cancelDraft();
    const next = imageEditor.rotationSize(size.value, degrees, preserveAspect);
    if (next.width < 1 || next.height < 1) {
      error.value = options.translate("rotation_small");
      return;
    }
    if (
      commit({
        kind: "rotate",
        angle: degrees,
        ...next,
      })
    ) {
      action("rotate");
    }
  }

  function previewAngle(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!Number.isFinite(input.valueAsNumber)) {
      return;
    }
    if (!previewAngleValue(input.valueAsNumber)) {
      input.value = String(angle.value);
    }
  }

  function previewAngleValue(value: number): boolean {
    if (!(Number.isFinite(value) && prepareTransforms())) {
      return false;
    }
    angle.value = Math.min(180, Math.max(-180, Math.round(value)));
    return true;
  }

  function acceptAngleInput(event: Event) {
    previewAngle(event);
    (event.target as HTMLInputElement).value = String(angle.value);
    angleInput.value = String(angle.value);
    action("rotate.preview");
  }

  function acceptCrop() {
    if (!cropChanged.value) {
      return true;
    }
    normalizeCrop();
    const accepted = commit({
      kind: "crop",
      ...crop.value,
    });
    if (accepted) {
      action("crop");
    }
    return accepted;
  }

  function commitAngle() {
    if (angle.value) {
      rotate(angle.value, true);
    }
  }

  function flip(axis: "horizontal" | "vertical") {
    if (!prepareTransforms()) {
      return;
    }
    commitAngle();
    if (angle.value) {
      return;
    }
    cancelDraft();
    if (
      commit({
        kind: "flip",
        axis,
      })
    ) {
      action(`flip.${axis}`);
    }
  }

  function toggleArrowCurve() {
    curved.value = !curved.value;
    const stroke = draft.value;
    if (stroke?.tool === "arrow") {
      const first = stroke.points[0];
      const last = stroke.points.at(-1);
      draft.value = {
        ...stroke,
        control:
          curved.value && first && last
            ? (stroke.control ?? {
                x: (first.x + last.x) / 2,
                y: (first.y + last.y) / 2,
              })
            : null,
      };
    }
    action("arrow.curve");
  }

  function toggleArrowStyle(option: "doubleHead" | "dashed") {
    if (option === "doubleHead") {
      doubleHead.value = !doubleHead.value;
    } else {
      dashed.value = !dashed.value;
    }
    if (draft.value) {
      draft.value = {
        ...draft.value,
        dashed: dashed.value,
        doubleHead: doubleHead.value,
      };
    }
    action("arrow.style");
  }

  function requestClose() {
    if (busy.value || !finishInteraction()) {
      return;
    }
    if (
      draft.value ||
      textDraft.value ||
      angle.value ||
      cropChanged.value ||
      JSON.stringify(history.value) !== baseline
    ) {
      confirmation.value = "close";
    } else {
      options.cancel();
    }
  }

  function restoreOriginal() {
    if (loading.value || busy.value || !bitmap.value) {
      return;
    }
    discardToolChanges();
    history.value = {
      ...confirmedHistory.value,
      cursor: 0,
    };
    confirmedHistory.value = history.value;
    resetCrop(false);
    action("reset");
  }

  function confirm() {
    action("discard");
    options.cancel();
  }

  async function apply() {
    const source = bitmap.value;
    if (!source || loading.value || busy.value || !finishInteraction()) {
      return;
    }
    if (
      !(props.maxOutputSide || lockedRatio || hasToolChanges.value) &&
      JSON.stringify(history.value) === baseline
    ) {
      options.cancel();
      return;
    }
    if (!confirmTool()) {
      return;
    }
    if (
      requiredAspectRatio &&
      size.value.width / size.value.height !== requiredAspectRatio &&
      !commit({
        kind: "crop",
        ...centeredFrame(),
      })
    ) {
      return;
    }
    if (history.value.cursor === 0 && !props.maxOutputSide && !lockedRatio) {
      const file =
        props.source instanceof File
          ? props.source
          : new File(
              [
                props.source,
              ],
              props.name,
              {
                type: props.source.type,
              },
            );
      action("apply");
      options.apply({
        file,
        history: structuredClone(history.value),
      });
      return;
    }
    busy.value = true;
    error.value = "";
    let canvas: HTMLCanvasElement | null = null;
    try {
      await nextTick();
      controller.signal.throwIfAborted();
      const outputCanvas = imageEditor.render(
        source,
        history.value,
        props.maxOutputSide,
      );
      canvas = outputCanvas;
      const blob = await imageEditor.encode(outputCanvas, controller.signal);
      if (!controller.signal.aborted) {
        action("apply");
        options.apply({
          file: new File(
            [
              blob,
            ],
            `${props.name.replace(FILE_EXTENSION, "")}.png`,
            {
              type: "image/png",
            },
          ),
          history: structuredClone(history.value),
        });
      }
    } catch {
      if (!controller.signal.aborted) {
        error.value = options.translate("export_failed");
      }
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      busy.value = false;
    }
  }

  watch(angle, (value) => {
    angleInput.value = String(value);
  });

  watch(crop, syncCropInputs, {
    deep: true,
  });

  watch(
    [
      thickness,
      opacity,
      color,
    ],
    () => {
      if (draft.value?.tool === "arrow") {
        draft.value = {
          ...draft.value,
          thickness: thickness.value,
          opacity: opacity.value / 100,
          color: color.value,
        };
      }
    },
  );

  function finishInteraction(): boolean {
    return options.interaction()?.finishInteraction() ?? true;
  }
  function cancelDraft() {
    draft.value = null;
    options.interaction()?.cancelDraft();
  }
  function canCommit(): boolean {
    if (history.value.cursor >= MAX_HISTORY) {
      fail("history_limit");
      return false;
    }
    return true;
  }
  function fail(key: UiImageEditorError) {
    error.value = options.translate(key);
  }
  onMounted(async () => {
    try {
      bitmap.value = await imageEditor.decode(props.source, controller.signal);
      resetCrop();
    } catch {
      if (!controller.signal.aborted) {
        fail("load_failed");
      }
    } finally {
      if (!controller.signal.aborted) {
        loading.value = false;
      }
    }
  });
  onScopeDispose(() => {
    controller.abort();
    bitmap.value?.close();
    bitmap.value = null;
  });

  return {
    history,
    bitmap,
    loading,
    busy,
    error,
    confirmation,
    toolSettingsOpen,
    transformSettingsOpen,
    tool,
    thickness,
    opacity,
    color,
    curved,
    doubleHead,
    dashed,
    draft,
    textDraft,
    textValue,
    textColor,
    textBackground,
    textBackgroundEnabled,
    angle,
    ratio,
    lockedRatio,
    previewRadius,
    previewFrame,
    crop,
    angleInput,
    cropInputs,
    size,
    outputSize,
    exportSize,
    scaleCrop,
    moveCrop,
    cropChanged,
    hasToolChanges,
    action,
    pickerValue,
    updatePicker,
    acceptPickerChange,
    textPickerChanged,
    pickerOpenChanged,
    toolSettingsChanged,
    toggleTransformSettings,
    resetCrop,
    normalizeCrop,
    previewCropInput,
    toggleRatio,
    fitCrop,
    resizeCrop,
    confirmTool,
    selectTool,
    commit,
    undo,
    redo,
    rotateQuarterTurn,
    previewAngle,
    previewAngleValue,
    acceptAngleInput,
    flip,
    toggleArrowCurve,
    toggleArrowStyle,
    requestClose,
    restoreOriginal,
    confirm,
    apply,
    canCommit,
    fail,
    finishInteraction,
    signal: controller.signal,
  };
}
