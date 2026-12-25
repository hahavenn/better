# Date picker

`UiDatePicker` combines a localized text field with a custom Gregorian calendar. It receives display preferences explicitly and does not read application stores. Use the application [DatePicker wrapper](../../shared/DatePicker/DatePicker.vue) when the current user's preferences should apply automatically.

## Usage

```html
<UiDatePicker
  v-model="birthDate"
  date-format="MM/dd/yyyy"
  label="Date of birth"
  locale="en"
  min="0001-01-01"
  :max="todayUtc"
  week-starts-on="monday"
  @input-state="updateDateDraft"
/>
```

## Contract

The required model is `string | null`: a canonical `YYYY-MM-DD` calendar date, independent of timezone, or `null` for no date. Display text never changes this storage format. See [types.ts](./types.ts) for the complete prop and input-state contracts.

| Prop           | Default                     | Meaning                                                                                                                         |
| -------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `locale`       | Required                    | Language for month/weekday names, field words and localized date formats                                                        |
| `dateFormat`   | Required                    | One predefined format from the shared date-format catalog                                                                       |
| `label`        | Required                    | Input and calendar accessible name                                                                                              |
| `labelVisible` | `true`                      | Display the input label visually                                                                                                |
| `weekStartsOn` | `"locale"`                  | Locale week rules, `"monday"` or `"sunday"`; controls headers, grid and Home/End                                                |
| `autocomplete` | `"off"`                     | Browser autofill purpose                                                                                                        |
| `disabled`     | `false`                     | Disable input and calendar interaction and close an open calendar                                                               |
| `error`        | None                        | External error taking precedence over internal validation feedback                                                              |
| `min` / `max`  | `0001-01-01` / `9999-12-31` | Inclusive canonical bounds; invalid bounds use these defaults                                                                   |
| `rangeAnchor`  | None                        | Other inclusive endpoint in YYYY-MM-DD form. The calendar marks that endpoint and shades intermediate days in either direction. |
| `today`        | Device date                 | Canonical date controlling the today marker and initial empty view; read again on opening when omitted                          |

The component emits `update:modelValue` for accepted complete dates and manual clearing. `inputState({ dirty, valid })` is emitted initially and whenever the visible draft's state changes. `dirty` compares visible text with the formatted model; `valid` means empty or a complete real date within bounds. An external `error` does not change this flag. `openChange(boolean)` reports calendar visibility. `focus()` focuses the text field. There are no public slots or provide/inject APIs.

## Manual entry and validation

The placeholder names the fields in their selected order, such as `month/day/year`; no additional numeric format hint is rendered. Numeric formats insert their separators as the next field starts. Explicit separators preserve one-digit boundaries, except ISO requires two-digit month/day fields. Unsupported characters and excess digits reject the whole edit; replacement, selection, deletion, paste and composition remain available. Textual dates accept localized month and literal characters within a bounded length.

Each completed field validates immediately: two digits for numeric day/month and four for year. Textual months become complete at an exact localized name or following separator. Incomplete fields show no error but keep `valid: false`, so a parent form must not save its previous accepted value. Known month/year values determine the day limit; February 29 remains possible until the year is complete. Errors identify the invalid day, month or year, including applicable bounds. Invalid text never overwrites the canonical model. Empty text clears it.

An unfinished draft retains its original format when preferences change. A valid draft normalizes to the latest preference on leaving the field. Parent forms should track both model changes and `inputState`, block saving invalid drafts and restore the component/model on cancellation.

## Calendar and accessibility

The right-aligned dropdown uses a six-week grid with localized weekday headings, selected-day fill and a today border. Filled previous/next buttons navigate months. Day, month and year selects share one row. The year shortcuts include the current year and 149 previous years, intersected with bounds, plus a viewed year outside that range. Available days follow the viewed month, leap year and bounds. Day selection commits, closes and returns focus to the calendar button without focusing the text input or opening a mobile keyboard; month/year selection navigates. Clearing is available through text entry.

The three selects use `listboxFixed` to escape calendar clipping and `hideSelectedCheck` to retain background selection without check icons. Their lists fit the viewport with internal scrolling only when necessary. Ancestors must satisfy [UiSelect's fixed-position constraints](../Select/readme.md#keyboard-and-layout). Scrolling the page closes the calendar through UiDropdown's normal behavior.

Opening focuses one enabled day. Arrow keys move one day/week; Home/End move to the preferred week's edges; Page Up/Down move months, or years with Shift; Enter/Space select. Escape from the grid closes and returns focus to the text input. Escape in an open nested select closes that list first. A single grid day participates in the Tab sequence; changing the week preference preserves the focused date. Moving focus to a control outside the widget closes the calendar without stealing that control's focus. Disabled dates cannot be accepted by mouse, keyboard or text. Labels, pressed/current states, linked validation messages and keyboard instructions remain available to assistive technology. The dropdown fits the visible viewport and uses the shared palette, sizing and reduced-motion behavior.

## Date ranges

Use two shared DatePicker fields, each with its own model. Pass the opposite date as `range-anchor` and separately as the start field’s `max` or the end field’s `min`. An empty field opens on the other valid endpoint. Missing, invalid or out-of-bounds anchors leave single-date behavior unchanged. Screen readers receive descriptions for the opposite endpoint and the dates between the two values.
