# UiImageEditor

Modal image editor used before upload or to replace an existing image. It edits a borrowed `source: Blob`, names its result with required `name: string`, accepts optional `history: ImageEditorHistory`, and emits `apply(result)` or `cancel()`. `result` contains a PNG `File` and reusable command history. If reset removes every accepted edit, applying can return the original bytes. `onAction(suffix)` lets the owning feature record semantic actions without logging user text or color values. There is no visibility model: mount one editor per opening and unmount after either result event.

```vue
<UiImageEditor
  :source="original"
  :name="filename"
  :history="history"
  @apply="previewResult"
  @cancel="closeEditor"
/>
```

## Editing contract

The default tool is Pan. Brush, eraser, arrows, text, crop, rotation and flips keep changes pending until the tool's check button or the editor's Apply action accepts them. Switching tools discards unconfirmed work. Ending a physical gesture or clicking another control does not block the toolbar or implicitly confirm the tool. Undo/redo operate on accepted commands and pending work; Reset restores the original immediately without another confirmation. History is limited to 200 accepted commands per editing session; applying and saving starts the next server-backed edit from its finished file.

Brush/arrow thickness and color are shared; the eraser keeps independent thickness and a light neutral tapered slider. Erasing affects annotations only, including arrow fragments, and preserves the photo and accepted text/background. Arrows independently toggle curve, double heads and dashed shaft. A curved arrow has one movable control point.

Text creates one pending frame at a time. Input wraps at its current width and frame height follows the content. Side handles change width and reflow at constant font size; the upper handle moves the frame; the upper-right handle scales font and frame proportionally while preserving visual lines. Clicking inside reopens input only while this block is pending. Text and optional whole-frame background use independent color/opacity pickers. Confirm flattens the block into one history command; later editing uses Undo rather than selecting accepted text objects.

Crop offers free selection or exclusive 1:1, 4:3, 3:4, 16:9 and 9:16 ratio buttons; pressing the active ratio returns to free selection. Desktop/tablet also expose native X, Y, width and height fields. Cropping changes dimensions without upscaling. Horizontal/vertical flips and quarter-turn buttons work alongside a -180…180° slider with a one-degree step. Arbitrary rotation keeps the result frame visually fixed to the original aspect, shows excluded content translucently and reduces output dimensions to preserve native pixel scale without empty corners.

## Viewing and accessibility

Small images remain at intrinsic CSS size at 100%; larger ones fit the available workspace. Zoom changes only the preview, never output dimensions. Wheel zoom anchors at the cursor; two-finger pinch anchors at the gesture, and Pan moves an enlarged image. Returning to 100% recenters the image. Crop/text/rotation/eraser/arrow contours invert the image below them and retain a neutral halo. Service overlays never enter the exported file.

Header and footer remain outside the workspace scroll region. Desktop/tablet show annotation tools and their settings on separate divider rows; status, zoom and history share the lower row. Mobile places centered history above the photo, centered tools/settings below it, separates crop and rotation, and hides numeric crop fields and size/zoom buttons. A small available height collapses desktop/tablet settings into a dropdown. Dialogs fill mobile/tablet viewports; desktop offers a fullscreen button and physical F shortcut. F also works after a project button leaves focus on body, provided this editor is the top active modal. It ignores inputs, dropdowns, modifiers, composition, repeats and unavailable/busy editors. Keyboard canvas drawing uses arrows, Shift for larger moves and Space to start/finish a trace.

Closing changed work asks to discard or keep editing. Keeping preserves the pending frame, raw text, history and zoom even when dialog DOM temporarily remounts. Decoding, preview caching and export belong to one opening; disposal aborts pending work, closes late/owned bitmaps and releases canvas buffers. Preview rasterization is bounded, while export uses native dimensions with no arbitrary megapixel limit. Browser allocation/codec failures leave a localized error and preserve edits for retry. Output is lossless PNG, but arbitrary-angle rotation necessarily resamples pixels; increasing pixel count or preserving original compression/metadata is not supported.

## Internal components

[types.ts](./types.ts) and [media types](../../../types/media/imageEditor.ts) define the contracts. UiImageEditor owns the modal/session; Toolbar composes Stroke, Arrow, Text, Crop and Transform settings, History, Status and ToolConfirmation. Workspace owns DOM surfaces; UiImageEditorText owns only a pending frame's interaction. Session, navigation, gestures, touch and workspace composables are opening-scoped controllers, not global state. Child settings emit intent to that owner; they do not persist files. The group has no public slots or provide/inject API; its internal text component exposes creation and interaction methods only for the workspace controller.

The child contracts below are internal integration points within this group; the modal above is the feature-facing entry point. Unless stated otherwise, child props are required and children have no public slots, exposed methods or provide/inject API.

| Child             | Inputs/models                                                                                                           | Events and methods                                                                                                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toolbar           | `session`, `mobile`, `compact`, `fullscreen`                                                                            | `toggle-fullscreen()`; exposed `focus()` restores focus after responsive panel changes                                                                                                          |
| Workspace         | `session`, `workspace` controllers                                                                                      | Owns native canvas/viewport/text refs; no public events                                                                                                                                         |
| History           | `disabled`, `canUndo`, `canRedo`                                                                                        | `undo()`, `redo()`, `reset()`                                                                                                                                                                   |
| Status            | History inputs plus `size`, `zoom`                                                                                      | History events plus `zoom(number)`                                                                                                                                                              |
| StrokeSettings    | `tool`, `disabled`, `canConfirm`; required `thickness` and `color` models                                               | `action(name)`, `confirm()`, `color-change(value)`, `picker-open(boolean)`                                                                                                                      |
| ArrowSettings     | `curved`, `doubleHead`, `dashed`, `canConfirm`                                                                          | `toggle-curve()`, `toggle-style("doubleHead" or "dashed")`, `confirm()`; default slot inserts stroke controls                                                                                   |
| TextSettings      | `disabled`, `canConfirm`; required `color`, `background`, `backgroundEnabled` models                                    | `action(name)`, `confirm()`, `picker-open(boolean, "color" or "background")`                                                                                                                    |
| CropSettings      | `mobile`, `size`, `crop`, `ratio`, `canConfirm`; required textual `inputs` model for X/Y/width/height                   | `ratio(value)`, `normalize()`, `preview(axis, event)`, `resize("width" or "height")`, `confirm()`                                                                                               |
| TransformSettings | `mobile`, `angle`, `tool`, `canConfirm`; required textual `angleInput` model                                            | `flip(axis)`, `rotate(degrees)`, `accept-angle(event)`, `preview-input(event)`, `preview-angle(number)`, `action(name)`, `confirm()`                                                            |
| ToolConfirmation  | `canConfirm`, optional `label` with localized default                                                                   | `confirm()`                                                                                                                                                                                     |
| Text              | `size`, `scale`, `color`, nullable `background`, `disabled`; required nullable block model and raw `value` string model | `confirm()`, `action("create", "edit", "move", "resize" or "scale")`; exposed `begin(point)`, `move(point)`, `end()`, `edit()`, `finishInteraction()`, `cancelInteraction()`, `finishEditing()` |
