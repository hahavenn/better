# MediaCaptureDialog

Reusable live camera/display screen. The caller owns devices, recording, encoded results, persistence and disposal. This component borrows a MediaStream, renders a muted inline video preview and emits user intent; unmounting or changing the stream detaches the element without stopping caller-owned tracks.

## Props

See [types.ts](./types.ts). Required props are `title`, `kind` (photo, video or screen), `status`, `stream` (nullable), `duration` in seconds, `microphone`, `sourceAudio` and nullable localized `issue`. Optional `actionLogs` supplies close, takePhoto, record, pause, resume and finish semantic targets. These values describe actual caller state; the component does not request permissions itself.

## Events

- `requestClose()`: cancel, the photo heading cross, Escape or backdrop.
- `takePhoto(video: HTMLVideoElement)`: the current preview element when photo capture is ready.
- `record()`, `pause()`, `resume()`, `finish()`: recording intent.
- `cameraChange(deviceId: string)`: accepted camera selection.
- `microphoneChange(enabled: boolean)`: changed microphone preference for the next segment.

## States and lifetime

Photo shows readiness without a timer, an outlined heading close control, then Cancel and Take photo. Take photo is enabled only while preparing. Multiple available cameras are selectable while preparing. Camera enumeration is scoped to the current stream and ignores late completion after replacement/unmount.

Video starts with Record. Recording and paused states show an outlined Pause or Continue control and Finish. Duration excludes pauses when provided correctly by the caller. Microphone controls appear before recording or while paused. Screen mode reports actual source audio and microphone preference; supported audio depends on the selected browser source. Finalization prevents cancellation through its action button.

The existing UiDialog owns modal focus and keyboard behavior. Status and issue text are announced through status regions. There are no models, public slots or exposed methods. The owner must handle close confirmation and resource disposal, including browser grants that complete after the dialog is gone.
