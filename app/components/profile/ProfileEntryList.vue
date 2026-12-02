<template>
  <fieldset class="profile_entries">
    <legend><h3>{{ props.title }}</h3></legend>
    <p
      class="text_small"
      v-if="props.editing"
    >
      {{
        t("limit", {
          max: MAX_PROFILE_ENTRIES,
        })
      }}
    </p>
    <div
      class="profile_fields"
      v-if="visibleRows.length"
      ref="rowsRef"
    >
      <div
        class="profile_entry"
        v-for="(row, index) in visibleRows"
        :key="row.key"
        :class="{
          editing: props.editing,
          with_icon: Boolean(entryIcon),
        }"
      >
        <UiIcon
          class="profile_entry_icon"
          v-if="entryIcon"
          :icon="entryIcon"
        />
        <template v-if="props.editing">
          <UiInput
            :error="props.errors[`${props.kind}.${index}.label`] ?? null"
            :label="t('label')"
            :label-visible="true"
            :max-length="MAX_PROFILE_LABEL_LENGTH"
            :model-value="row.label"
            :placeholder="$t('profile.empty')"
            @update:model-value="update(row.key, 'label', $event)"
          />
          <UiInput
            :error="props.errors[`${props.kind}.${index}.value`] ?? null"
            :label="t(`value.${props.kind}`)"
            :label-visible="true"
            :model-value="row.value"
            :submit-on-enter="true"
            @update:model-value="update(row.key, 'value', $event)"
          />
          <UiButton
            class="profile_entry_remove"
            palette="red"
            :aria-label="
              t('remove', {
                title: props.title,
                index: index + 1,
              })
            "
            :data-action-log="`profile.${props.kind}.remove`"
            :icon="{
              icon: 'close',
            }"
            :no-background="true"
            :no-border="true"
            :square="true"
            :use-thematic-palette="false"
            @click="remove(row.key, index)"
          />
        </template>
        <p
          class="profile_entry_text"
          v-else
        >
          <strong v-if="row.label">{{ row.label }}: </strong>
          <a
            :data-action-log="`profile.${props.kind}.open`"
            :href="__getEntryHref(row.value)"
            :rel="props.kind === 'links' ? 'noopener noreferrer' : undefined"
            :target="props.kind === 'links' ? '_blank' : undefined"
            >{{
              row.value
            }}</a
          >
        </p>
      </div>
    </div>
    <UiButton
      class="profile_entry_add"
      v-if="props.editing"
      ref="addRef"
      :data-action-log="`profile.${props.kind}.add`"
      :disabled="rows.length >= MAX_PROFILE_ENTRIES"
      :icon="{
        icon: 'add',
      }"
      @click="add"
      >{{
        t("add")
      }}</UiButton
    >
    <p
      class="profile_error"
      role="alert"
      v-if="props.editing && props.errors[props.kind]"
    >
      {{ props.errors[props.kind] }}
    </p>
    <p v-if="!props.editing && visibleRows.length === 0">
      {{ $t("profile.empty") }}
    </p>
  </fieldset>
</template>
<i18n
  lang="json"
  src="./ProfileEntryList.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { computed, nextTick, shallowRef, useTemplateRef } from "vue";
import { useI18n } from "#imports";

import type { ProfileEntry } from "~~/shared/types/profile.js";

import {
  MAX_PROFILE_ENTRIES,
  MAX_PROFILE_LABEL_LENGTH,
} from "~~/shared/constants/profile.js";

import hasEntryValue from "~~/shared/helpers/profile/hasEntryValue.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

const LINK_PROTOCOL_REGEX = /^[a-z][a-z\d+.-]*:/iu;
const LINK_HOST_PORT_REGEX =
  /^(?:localhost|[^:/?#\s]+\.[^:/?#\s]+):\d+(?:[/?#]|$)/iu;

const props = defineProps<{
  kind: "emails" | "phones" | "links";
  title: string;
  editing: boolean;
  errors: Record<string, string>;
}>();
const model = defineModel<ProfileEntry[]>({
  required: true,
});
const { t } = useI18n({
  useScope: "local",
});
let nextKey = 0;
const rows = shallowRef(
  model.value.map((entry) => ({
    key: nextKey++,
    label: entry.label ?? "",
    value: entry.value,
  })),
);
const visibleRows = computed(() =>
  props.editing ? rows.value : rows.value.filter(hasEntryValue),
);
const rowsRef = useTemplateRef<HTMLElement>("rowsRef");
const addRef = useTemplateRef<InstanceType<typeof UiButton>>("addRef");
const entryIcon = computed(
  () =>
    (
      ({
        emails: "mail",
        phones: "call",
        links: "link",
      }) as const
    )[props.kind],
);

/**
 * Build a contact destination without changing the entered value.
 *
 * @description
 * Scheme-less web addresses use HTTPS. Explicit protocols remain unchanged;
 * a numeric host port is not a protocol.
 *
 * @param value - Original contact value
 * @return Navigation destination for the contact kind
 */
function __getEntryHref(value: string): string {
  if (props.kind === "emails") {
    return `mailto:${value}`;
  }
  if (props.kind === "phones") {
    return `tel:${value}`;
  }
  if (LINK_PROTOCOL_REGEX.test(value) && !LINK_HOST_PORT_REGEX.test(value)) {
    return value;
  }
  return value.startsWith("//") ? `https:${value}` : `https://${value}`;
}

/**
 * Publish list values while keeping editor-only row keys out of the DTO.
 */
function publish() {
  model.value = rows.value.map((row) => ({
    label: row.label || null,
    value: row.value,
  }));
}

/**
 * Update a row without replacing its identity or losing input focus.
 *
 * @param key - Local row identity
 * @param field - Edited field
 * @param value - Entered text
 */
function update(key: number, field: "label" | "value", value: string) {
  if (!props.editing) {
    return;
  }
  rows.value = rows.value.map((row) =>
    row.key === key
      ? {
          ...row,
          [field]: value,
        }
      : row,
  );
  publish();
}

/**
 * Add a bounded empty row and focus its label.
 */
async function add() {
  if (!props.editing || rows.value.length >= MAX_PROFILE_ENTRIES) {
    return;
  }
  rows.value = [
    ...rows.value,
    {
      key: nextKey++,
      label: "",
      value: "",
    },
  ];
  publish();
  await nextTick();
  rowsRef.value
    ?.querySelectorAll<HTMLInputElement>("input")
    .item((rows.value.length - 1) * 2)
    ?.focus();
}

/**
 * Remove a draft row and move focus to its successor or the add button.
 *
 * @param key - Local row identity
 * @param index - Removed row's visual position
 */
async function remove(key: number, index: number) {
  if (!props.editing) {
    return;
  }
  rows.value = rows.value.filter((row) => row.key !== key);
  publish();
  await nextTick();
  const target = rowsRef.value
    ?.querySelectorAll<HTMLInputElement>("input")
    .item(Math.min(index, rows.value.length - 1) * 2);
  if (target) {
    target.focus();
  } else {
    addRef.value?.focus();
  }
}
</script>
<style scoped>
fieldset {
  padding: 0;
  margin: 0;
  border: 0;
  min-width: 0;
}
legend {
  padding: 0;
  margin-bottom: var(--s-5);
  font-weight: 600;
}
</style>
