/**
 * Quote all cells without altering whitespace or spreadsheet formulas.
 *
 * @param values - Fields in export order
 * @return A comma-separated record with a CRLF terminator
 */
export default function (values: string[]) {
  return `${values.map((v) => `"${v.replaceAll('"', '""')}"`).join(",")}\r\n`;
}
