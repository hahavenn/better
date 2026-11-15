# Audio player ui component

`UiAudioPlayer` renders inline audio with custom controls, using a native audio element for decoding and playback. The consumer supplies the original URL and accessible name; the component does not know about Notes, authentication, downloads or action logging.

## Usage

```vue
<UiAudioPlayer
  :src="originalUrl"
  :label="audioLabel"
  @play="onPlay"
  @pause="onPause"
  @seek="onSeek"
  @rate-change="onRateChange"
/>
```

## Props

| Prop    | Type               | Meaning                                                                                   |
| ------- | ------------------ | ----------------------------------------------------------------------------------------- |
| `src`   | `string`, required | Original audio URL, passed directly to the native media element.                          |
| `label` | `string`, required | Consumer-localized accessible name of the player group, normally including the file name. |

Neither prop has a default. There are no models, slots, exposed methods or provide/inject APIs.

## Events

All events have no payload. Consumers may use them for feature-owned semantic action logging.

- `play`: the native audio element reports starting playback; this can occur before buffering finishes.
- `pause`: the user pauses through the player button. Native pauses, completion and teardown do not emit this action.
- `seek`: a changed seek gesture is committed; intermediate slider movement and no-op changes do not emit it.
- `rateChange` (`@rate-change` in templates): the user accepts the next playback speed.

## Behavior and accessibility

The player uses `preload="none"`, so opening a page or changing speed does not fetch the recording. Before the first playback loads metadata, total duration is `--:--` and seeking is disabled. Current time and duration share small, muted, tabular typography; hour-long recordings include an hours field. Non-finite or unavailable durations keep seeking disabled.

Play/pause is a native button. A pending playback start shows the standard button spinner and busy/disabled state, preventing duplicate starts. Buffering is announced through a status region. Playback or decoding failure shows a localized alert and changes the button into a retry action; the consumer should retain a separate download action for unsupported formats. Retry reloads the same source. Browser codec support and playback policy still apply.

The multiplier button cycles **1× → 1.25× → 1.5× → 2× → 1×**. Its accessible name includes the current multiplier, its tooltip names the next multiplier, and decimal formatting follows the current locale. Speed may be chosen before playback and survives metadata loading. Each instance owns its speed and playback state; starting one player does not pause others automatically.

Tab reaches the buttons and, once available, the labeled native range input. Enter/Space activate buttons; repeated keyboard speed changes retain focus. The range supports browser-standard arrow keys and Home/End. Focus styling uses shared UI tokens.

Changing `src` stops and releases the old audio element and resets time, duration, speed and errors. Unmounting also stops playback and releases the source. Late results from a removed or replaced element cannot report a new failure in the current player. Merely hiding a mounted player does not stop it; unmount it when playback must end.

The player fills its container and needs a parent that can shrink (`min-width: 0` in flex/grid layouts). Its controls wrap when needed. Its surface uses the same shared `--ui-container-bg` token as `UiContainer`, with light/dark colors from the existing tokens. Outer padding uses `--s-5` on all sides, matching `UiMediaPreview`. Play and speed buttons retain borders and transparent resting backgrounds. The multiplier uses the same small font size as the time labels. No custom animation is added beyond the shared UI loading and transition styles.
