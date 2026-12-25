<template>
  <div
    class="date_picker"
    ref="rootRef"
    :class="{
      labelled: props.labelVisible,
    }"
    :style="{
      '--ui-date-picker-outline-color': outline,
    }"
  >
    <div class="field_row">
      <div
        class="text_field"
        ref="textFieldRef"
        @focusout="normalize"
      >
        <UiInput
          ref="inputRef"
          v-model="text"
          :autocomplete="props.autocomplete ?? 'off'"
          :disabled="props.disabled"
          :error="props.error ?? inputError"
          :label="props.label"
          :label-visible="props.labelVisible"
          :placeholder="placeholder"
          :submit-on-enter="true"
        />
      </div>
      <UiDropdown
        align="right"
        v-if="mounted"
        ref="dropdownRef"
        v-model:open="open"
        @open-change="emit('openChange', $event)"
      >
        <template #trigger="{ panelId }">
          <UiButton
            aria-haspopup="dialog"
            class="calendar_trigger"
            square
            ref="calendarTriggerRef"
            :aria-controls="panelId"
            :aria-expanded="open"
            :aria-label="
              t('open', {
                label: props.label,
              })
            "
            :disabled="props.disabled"
            :icon="{
              icon: 'calendar',
            }"
            @click="toggleCalendar"
          />
        </template>
        <section
          class="calendar"
          role="dialog"
          ref="calendarRef"
          :aria-label="props.label"
        >
          <div class="month_navigation">
            <UiButton
              size="--s-12"
              square
              :aria-label="t('previous')"
              :disabled="!canMove(-1)"
              :icon="{
                icon: 'arrow_back',
              }"
              @click="moveMonth(-1)"
            />
            <span
              aria-live="polite"
              :id="headingId"
              >{{
                heading
              }}</span
            >
            <UiButton
              size="--s-12"
              square
              :aria-label="t('next')"
              :disabled="!canMove(1)"
              :icon="{
                icon: 'arrow_back',
                rotateTurn: 0.5,
              }"
              @click="moveMonth(1)"
            />
          </div>
          <div class="date_fields">
            <UiSelect
              fit-content
              hide-selected-check
              listbox-fixed
              :label="t('day')"
              :model-value="
                dayOptions.find((option) => option.id === view.slice(8)) ?? null
              "
              :options="dayOptions"
              @selected="changeDay"
            />
            <UiSelect
              hide-selected-check
              listbox-fixed
              :label="t('month')"
              :model-value="
                monthOptions.find((option) => option.id === view.slice(5, 7)) ??
                null
              "
              :options="monthOptions"
              :selected-name="shortMonthName"
              @selected="changeMonth"
            />
            <UiSelect
              fit-content
              hide-selected-check
              listbox-align="right"
              listbox-fixed
              :label="t('year')"
              :model-value="
                yearOptions.find((option) => option.id === view.slice(0, 4)) ??
                null
              "
              :options="yearOptions"
              @selected="changeYear"
            />
          </div>
          <p
            class="a11y_visible"
            :id="keyboardHintId"
          >
            {{ t("keyboard_hint") }}
          </p>
          <table
            class="calendar_grid"
            ref="gridRef"
            :aria-describedby="keyboardHintId"
            :aria-labelledby="headingId"
          >
            <thead>
              <tr>
                <th
                  scope="col"
                  v-for="weekday in weekdays"
                  :key="weekday.long"
                >
                  <abbr :title="weekday.long">{{ weekday.short }}</abbr>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(week, weekIndex) in weeks"
                :key="weekIndex"
              >
                <td
                  v-for="(day, dayIndex) in week"
                  :key="day ?? dayIndex"
                >
                  <UiButton
                    class="day_button"
                    size="--s-12"
                    v-if="day"
                    :aria-current="day === currentToday ? 'date' : undefined"
                    :aria-label="dayLabel(day)"
                    :aria-pressed="day === model"
                    :class="{
                      outside:
                        day.slice(0, 7) !== view.slice(0, 7) &&
                        day !== rangeAnchor &&
                        !insideRange(day),
                      in_range: insideRange(day),
                    }"
                    :data-calendar-date="day"
                    :disabled="!allowed(day)"
                    :is-active="day === model"
                    :no-background="day !== model && day !== rangeAnchor"
                    :no-border="day !== currentToday"
                    :tabindex="day === focused ? 0 : -1"
                    @click="choose(day)"
                    @focus="focused = day"
                    @keydown="onDayKeydown($event, day)"
                  >
                    {{ Number(day.slice(8)) }}
                  </UiButton>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </UiDropdown>
      <UiButton
        class="calendar_trigger"
        disabled
        square
        v-else
        :aria-label="
          t('open', {
            label: props.label,
          })
        "
        :icon="{
          icon: 'calendar',
        }"
      />
    </div>
  </div>
</template>

<i18n
  lang="json"
  src="./UiDatePicker.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onMounted,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { useEventListener, useI18n } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types.js";
import type { UiDatePickerInputState, UiDatePickerProps } from "./types.js";

import dateTime from "~/utils/dateTime/index.js";

import useUiPalette from "~/composables/useUiPalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const DATE_DIGIT = /\d/;
const DATE_DIGITS = /\d/g;
const TRAILING_DATE_SEPARATORS = /\D+$/;

const props = withDefaults(defineProps<UiDatePickerProps>(), {
  labelVisible: true,
  weekStartsOn: "locale",
});
const model = defineModel<string | null>({
  required: true,
});
const emit = defineEmits<{
  inputState: [
    state: UiDatePickerInputState,
  ];
  openChange: [
    open: boolean,
  ];
}>();
const { t } = useI18n({
  useScope: "local",
});
const palette = useUiPalette({}, "neutral");
const outline = computed(() => `var(--plt-${palette.value}-border-focus)`);
const rootRef = useTemplateRef<HTMLElement>("rootRef");
useEventListener(rootRef, "keydown", onRootKeydown);
useEventListener(rootRef, "focusout", onRootFocusOut);
const calendarRef = useTemplateRef<HTMLElement>("calendarRef");
useEventListener(calendarRef, "keydown", onRootKeydown);
const textFieldRef = useTemplateRef<HTMLElement>("textFieldRef");
useEventListener(textFieldRef, "input", __maskDateInput, {
  capture: true,
});
useEventListener(textFieldRef, "beforeinput", __beforeDateInput, {
  capture: true,
});
useEventListener(textFieldRef, "compositionstart", __rememberDateSelection, {
  capture: true,
});
let selectionBeforeEdit: {
  start: number;
  end: number;
  direction: "forward" | "backward" | "none";
} | null = null;
const inputRef = useTemplateRef("inputRef");
const calendarTriggerRef = useTemplateRef("calendarTriggerRef");
const dropdownRef = useTemplateRef("dropdownRef");
const gridRef = useTemplateRef<HTMLElement>("gridRef");
const headingId = useId();
const keyboardHintId = useId();
const mounted = shallowRef(false);
const open = shallowRef(false);
const today = shallowRef("2000-01-01");
const currentToday = computed(() => props.today ?? today.value);
const minimum = computed(() =>
  props.min && dateTime.calendarDateParts(props.min) ? props.min : "0001-01-01",
);
const maximum = computed(() =>
  props.max && dateTime.calendarDateParts(props.max) ? props.max : "9999-12-31",
);
const minimumYear = computed(() => Number(minimum.value.slice(0, 4)));
const maximumYear = computed(() => Number(maximum.value.slice(0, 4)));
// A draft keeps the format in which it began until it becomes valid. Changing
// account preferences must not reinterpret unfinished day/month input.
const inputOptions = shallowRef({
  locale: props.locale,
  dateFormat: props.dateFormat,
});
const format = (value: string | null) =>
  value ? (dateTime.formatDate(value, inputOptions.value) ?? "") : "";
const text = shallowRef(format(model.value));
const parsed = computed(() =>
  dateTime.parseDate(text.value, inputOptions.value, {
    min: minimum.value,
    max: maximum.value,
  }),
);
const allowed = (value: string) =>
  Boolean(dateTime.calendarDateParts(value)) &&
  value >= minimum.value &&
  value <= maximum.value;
const valid = computed(() => parsed.value.valid);
const rangeAnchor = computed(() =>
  props.rangeAnchor && allowed(props.rangeAnchor) ? props.rangeAnchor : null,
);

/**
 * Distinguish intermediate dates from the two filled endpoint buttons.
 *
 * @param day - Canonical date of a calendar cell
 * @return Whether the day lies strictly between the accepted endpoints
 */
function insideRange(day: string) {
  const anchor = rangeAnchor.value;
  const selected = model.value;
  if (!(anchor && selected && valid.value)) {
    return false;
  }

  return (anchor < day && day < selected) || (selected < day && day < anchor);
}

const inputError = computed(() =>
  parsed.value.error ? t(`invalid_${parsed.value.error}`) : null,
);
const placeholder = computed(() => {
  const fields = {
    day: t("placeholder_day"),
    month: t("placeholder_month"),
    year: t("placeholder_year"),
  };
  const { dateFormat, locale } = inputOptions.value;
  if (dateFormat !== "locale" && dateFormat !== "long") {
    return dateFormat
      .replace("dd", fields.day)
      .replace("MM", fields.month)
      .replace("yyyy", fields.year);
  }
  const parts = new Intl.DateTimeFormat(locale, {
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: "UTC",
    day: dateFormat === "long" ? "numeric" : "2-digit",
    month: dateFormat === "long" ? "long" : "2-digit",
    year: "numeric",
  }).formatToParts(new Date("2006-11-22T12:00:00.000Z"));
  return parts
    .map((part, index) => {
      if (
        part.type === "day" ||
        part.type === "month" ||
        part.type === "year"
      ) {
        return fields[part.type];
      }
      return index === parts.length - 1 ? "" : part.value;
    })
    .join("");
});

/**
 * Map a native caret position across inserted date separators.
 *
 * @param input - Text before masking
 * @param position - Native selection endpoint
 * @param masked - Text after masking, with the same digit sequence
 * @param forward - Whether a forward deletion should cross a restored separator
 * @return Selection endpoint in the masked text
 */
function __mapDatePosition(
  input: string,
  position: number,
  masked: string,
  forward: boolean,
): number {
  const prefix = input.slice(0, position).normalize("NFKC");
  const digits = prefix.match(DATE_DIGITS)?.length ?? 0;
  let endpoint = 0;
  let count = 0;
  while (endpoint < masked.length && count < digits) {
    if (DATE_DIGIT.test(masked[endpoint] ?? "")) {
      count += 1;
    }
    endpoint += 1;
  }
  let trailing =
    prefix.length - prefix.replace(TRAILING_DATE_SEPARATORS, "").length;
  while (
    endpoint < masked.length &&
    !DATE_DIGIT.test(masked[endpoint] ?? "") &&
    (forward || trailing > 0)
  ) {
    endpoint += 1;
    trailing -= 1;
  }
  return endpoint;
}

/**
 * Remember the selection before a native edit or an IME composition starts.
 *
 * @param event - Event from the date field
 */
function __rememberDateSelection(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) {
    return;
  }
  selectionBeforeEdit = {
    start: event.target.selectionStart ?? 0,
    end: event.target.selectionEnd ?? 0,
    direction: event.target.selectionDirection ?? "none",
  };
}

/**
 * Reject a disallowed insertion before it changes the native field.
 *
 * @description
 * Selection replacement is evaluated as the complete resulting draft, allowing
 * edits in a full field. Uncancelable edits and IME completion use the input
 * fallback instead; ongoing composition must not be interrupted.
 *
 * @param event - Native beforeinput event
 */
function __beforeDateInput(event: Event) {
  if (
    !(event instanceof InputEvent) ||
    event.isComposing ||
    !(event.target instanceof HTMLInputElement)
  ) {
    return;
  }
  __rememberDateSelection(event);
  if (!(event.cancelable && event.inputType.startsWith("insert"))) {
    return;
  }
  const data = event.data ?? event.dataTransfer?.getData("text/plain");
  if (data === undefined || data === null) {
    return;
  }
  const input = event.target;
  const candidate =
    input.value.slice(0, input.selectionStart ?? 0) +
    data +
    input.value.slice(input.selectionEnd ?? 0);
  if (dateTime.maskDate(candidate, inputOptions.value) === null) {
    event.preventDefault();
    selectionBeforeEdit = null;
  }
}

/**
 * Mask the native edit before UiInput's v-model reads it, retaining the caret.
 *
 * @description
 * Capture runs before the input's own listener, so parsing never sees an
 * intermediate unmasked value. Unsupported edits restore the accepted draft
 * and selection without notifying v-model. IME composition is left to Vue;
 * its final input applies the same guard. All listeners belong to this field.
 *
 * @param event - Native input event from the date text field
 */
function __maskDateInput(event: Event) {
  const input = event.target;
  if (
    !(input instanceof HTMLInputElement) ||
    (event instanceof InputEvent && event.isComposing)
  ) {
    return;
  }
  const original = input.value;
  const masked = dateTime.maskDate(original, inputOptions.value);
  const start = input.selectionStart ?? original.length;
  const end = input.selectionEnd ?? start;
  const direction = input.selectionDirection ?? "none";
  const previousSelection = selectionBeforeEdit;
  selectionBeforeEdit = null;
  if (masked === null) {
    input.value = text.value;
    input.setSelectionRange(
      previousSelection?.start ?? Math.min(start, text.value.length),
      previousSelection?.end ?? Math.min(end, text.value.length),
      previousSelection?.direction ?? direction,
    );
    event.stopImmediatePropagation();
    return;
  }
  if (original === masked) {
    return;
  }
  const forward =
    event instanceof InputEvent &&
    event.inputType === "deleteContentForward" &&
    start === end;
  input.value = masked;
  input.setSelectionRange(
    __mapDatePosition(original, start, masked, forward),
    __mapDatePosition(original, end, masked, forward),
    direction,
  );
}
const clamp = (value: string) =>
  value < minimum.value
    ? minimum.value
    : value > maximum.value
      ? maximum.value
      : value;
const view = shallowRef(
  clamp(
    model.value && dateTime.calendarDateParts(model.value)
      ? model.value
      : currentToday.value,
  ),
);
const focused = shallowRef(view.value);
const month = computed(() =>
  dateTime.getCalendarMonth(view.value, props.locale, props.weekStartsOn),
);
watch(
  () => month.value.firstDay,
  async () => {
    // Moving a date between table rows can detach its focused button.
    if (open.value && gridRef.value?.contains(document.activeElement)) {
      await focusDay();
    }
  },
);
const weeks = computed(() =>
  Array.from(
    {
      length: 6,
    },
    (_, index) => month.value.days.slice(index * 7, index * 7 + 7),
  ),
);
const monthOptions = computed(() =>
  Array.from(
    {
      length: 12,
    },
    (_, index) => ({
      id: String(index + 1).padStart(2, "0"),
      name: new Intl.DateTimeFormat(props.locale, {
        month: "long",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(2006, index, 1))),
    }),
  ).filter((option) => {
    const prefix = `${view.value.slice(0, 4)}-${option.id}`;
    return (
      prefix >= minimum.value.slice(0, 7) && prefix <= maximum.value.slice(0, 7)
    );
  }),
);
const dayOptions = computed(() =>
  month.value.days
    .filter((day): day is string =>
      Boolean(
        day && day.slice(0, 7) === view.value.slice(0, 7) && allowed(day),
      ),
    )
    .map((day) => ({
      id: day.slice(8),
      name: String(Number(day.slice(8))),
    })),
);
const YEAR_OPTIONS_COUNT = 150;
const yearOptions = computed(() => {
  const currentYear = Number(currentToday.value.slice(0, 4));
  const firstYear = Math.max(
    1,
    currentYear - YEAR_OPTIONS_COUNT + 1,
    minimumYear.value,
  );
  const lastYear = Math.min(currentYear, maximumYear.value);
  const years = Array.from(
    {
      length: Math.max(0, lastYear - firstYear + 1),
    },
    (_, index) => lastYear - index,
  );
  const viewedYear = Number(view.value.slice(0, 4));
  // Keep an existing date visible even when it is outside the shortcut range.
  if (!years.includes(viewedYear)) {
    years.push(viewedYear);
    years.sort((left, right) => right - left);
  }
  return years.map((year) => ({
    id: String(year).padStart(4, "0"),
    name: String(year),
  }));
});
const shortMonthName = computed(() =>
  new Intl.DateTimeFormat(props.locale, {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${view.value}T12:00:00.000Z`)),
);
const heading = computed(() =>
  new Intl.DateTimeFormat(props.locale, {
    month: "long",
    year: "numeric",
    calendar: "gregory",
    timeZone: "UTC",
  }).format(new Date(`${view.value}T12:00:00.000Z`)),
);
const weekdays = computed(() =>
  Array.from(
    {
      length: 7,
    },
    (_, index) => {
      const date = new Date(
        Date.UTC(2026, 10, 1 + ((month.value.firstDay + index) % 7)),
      );
      return {
        short: new Intl.DateTimeFormat(props.locale, {
          weekday: "short",
          timeZone: "UTC",
        }).format(date),
        long: new Intl.DateTimeFormat(props.locale, {
          weekday: "long",
          timeZone: "UTC",
        }).format(date),
      };
    },
  ),
);

/**
 * Announce the opposite endpoint and shading independently of color.
 *
 * @param value - Canonical day represented by the button
 * @return Localized date with its role in a paired selection
 */
function dayLabel(value: string) {
  const date =
    dateTime.formatDate(value, {
      locale: props.locale,
      dateFormat: "long",
    }) ?? value;
  if (value === rangeAnchor.value) {
    return t("range_anchor", {
      date,
    });
  }
  return insideRange(value)
    ? t("in_range", {
        date,
      })
    : date;
}

onMounted(() => {
  today.value = dateTime.getCalendarDate(new Date()) ?? "2000-01-01";
  mounted.value = true;
});
watch(
  [
    text,
    valid,
    model,
  ],
  () => {
    emit("inputState", {
      valid: valid.value,
      dirty: text.value !== format(model.value),
    });
  },
  {
    immediate: true,
    // Parent forms must see invalid draft state before a same-tick save.
    flush: "sync",
  },
);
watch(
  [
    text,
    valid,
  ],
  () => {
    if (valid.value && parsed.value.value !== model.value) {
      model.value = parsed.value.value;
    }
  },
  {
    flush: "sync",
  },
);
watch(model, (value) => {
  if (!(valid.value && parsed.value.value === value)) {
    text.value = format(value);
  }
});
watch(
  () =>
    [
      props.locale,
      props.dateFormat,
    ] as const,
  () => {
    if (!valid.value) {
      return;
    }
    inputOptions.value = {
      locale: props.locale,
      dateFormat: props.dateFormat,
    };
    text.value = format(model.value);
  },
);
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      open.value = false;
    }
  },
);

/**
 * Keep focus on one enabled day without completing work after closure.
 *
 * @return Completion of the scheduled focus operation
 */
async function focusDay() {
  await nextTick();
  if (open.value) {
    gridRef.value
      ?.querySelector<HTMLButtonElement>(
        `button[data-calendar-date="${focused.value}"]`,
      )
      ?.focus({
        preventScroll: true,
      });
  }
}
async function toggleCalendar() {
  if (props.disabled) {
    return;
  }
  const opening = !open.value;
  if (opening) {
    today.value = dateTime.getCalendarDate(new Date()) ?? today.value;
  }
  dropdownRef.value?.toggle();
  if (!opening) {
    return;
  }
  // Allow the application wrapper to refresh its timezone-specific today.
  await nextTick();
  if (!open.value) {
    return;
  }
  const accepted =
    model.value && dateTime.calendarDateParts(model.value) ? model.value : null;
  view.value = clamp(
    (valid.value ? parsed.value.value : null) ??
      accepted ??
      rangeAnchor.value ??
      currentToday.value,
  );
  focused.value = view.value;
  await focusDay();
}
function normalize() {
  if (!valid.value) {
    return;
  }
  inputOptions.value = {
    locale: props.locale,
    dateFormat: props.dateFormat,
  };
  text.value = format(model.value);
}
/**
 * Commit a calendar selection and return focus to its opening button.
 *
 * @description
 * Focusing the text input after selection would open the mobile keyboard.
 * The calendar button retains an accessible tab stop without entering text.
 *
 * @param value - Accepted canonical date, or null to clear the date.
 * @return Completion of closing the calendar and restoring button focus.
 */
async function choose(value: string | null) {
  if (props.disabled || (value !== null && !allowed(value))) {
    return;
  }
  model.value = value;
  inputOptions.value = {
    locale: props.locale,
    dateFormat: props.dateFormat,
  };
  text.value = format(value);
  open.value = false;
  await nextTick();
  calendarTriggerRef.value?.focus();
}
const monthTarget = (offset: number) =>
  clamp(
    dateTime.shiftCalendarDate(view.value, 0, offset) ??
      (offset < 0 ? minimum.value : maximum.value),
  );
const canMove = (offset: number) =>
  monthTarget(offset).slice(0, 7) !== view.value.slice(0, 7);
async function moveMonth(offset: number) {
  view.value = monthTarget(offset);
  focused.value = view.value;
  await focusDay();
}
/**
 * Navigate to a month or year while retaining the nearest valid day.
 *
 * @param months - Signed month offset from the currently viewed date
 */
function __changeCalendarPeriod(months: number) {
  const candidate = dateTime.shiftCalendarDate(view.value, 0, months);
  if (!candidate) {
    return;
  }
  view.value = clamp(candidate);
  focused.value = view.value;
}
function changeMonth(option: UiSelectOption) {
  if (!monthOptions.value.some((item) => item.id === option.id)) {
    return;
  }
  __changeCalendarPeriod(Number(option.id) - Number(view.value.slice(5, 7)));
}
function changeYear(option: UiSelectOption) {
  if (!yearOptions.value.some((item) => item.id === option.id)) {
    return;
  }
  __changeCalendarPeriod(
    (Number(option.id) - Number(view.value.slice(0, 4))) * 12,
  );
}
function changeDay(option: UiSelectOption) {
  if (!dayOptions.value.some((item) => item.id === option.id)) {
    return;
  }
  choose(`${view.value.slice(0, 8)}${option.id}`);
}
/**
 * Dismiss the calendar when keyboard focus moves to another field.
 *
 * @description
 * Keep the next control focused rather than restoring the calendar trigger.
 * A null destination can come from window blur or UiButton's click cleanup;
 * neither proves that focus moved outside the widget.
 *
 * @param event - Focus transition bubbling from the input or calendar panel
 */
function onRootFocusOut(event: FocusEvent) {
  if (
    open.value &&
    event.relatedTarget instanceof Node &&
    !rootRef.value?.contains(event.relatedTarget)
  ) {
    open.value = false;
  }
}
function onRootKeydown(event: KeyboardEvent) {
  if (!open.value) {
    return;
  }
  if (event.key === "Escape") {
    // Nested selects consume their own Escape first. Handle the calendar at
    // its panel boundary before UiDropdown restores the opening button.
    event.preventDefault();
    event.stopPropagation();
    open.value = false;
    inputRef.value?.focus();
  } else if (
    event.key === "Enter" &&
    event.target instanceof HTMLInputElement
  ) {
    event.preventDefault();
    event.stopPropagation();
    if (valid.value) {
      choose(parsed.value.value);
    }
  }
}
/**
 * Move the active day by calendar units while retaining the grid tab stop.
 *
 * @param event - Grid day keyboard event
 * @param day - Currently focused canonical date
 */
function onDayKeydown(event: KeyboardEvent, day: string) {
  const weekday =
    (new Date(`${day}T12:00:00.000Z`).getUTCDay() - month.value.firstDay + 7) %
    7;
  let candidate: string | null;
  switch (event.key) {
    case "ArrowLeft":
      candidate = dateTime.shiftCalendarDate(day, -1);
      break;
    case "ArrowRight":
      candidate = dateTime.shiftCalendarDate(day, 1);
      break;
    case "ArrowUp":
      candidate = dateTime.shiftCalendarDate(day, -7);
      break;
    case "ArrowDown":
      candidate = dateTime.shiftCalendarDate(day, 7);
      break;
    case "Home":
      candidate = dateTime.shiftCalendarDate(day, -weekday);
      break;
    case "End":
      candidate = dateTime.shiftCalendarDate(day, 6 - weekday);
      break;
    case "PageUp":
      candidate = dateTime.shiftCalendarDate(day, 0, event.shiftKey ? -12 : -1);
      break;
    case "PageDown":
      candidate = dateTime.shiftCalendarDate(day, 0, event.shiftKey ? 12 : 1);
      break;
    case "Enter":
    case " ":
      event.preventDefault();
      event.stopPropagation();
      choose(day);
      return;
    default:
      return;
  }
  event.preventDefault();
  event.stopPropagation();
  if (!candidate) {
    return;
  }
  focused.value = clamp(candidate);
  view.value = focused.value;
  focusDay();
}
defineExpose({
  focus: () => inputRef.value?.focus(),
});
</script>

<style scoped>
.date_picker {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
  .field_row {
    display: flex;
    align-items: flex-start;
    gap: var(--s-3);
  }
  .text_field {
    min-width: 0;
    flex: 1;
  }
  &.labelled .calendar_trigger {
    margin-top: calc(1lh + var(--s-3));
  }
}
.calendar {
  display: flex;
  flex-direction: column;
  gap: var(--s-5);
  padding: var(--s-3);
  .month_navigation {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
  }
  .date_fields {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr) max-content;
    gap: var(--s-3);
  }
  .calendar_grid {
    width: 100%;
    table-layout: fixed;
    border-spacing: var(--s-1);
  }
  th {
    font-size: var(--s-7);
    font-weight: normal;
    text-align: center;
  }
  abbr {
    text-decoration: none;
  }
  .day_button {
    min-width: 0;
    padding-inline: var(--s-0);
    &.in_range:not(:disabled, :hover, :active, :focus-visible) {
      background-color: color-mix(
        in srgb,
        var(--ui-button-bg-active) 24%,
        transparent
      );
    }
    &.outside:not(.active, :disabled, :hover, :active, :focus-visible) {
      color: var(--plt-neutral-text-disabled);
    }
    &[aria-current="date"] {
      border-color: var(--ui-date-picker-outline-color);
    }
  }
}
</style>
