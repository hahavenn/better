export const LINK_CANDIDATE_REGEX =
  /(?<![\p{L}\p{N}_@/])(?:https?:\/\/|www\.)[^\s<>"'`«»“”‘’]+/giu;
export const TRAILING_PUNCTUATION_REGEX = /[.,!?;:…]/u;
export const CLOSING_BRACKETS: Record<string, string> = {
  ")": "(",
  "]": "[",
  "}": "{",
};
