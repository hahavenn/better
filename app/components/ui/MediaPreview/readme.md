# Media preview ui component

`UiMediaPreview` renders a clickable image/video thumbnail card. It accepts an already prepared thumbnail URL and reports visibility, activation and image loads. The consumer owns thumbnail generation, caching, access checks, original media URLs, opening a viewer and feature action logging. It has no dependency on files, Notes or application stores.

## Usage

```vue
<UiMediaPreview
  :src="thumbnailUrl"
  :label="openLabel"
  :is-loading="isPreparing"
  :disabled="isCheckingAccess"
  :aria-busy="isCheckingAccess"
  @click="openOriginal"
  @visibility-change="prepareWhenVisible"
  @resize="onContentResize"
>
  <span>{{ caption }}</span>
</UiMediaPreview>
```

Import the component explicitly. `thumbnailUrl` must be a string or `null`; the image and video cases both supply a thumbnail image, so no media-type prop is needed.

## Props

See [types.ts](./types.ts) for the source contract.

| Prop        | Type             | Default  | Meaning                                                                             |
| ----------- | ---------------- | -------- | ----------------------------------------------------------------------------------- |
| `src`       | `string \| null` | Required | Prepared thumbnail URL; `null` shows the photo icon.                                |
| `label`     | `string`         | Required | Consumer-localized accessible name of the button.                                   |
| `isLoading` | `boolean`        | `false`  | Show the localized preparation message while retaining the thumbnail or photo icon. |
| `disabled`  | `boolean`        | `false`  | Disable native button activation independently of thumbnail preparation.            |

There are no models, exposed methods or provide/inject APIs.

## Events and slot

- `click` forwards the accepted native `MouseEvent`. The native button supports mouse, Enter and Space activation; disabled buttons cannot be activated normally.
- `visibilityChange` (`@visibility-change` in templates) supplies a boolean from intersection observation of the button. Consumers can use it to schedule lazy preparation and withdraw eligibility when the card leaves the viewport. Observation is scoped to the mounted component; the component does not fetch or generate previews.
- `resize` has no payload and fires when a displayed thumbnail image loads, including a replacement source. It lets the consumer remeasure its surrounding layout; it does not report every possible change to card dimensions.
- The optional default slot has no slot props. Supply noninteractive caption content; buttons, links and other interactive descendants must not be nested inside the card's button.

## Behavior and layout

The root is a native `button` with `type="button"` and `aria-label` from `label`. The thumbnail has empty alternative text because the button name already identifies the action. Other native attributes, such as `aria-busy`, `title` and consumer-owned `data-action-log`, fall through to that button. Feature semantics belong at the usage site.

Preparation is independent of disabling: `isLoading` shows “Preparing preview” in the current locale but still permits deliberate opening. For an access check, the consumer supplies both `disabled` and `aria-busy`. Changing `src` updates the displayed thumbnail; clearing it restores the photo fallback. An unavailable preview should be represented by `null`; the component does not generate a replacement or handle original-media errors. The caller owns supplied URLs and their cleanup.

The card fills its container, uses the shared `--ui-container-bg` background in light and dark schemes and has `--br-3` corners. Padding and spacing between its children use `--s-5`, matching the audio player's outer padding. The thumbnail preserves its proportions with `object-fit: contain`, fits the available width and is limited to `--s-18` in height. Consumers own caption formatting and any constraints imposed by the surrounding layout. Instances have independent observation and events. Image listeners and intersection observation stop on unmount.
