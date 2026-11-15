import {
  CLOSING_BRACKETS,
  LINK_CANDIDATE_REGEX,
  TRAILING_PUNCTUATION_REGEX,
} from "~/constants/spaces/values/notes/items/textLinks.js";

/**
 * Remove surrounding prose punctuation from a detected address.
 *
 * @param value - Candidate address, including possible sentence punctuation
 * @return Address with balanced URL brackets preserved
 */
function __trimCandidate(value: string): string {
  const balance: Record<string, number> = {
    "(": 0,
    "[": 0,
    "{": 0,
  };
  for (const character of value) {
    if (Object.hasOwn(balance, character)) {
      balance[character] = (balance[character] ?? 0) + 1;
    } else {
      const opening = CLOSING_BRACKETS[character];
      if (opening) {
        balance[opening] = (balance[opening] ?? 0) - 1;
      }
    }
  }

  let end = value.length;
  while (end > 0) {
    const character = value[end - 1] ?? "";
    const opening = CLOSING_BRACKETS[character];
    if (TRAILING_PUNCTUATION_REGEX.test(character)) {
      end -= 1;
    } else if (opening && (balance[opening] ?? 0) < 0) {
      balance[opening] = (balance[opening] ?? 0) + 1;
      end -= 1;
    } else {
      break;
    }
  }
  return value.slice(0, end);
}

/**
 * Split a note value into plain text and validated web links.
 *
 * @description
 * Only HTTP/HTTPS and www. prefixes are recognized. Display values always
 * reconstruct the original string; only destinations are normalized by URL.
 *
 * @param value - Original plain text of the note item or file caption
 * @return Ordered segments with null destinations for ordinary text
 */
export default function (value: string): {
  href: string | null;
  value: string;
}[] {
  const segments: {
    href: string | null;
    value: string;
  }[] = [];
  let cursor = 0;

  for (const match of value.matchAll(LINK_CANDIDATE_REGEX)) {
    const candidate = __trimCandidate(match[0]);
    const destination = candidate.toLowerCase().startsWith("www.")
      ? `https://${candidate}`
      : candidate;
    let url: URL;
    try {
      url = new URL(destination);
    } catch {
      continue;
    }
    if (
      !(
        (url.protocol === "http:" || url.protocol === "https:") &&
        url.hostname
      ) ||
      url.hostname === "www." ||
      candidate.includes("\\")
    ) {
      continue;
    }

    if (match.index > cursor) {
      segments.push({
        href: null,
        value: value.slice(cursor, match.index),
      });
    }
    segments.push({
      href: url.href,
      value: candidate,
    });
    cursor = match.index + candidate.length;
  }

  if (cursor < value.length || segments.length === 0) {
    segments.push({
      href: null,
      value: value.slice(cursor),
    });
  }
  return segments;
}
