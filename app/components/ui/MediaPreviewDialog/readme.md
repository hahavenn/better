# Media preview dialog

`UiMediaPreviewDialog` owns a modal image/video viewer and optional carousel with local edit/replacement drafts. The consumer supplies media, access checks, persistence and semantic action logging. No upload occurs when the image editor's Apply button returns to this viewer.

```vue
<UiMediaPreviewDialog
  v-model="open"
  :items="media"
  editable
  replaceable
  save-label="Save changes"
  :load-image="loadOriginal"
  @save="saveResults"
>
  <template #footer="{ src, closeActions, inMenu }">
    <UiLinkButton :to="src" :no-border="inMenu" :content-align="inMenu ? 'left' : 'center'" no-background @click="closeActions">Download</UiLinkButton>
  </template>
</UiMediaPreviewDialog>
```

## Input and models

Required `modelValue: boolean` controls visibility. A nonempty `items` array takes precedence over standalone `src` (default empty), `title` (empty), `type` (image) and optional `file: Blob`. Each ordered item carries stable id, title, URL, image/video type and optional bytes/permission overrides. `initialIndex` defaults to zero. Callers filter ordinary files out of the carousel. `editable` and `replaceable` default to false and enable image-only actions. `loadImage(item, signal)` obtains missing bytes through the feature's authenticated request boundary and returns a Blob or null. Honor cancellation.

`fullscreen` defaults to `mobile-tablet`, using the shared dialog breakpoints and visual viewport sizing. `suspended` defaults to false: hide/inert the mounted overlay, stop playback and suspend focus handling while another modal owns interaction. `interceptClose` defaults to false: when enabled, user dismissal emits `requestClose` instead of changing the model, leaving capture-discard decisions to the owner. `isSaving` blocks conflicting actions and shows save loading. `saveLabel` enables built-in saving when nonempty; `saveUnchanged` defaults to false and permits accepting new files without edits. `onAction(suffix)` lets features own semantic logging. See [types.ts](./types.ts).

## Events and slots

`save(outputs)` supplies every item in input order, including unchanged entries. Outputs retain item identity and indicate changed/replaced status; the output file is null when an unchanged remote source has no supplied bytes. Saving does not automatically close the viewer. `cancel()` accompanies accepted dismissal; `requestClose()` is used with interceptClose. The boolean model emits normal updates.

`footer`, `primary-footer` and `footer-status` all receive `{closeActions, inMenu, item, src, file, outputs, changed}`. `item` preserves original identity; `src` and `file` describe the current local draft. `footer` supplies secondary actions. On mobile they join Edit/Replace in More; use transparent borderless left-aligned buttons and invoke closeActions when accepting a custom action. The menu matches the trigger width. `primary-footer` replaces the built-in save button and stays outside More; `footer-status` supplies persistent messages. UiDialogActions owns footer order and responsive layout. There are no public exposed methods or provide/inject APIs.

## Drafts, fitting and lifetime

Previous/Next buttons, arrow keys and swipe navigation change slides and stop old video playback. Images expose intrinsic dimensions after load, videos after metadata and use native playback controls. Small images are not enlarged at 100%; larger media fit the viewport. Desktop panel dimensions account for heading, actions, padding and borders. Mobile/tablet fill the viewport; exceptional overflow stays inside themed content scrolling. Loading uses aria-busy; decode failures retain accessible dismissal and localized feedback. Focus stays inside the active viewer and returns to its opener on close. The close button is the shared red outlined control.

Editing opens UiImageEditor with the original bytes and accepted working history. Apply replaces that slide's displayed draft, retains its position and returns to review. Reopening before publication preserves the original/history. Resetting an un-replaced edit returns to the source. Replace validates image bytes before replacing a draft; unsupported/SVG/failed replacements leave the prior source intact. Video remains view-only. Closing drops local edits and replacements immediately. Owners using `interceptClose` still decide how to handle dismissal, including unsent recordings.

All generated draft URLs, edit-loading controllers, event listeners and media resources belong to this viewer opening. Replacing a draft revokes its previous owned URL; closing, changing source identity or unmounting aborts work and releases all owned URLs. Consumer-supplied URLs remain consumer-owned. No history is persisted by this UI; after server publication, a new edit starts from the finished file.
