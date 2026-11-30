import { expect, it } from "vitest";

import formatDuration from "~~/app/utils/media/formatDuration.js";

it.each([
  [
    -2,
    "0:00",
  ],
  [
    0,
    "0:00",
  ],
  [
    59.99,
    "0:59",
  ],
  [
    60,
    "1:00",
  ],
  [
    3599,
    "59:59",
  ],
  [
    3600,
    "1:00:00",
  ],
  [
    3661.9,
    "1:01:01",
  ],
])("formats captured seconds %s as %s", (seconds, label) => {
  expect(formatDuration(seconds)).toBe(label);
});
