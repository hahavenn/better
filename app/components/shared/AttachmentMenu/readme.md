# AttachmentMenu

Reusable attachment entry point. It owns a full-width transparent Add attachment dropdown, native multi-file input and screen-recording preferences. It does not acquire media, upload files or import a feature store. The caller retains its input and destination state.

## Props

See [types.ts](./types.ts). `disabled` defaults to false and guards capture/picker actions. `actionLogs` supplies optional stable semantic targets for open, audio, photo, video, screen, choosePhoto, chooseVideo, chooseFile and screenStart; semantics belong to the consuming feature. `tutorialTarget` optionally marks the trigger.

## Events

- `capture(kind, microphone?)`: synchronous user intent for audio, photo, video or screen. The screen action includes its selected microphone preference. The consumer must request display capture in this activation chain.
- `files(files: File[])`: selected native files, preserving selection order. The input resets so the same file may be chosen again.
- `busy(value: boolean)`: whether the dropdown, native picker or screen-options dialog is open; use it to retain the caller's editor.
- `microphoneChange(value: boolean)`: changed preference in screen options.
- `pickerClosed()`: selection or cancellation released the native picker; the caller may restore focus.

## Behavior

Photo/video selection applies `image/*` or `video/*`; **Add files** accepts any file type. These are picker filters rather than guaranteed gallery applications. Capture choices appear only when all browser APIs needed by their pipeline are available. Photo requires getUserMedia; audio also requires AudioContext/AudioWorkletNode; video requires AudioContext, MediaRecorder support probing and canvas captureStream; screen additionally requires getDisplayMedia. Capability checks run after mount and on each menu opening, without requesting devices. Its options explain source-audio dependence and offer a microphone checkbox before the browser picker. Cancelling options performs no capture.

The shared dropdown and dialog own keyboard, Escape and focus behavior. Menu choices have transparent backgrounds and borders at rest and use ordinary thematic control states. All messages live in the component's en/ru catalog. There are no models, exposed methods or public slots.
