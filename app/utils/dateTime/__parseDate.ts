import type { DateFormatOptions } from "~/types/dateTime.js";

import calendarDateParts from "~/utils/dateTime/__calendarDateParts.js";

type ParsedCalendarDate = {
  /**
   * Accepted canonical date, or null for empty or unfinished/invalid input.
   */
  value: string | null;

  /**
   * Whether input is empty or a complete real date within the supplied bounds.
   */
  valid: boolean;

  /**
   * Invalid calendar field whose input is complete.
   *
   * @description
   * Null while entered fields are valid or not yet filled. Other date fields
   * may still be unfinished when an error is present. An unfinished draft has
   * valid=false so a form cannot save the previous canonical value.
   */
  error: "day" | "month" | "year" | null;
};

const REGEX_CHARACTERS = /[.*+?^${}()|[\]\\]/g;
const WHITESPACE = /\s+/g;
const FORMAT_TOKENS = /(dd|MM|yyyy)/;

/**
 * Parse a date draft and validate each field once it has been filled.
 *
 * @description
 * Numeric day/month fields need two digits for early feedback; years need four.
 * A textual month is complete when its name is recognized or its next literal
 * has been entered. Unknown years allow February 29 until leap rules are known.
 * Unfinished drafts cannot replace the canonical model, even without an error.
 *
 * @param input - Typed calendar date
 * @param options - Current language and predefined format
 * @param bounds - Optional inclusive canonical date limits
 * @return Canonical value, validity and the first invalid completed field
 */
export default function (
  input: string,
  options: DateFormatOptions,
  bounds?: {
    min: string;
    max: string;
  },
): ParsedCalendarDate {
  const text = input.normalize("NFKC").trimStart();
  if (text.trim() === "") {
    return {
      value: null,
      valid: true,
      error: null,
    };
  }
  const long = options.dateFormat === "long";
  const formatter =
    options.dateFormat === "locale" || long
      ? new Intl.DateTimeFormat(options.locale, {
          calendar: "gregory",
          numberingSystem: "latn",
          timeZone: "UTC",
          year: "numeric",
          month: long ? "long" : "2-digit",
          day: long ? "numeric" : "2-digit",
        })
      : null;
  const parts = formatter
    ? formatter.formatToParts(new Date("2006-11-22T12:00:00.000Z"))
    : options.dateFormat
        .split(FORMAT_TOKENS)
        .filter(Boolean)
        .map(
          (token): Intl.DateTimeFormatPart => ({
            type:
              token === "dd"
                ? "day"
                : token === "MM"
                  ? "month"
                  : token === "yyyy"
                    ? "year"
                    : "literal",
            value: token,
          }),
        );
  const tokens = parts.map((part) => {
    if (part.type === "year") {
      return "(\\d{0,4})";
    }
    if (part.type === "month" && long) {
      return "([\\p{L}\\p{M}]*)";
    }
    if (part.type === "day" || part.type === "month") {
      return "(\\d{0,2})";
    }
    return `(${part.value
      .normalize("NFKC")
      .replace(REGEX_CHARACTERS, "\\$&")
      .replace(WHITESPACE, "\\s+")})`;
  });
  const pattern = tokens.reduceRight(
    (remaining, token) => (remaining ? `${token}(?:${remaining})?` : token),
    "",
  );
  let match = new RegExp(`^${pattern}`, "iu").exec(text);
  const unparsed = text.slice(match?.[0].length ?? 0);
  if (unparsed.trim() !== "") {
    const nextIndex =
      match?.findLastIndex(
        (capture, index) => index > 0 && capture !== undefined,
      ) ?? -1;
    const next = parts[nextIndex];
    if (
      next?.type !== "literal" ||
      !next.value.normalize("NFKC").startsWith(unparsed)
    ) {
      match = null;
    }
  }
  const readField = (type: "day" | "month" | "year") =>
    match?.[parts.findIndex((part) => part.type === type) + 1] ?? "";
  const fields = {
    day: readField("day"),
    month: readField("month"),
    year: readField("year"),
  };
  const monthClosed = Boolean(
    fields.month &&
      match?.[parts.findIndex((part) => part.type === "month") + 2],
  );
  const complete = {
    day:
      fields.day.length === 2 ||
      Boolean(
        long &&
          fields.day &&
          match?.[parts.findIndex((part) => part.type === "day") + 2],
      ),
    month: long ? monthClosed : fields.month.length === 2,
    year: fields.year.length === 4,
  };
  let month = Number(fields.month);
  if (long && formatter && fields.month) {
    const monthNames = Array.from(
      {
        length: 12,
      },
      (_, index) =>
        formatter
          .formatToParts(new Date(Date.UTC(2006, index, 22)))
          .find((part) => part.type === "month")
          ?.value.normalize("NFKC")
          .toLocaleLowerCase(options.locale) ?? "",
    );
    month =
      monthNames.indexOf(fields.month.toLocaleLowerCase(options.locale)) + 1;
    complete.month ||= month !== 0;
  }
  const year = Number(fields.year);
  const day = Number(fields.day);
  const knownMonth =
    (complete.month || monthClosed) && month >= 1 && month <= 12;
  const minimum = bounds?.min ?? "0001-01-01";
  const maximum = bounds?.max ?? "9999-12-31";
  const monthText = String(month).padStart(2, "0");
  const dayText = fields.day.padStart(2, "0");
  const value = `${fields.year}-${monthText}-${dayText}`;
  let error: ParsedCalendarDate["error"] = null;
  if (
    complete.year &&
    (year < 1 ||
      fields.year < minimum.slice(0, 4) ||
      fields.year > maximum.slice(0, 4))
  ) {
    error = "year";
  } else if (
    complete.month &&
    (month < 1 ||
      month > 12 ||
      (complete.year &&
        ((fields.year === minimum.slice(0, 4) &&
          monthText < minimum.slice(5, 7)) ||
          (fields.year === maximum.slice(0, 4) &&
            monthText > maximum.slice(5, 7)))))
  ) {
    error = "month";
  } else if (
    complete.day &&
    (day < 1 ||
      day > 31 ||
      (knownMonth &&
        !calendarDateParts(
          `${complete.year ? fields.year : "2000"}-${monthText}-${dayText}`,
        )) ||
      (complete.year &&
        knownMonth &&
        ((value.slice(0, 7) === minimum.slice(0, 7) &&
          dayText < minimum.slice(8, 10)) ||
          (value.slice(0, 7) === maximum.slice(0, 7) &&
            dayText > maximum.slice(8, 10)))))
  ) {
    error = "day";
  }
  const valid =
    error === null &&
    complete.year &&
    Boolean(fields.month && fields.day) &&
    (options.dateFormat !== "yyyy-MM-dd" || (complete.month && complete.day)) &&
    calendarDateParts(value) !== null &&
    value >= minimum &&
    value <= maximum;
  return {
    value: valid ? value : null,
    valid,
    error,
  };
}
