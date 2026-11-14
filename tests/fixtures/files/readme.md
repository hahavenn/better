# File fixtures

These small, deterministic originals exercise browser-native image, video and audio decoding. `sampleVideo.mp4` is a one-second 640×360 H.264 `yuv420p` test pattern generated with FFmpeg `testsrc2` at 10 fps; `sampleImage.png` is its first frame. `sampleAudio.wav` is a 0.2-second 440 Hz sine wave. They contain no user data and require no codec or fixture-generation dependency during a test run. Larger transfer sources are generated in memory by their scenarios.
