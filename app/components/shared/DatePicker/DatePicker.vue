<template>
  <UiDatePicker
    ref="pickerRef"
    v-model="model"
    v-bind="props"
    :date-format="preferences.dateFormat"
    :locale="locale"
    :today="today ?? undefined"
    :week-starts-on="preferences.weekStartsOn"
    @input-state="emit('inputState', $event)"
    @open-change="refreshToday"
  />
</template>

<script
  lang="ts"
  setup
>
import { shallowRef, useTemplateRef } from "vue";

import type { UiDatePickerInputState } from "~/components/ui/DatePicker/types.js";
import type { DatePickerProps } from "./types.js";

import dateTime from "~/utils/dateTime/index.js";

import useDateTimePreferences from "~/composables/useDateTimePreferences.js";

import UiDatePicker from "~/components/ui/DatePicker/UiDatePicker.vue";

const props = withDefaults(defineProps<DatePickerProps>(), {
  labelVisible: true,
});
const model = defineModel<string | null>({
  required: true,
});
const emit = defineEmits<{
  inputState: [
    state: UiDatePickerInputState,
  ];
}>();
const { locale, preferences, timeZone } = useDateTimePreferences();
const today = shallowRef<string | null>(null);
const pickerRef = useTemplateRef("pickerRef");
/**
 * Refresh the calendar's today marker when its panel visibility changes.
 *
 * @description
 * Uses the account timezone while leaving canonical date-only values intact.
 * The UI picker waits one tick on opening before choosing its initial view.
 */
function refreshToday() {
  today.value = dateTime.getCalendarDate(new Date(), timeZone.value);
}
defineExpose({
  focus: () => pickerRef.value?.focus(),
});
</script>
