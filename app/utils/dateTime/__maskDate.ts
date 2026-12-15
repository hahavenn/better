import type { DateFormatOptions } from "~/types/dateTime.js";

type NumericMask = {
  widths: number[];
  separators: string[];
};

const DATE_DIGITS = /\d/g;

/**
 * Accept only characters and length used by localized textual calendar dates.
 *
 * @param input - Current text draft
 * @param options - Interface language and preferred format
 * @return Unchanged draft, or null when the edit exceeds the input contract
 */
function __maskTextDate(
  input: string,
  options: DateFormatOptions,
): string | null {
  const formatter = new Intl.DateTimeFormat(options.locale, {
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const samples = Array.from(
    {
      length: 12,
    },
    (_, month) =>
      formatter.format(new Date(Date.UTC(2006, month, 22))).normalize("NFKC"),
  );
  const characters = new Set(
    `${samples.join("")}0123456789`.toLocaleLowerCase(options.locale),
  );
  const text = input.normalize("NFKC");
  const maximumLength = Math.max(...samples.map((sample) => sample.length));
  if (
    text.length > maximumLength ||
    (text.match(DATE_DIGITS)?.length ?? 0) > 6 ||
    [
      ...text.toLocaleLowerCase(options.locale),
    ].some((character) => !characters.has(character))
  ) {
    return null;
  }
  return input;
}

/**
 * Describe the numeric fields and literals of the selected date format.
 *
 * @param options - Interface language and preferred format
 * @return Numeric mask, or null for a textual date format
 */
function __getNumericMask(options: DateFormatOptions): NumericMask | null {
  switch (options.dateFormat) {
    case "dd.MM.yyyy":
      return {
        widths: [
          2,
          2,
          4,
        ],
        separators: [
          ".",
          ".",
        ],
      };
    case "dd/MM/yyyy":
    case "MM/dd/yyyy":
      return {
        widths: [
          2,
          2,
          4,
        ],
        separators: [
          "/",
          "/",
        ],
      };
    case "yyyy-MM-dd":
      return {
        widths: [
          4,
          2,
          2,
        ],
        separators: [
          "-",
          "-",
        ],
      };
    case "long":
      return null;
    case "locale": {
      const parts = new Intl.DateTimeFormat(options.locale, {
        calendar: "gregory",
        numberingSystem: "latn",
        timeZone: "UTC",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(new Date("2006-11-22T12:00:00.000Z"));
      if (
        parts.length !== 5 ||
        parts[1]?.type !== "literal" ||
        parts[3]?.type !== "literal"
      ) {
        return null;
      }
      return {
        widths: parts
          .filter((part) => part.type !== "literal")
          .map((part) => (part.type === "year" ? 4 : 2)),
        separators: [
          parts[1].value.normalize("NFKC"),
          parts[3].value.normalize("NFKC"),
        ],
      };
    }
    default:
      return null;
  }
}

/**
 * Mask a date draft and reject unsupported characters or excess input.
 *
 * @description
 * Explicit separators retain field boundaries, including one-digit days and
 * months. Numeric field widths and format literals bound the accepted input.
 * Textual dates accept localized month/literal characters and at most the
 * longest formatted date. Calendar validity remains the parser's responsibility.
 * A separator is inserted when the next field starts.
 *
 * @param input - Current text draft after the native edit
 * @param options - Interface language and preferred format
 * @return Masked draft, or null when the entire edit should be ignored
 */
export default function (
  input: string,
  options: DateFormatOptions,
): string | null {
  if (options.dateFormat === "long") {
    return __maskTextDate(input, options);
  }
  const mask = __getNumericMask(options);
  if (!mask) {
    return input;
  }
  const text = input.normalize("NFKC").trim();
  let field = 0;
  let length = 0;
  let result = "";
  for (let index = 0; index < text.length; ) {
    const character = text[index] ?? "";
    if (character >= "0" && character <= "9") {
      if (
        length >= (mask.widths[field] ?? 0) &&
        field < mask.widths.length - 1
      ) {
        result += mask.separators[field] ?? "";
        field += 1;
        length = 0;
      }
      if (length >= (mask.widths[field] ?? 0)) {
        return null;
      }
      result += character;
      length += 1;
      index += 1;
    } else {
      const separator = mask.separators[field];
      if (!(separator && text.startsWith(separator, index))) {
        return null;
      }
      result += separator;
      field += 1;
      length = 0;
      index += separator.length;
    }
  }
  return result;
}
