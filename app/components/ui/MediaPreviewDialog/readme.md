# Media preview dialog ui component

`UiMediaPreviewDialog` is a standalone modal for original images and videos. It owns the Teleport, overlay, accessible panel, keyboard/focus behavior, media decoding, playback, failure messages and proportional layout. The consumer owns access checks, original URLs and feature actions.

## Usage

```html
<UiMediaPreviewDialog
  v-if="isOpen"
  v-model="isOpen"
  :src="originalUrl"
  :title="fileName"
  type="image"
>
  <template #footer>
    <a :href="downloadUrl">Download</a>
  </template>
</UiMediaPreviewDialog>
```

## Props and model

See [types.ts](./types.ts). `src`, `title` and `type` are required and have no defaults. `type` accepts `"image"` or `"video"`; `title` supplies both the visible heading and the image's alternative text. The required `modelValue: boolean` controls visibility through `v-model`.

## Events and slots

- `cancel` fires when Escape or a backdrop click closes the viewer. The close button updates the visibility model without emitting `cancel`.
- `footer` is optional and receives no slot props. Supply downloads or other feature-owned controls here; the viewer does not build endpoints or log feature actions.

## Behavior

The browser renders the original URL directly. Images supply their intrinsic dimensions after loading; videos supply dimensions from metadata and use native controls, autoplay and inline playback. Autoplay remains subject to browser policy. Closing removes the media element and stops playback. Changing the source, type or opening state clears the previous dimensions and failure state.

On desktop (`width >= 80rem`), the viewer's panel uses `width: fit-content`, `max-width: 90dvw` and `max-height: 90dvh`. It computes its media region within those bounds, measuring its own padding, borders, heading, footer and gaps. Portraits can narrow the panel; landscape media can reduce its height. The panel stays invisible while media dimensions are loading and is revealed after its first layout is calculated, including on smaller screens. A media failure reveals the final error layout instead. Source/type changes and reopening prepare a fresh layout before revealing it. Viewer-owned geometry has no CSS transitions, so the global transition rule cannot animate fitting or distort measurements; the overlay retains its shared opacity fade. Dimensions update after decoding, viewport changes and control resizing. If excessive heading wrapping prevents fitting, it retains the maximum width and constrains the media height; `object-fit: contain` preserves the original proportions. Exceptionally tall controls remain scrollable inside the panel.

Below the desktop breakpoint the standard dialog width remains in use, with media limited to 70dvh. Unsupported media and decoding errors show a localized failure message while keeping the heading, close button and optional footer available. The component creates no thumbnails and stores no media metadata.

The overlay is teleported to `body` at the dialog stacking level. It carries `role="dialog"`, `aria-modal="true"` and a unique heading identifier, so modal semantics remain available while the panel is preparing. While preparation keeps the panel hidden, the overlay is marked busy and its backdrop close control receives focus; Tab stays on that control, and Escape/backdrop closing remain available. Once the panel is revealed, focus moves to its close button and Tab/Shift+Tab cycle through panel controls, including the optional footer. Descendant transitions are limited to colors and opacity so inherited visibility becomes effective immediately. Closing or unmounting restores focus to the opening control if it still exists. Clicks inside the panel do not close the viewer. Closing pauses video immediately, including during the leave animation. The shared UiTransitionFade supplies enter/leave transitions and reduced-motion behavior. The viewer has no dependency on UiDialog. Close and unavailable messages belong to the adjacent locale catalog.

## Intercepting unsent-media closure

`interceptClose?: boolean` defaults to `false`. When true, the close button, Escape and backdrop emit `requestClose` without changing the model. The consumer decides whether to keep or discard its source and must update the model when closure is accepted. Ordinary viewers keep immediate closing by default.

`suspended?: boolean` defaults to `false`. Use it while a separate confirmation dialog owns focus. The viewer keeps its mounted source, hides its entire overlay, suspends its focus trap and stops playback. Returning to false refits and focuses the viewer. This prevents stacked backdrops and competing focus traps. It does not transfer ownership of the source URL or delete media.

The close control is outlined without a resting fill. The `footer` slot can contain capture-specific actions such as Add, Retake or Copy; the primitive does not implement recording, upload, clipboard operations or deletion confirmation.
