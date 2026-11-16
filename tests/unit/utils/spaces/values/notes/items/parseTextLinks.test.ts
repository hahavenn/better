/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { describe, expect, it } from "vitest";

import parseTextLinks from "~/utils/spaces/values/notes/items/parseTextLinks.js";

describe("parseTextLinks", () => {
  it("recognizes multiple web links while preserving text and whitespace", () => {
    const value =
      "Документация: https://example.com/docs?q=1&lang=ru#intro\nи www.example.org, ещё http://localhost:3000/path.";
    const segments = parseTextLinks(value);

    expect(segments.filter((segment) => segment.href !== null)).toEqual([
      {
        href: "https://example.com/docs?q=1&lang=ru#intro",
        value: "https://example.com/docs?q=1&lang=ru#intro",
      },
      {
        href: "https://www.example.org/",
        value: "www.example.org",
      },
      {
        href: "http://localhost:3000/path",
        value: "http://localhost:3000/path",
      },
    ]);
    expect(segments.map((segment) => segment.value).join("")).toBe(value);
  });

  it.each([
    [
      "(https://example.com/page).",
      "https://example.com/page",
    ],
    [
      "[https://example.com/page];",
      "https://example.com/page",
    ],
    [
      "{https://example.com/page}…",
      "https://example.com/page",
    ],
    [
      "«https://example.com/page»",
      "https://example.com/page",
    ],
    [
      "https://example.com/path_(extra)).",
      "https://example.com/path_(extra)",
    ],
    [
      "https://example.com/?tags=[a]",
      "https://example.com/?tags=[a]",
    ],
    [
      "http://[::1]:3000/path",
      "http://[::1]:3000/path",
    ],
    [
      "https://example.com/a%29!",
      "https://example.com/a%29",
    ],
  ])("keeps prose punctuation outside the link in %s", (value, link) => {
    const segments = parseTextLinks(value);

    expect(segments.filter((segment) => segment.href !== null)).toEqual([
      {
        href: link,
        value: link,
      },
    ]);
    expect(segments.map((segment) => segment.value).join("")).toBe(value);
  });

  it.each([
    "",
    "Обычный текст example.com и report.md",
    "person@www.example.com /www.example.com prefixwww.example.com",
    "javascript:alert(1) data:text/html,test ftp://example.com mailto:a@example.com",
    "https:// https://%invalid https://example.com:99999 www.",
    "https://example.com\\path",
    '<script>alert("test")</script>',
  ])("leaves unsupported and invalid addresses as text: %s", (value) => {
    expect(parseTextLinks(value)).toEqual([
      {
        href: null,
        value,
      },
    ]);
  });

  it("preserves case and Unicode in display text and normalizes destinations", () => {
    const value = "HTTPS://ПРИМЕР.РФ/путь WWW.Example.com";
    const segments = parseTextLinks(value);

    expect(segments).toEqual([
      {
        href: new URL("https://пример.рф/путь").href,
        value: "HTTPS://ПРИМЕР.РФ/путь",
      },
      {
        href: null,
        value: " ",
      },
      {
        href: "https://www.example.com/",
        value: "WWW.Example.com",
      },
    ]);
  });

  it("preserves invalid candidates between valid links across repeated calls", () => {
    const value = "https://a.example https://%invalid https://b.example";
    const first = parseTextLinks(value);

    expect(first.map((segment) => segment.value).join("")).toBe(value);
    expect(first.filter((segment) => segment.href !== null)).toHaveLength(2);
    expect(parseTextLinks(value)).toEqual(first);
  });
});
