# Dialog ui components

`UiDialog` teleports a modal surface to body and owns focus trapping/restoration, Escape/backdrop dismissal and accessible naming. `UiConfirmDialog` adds confirmation actions. The consumer owns persistence and whether to keep the controlled model open during an operation.

```vue
<UiDialog
  v-model="open"
  fullscreen="mobile-tablet"
  :is-loading="saving"
>
  <template #header="{ titleId }"><h2 :id="titleId">Edit item</h2></template>
  <template #default="{ descriptionId }"><p :id="descriptionId">Review the result.</p></template>
  <template #actions><UiButton no-background @click="open = false">Cancel</UiButton></template>
  <template #primary-action><UiButton @click="save">Save</UiButton></template>
</UiDialog>
```

## Contract

See [types.ts](./types.ts). Required `modelValue: boolean` controls visibility. `role` defaults to `dialog`, with `alertdialog` for interrupting confirmations. `hasDescription` defaults to false; set it when a description is present immediately, otherwise the dialog detects it after opening. `maxWidth` accepts CSS, including size tokens. `scrollable` defaults to true; false delegates body scrolling to an inner workspace. `actionsDirection` defaults to `row`. `closeActionLog` optionally supplies the consumer-owned semantic target to the built-in close button.

`fullscreen` defaults to false and accepts true, `mobile` (below 48rem) or `mobile-tablet` (below 80rem). Normal panels leave at least `var(--s-8)` above and below the surface. Fullscreen removes outer gaps and corner rounding. Visual viewport size/offset follows the on-screen keyboard; listeners exist only while open. The shared surface background matches UiContainer. Header and actions remain outside the central content's themed scroll region. Dialog opening does not lock background scrolling or reserve a permanent scrollbar gutter.

## Slots and dismissal

`header` and `default` receive `{titleId, descriptionId}`. Assign the title ID to the heading and description ID to an optional description; descendants can also inject these IDs through [provideInject.ts](./provideInject.ts). `header` stays fixed. The dialog always supplies its own close control beside the header: do not add another cross through the slot.

`actions` contains secondary actions; `primary-action` contains the result action. The wrapper owns responsive order and alignment. `cancel()` is emitted when the built-in cross, Escape or backdrop closes the model. Loading marks the dialog busy and blocks all three dismissal paths; the consumer may still close its model programmatically. Opening prefers an autofocus control, then the first content/action control; the close button remains the fallback. Closing/unmount restores the previous connected focus target. Tab and Shift+Tab stay inside the active dialog.

`UiDialogCloseButton` can also be used by standalone modal owners. Props are optional `disabled` (false) and `actionLog`; event is `click(MouseEvent)`. It has a localized accessible label and tooltip. The button uses a fixed red palette, visible outline and transparent resting background; its close icon uses the fixed active red state, matching destructive workspace controls independently of the selected theme. It has no models, slots, exposed methods or public provide/inject API.

## Footer layout and button styling

`UiDialogActions` exposes `default` for secondary actions and `primary` for acceptance. Its optional `direction` defaults to row: right-aligned natural-width buttons, secondary first and primary last. At widths below 48rem and a visual viewport height of at least 32rem it stacks full-width buttons, primary first. Shorter mobile viewports use a row to preserve room for content. Explicit column direction applies on wider screens and puts primary first at the right edge. Keyed slot groups preserve controls and restore focus when responsive ordering changes. It has no models, emitted events, methods or provide/inject API.

Result actions such as Add, Save, Apply and Confirm use a filled background. Secondary actions such as Cancel, Edit, Replace, Copy and Retake use `no-background`. Tool buttons are filled only while selected. Ordinary button hover/focus/disabled behavior remains available. Avoid per-consumer footer alignment CSS.

## Global modal positioning

While an active `[aria-modal="true"]` surface exists, global CSS on body overrides the inherited `--uploads-panel-height` to zero for all floating consumers. The uploads panel continues measuring its actual height on html. Closing the last modal restores that current value automatically; inert suspended viewers do not activate this rule. Toasts therefore stay at the viewport edge when a dialog covers uploads.

The shared UiTransitionFade controls modal entry/exit and reduced-motion behavior. Leaving overlays ignore pointer input to prevent repeated dismissal. No public methods are exposed by UiDialog.
