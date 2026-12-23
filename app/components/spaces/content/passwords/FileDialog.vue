<template>
  <UiDialog
    fullscreen="mobile"
    v-model="opened"
    :is-loading="publishing"
    @cancel="cancel"
  >
    <template #header="{ titleId }"
      ><h2 :id="titleId">
        {{ $t(`spaces.passwords.${props.mode}`) }}
      </h2></template
    >
    <form
      autocomplete="off"
      class="file"
      @submit.prevent
    >
      <fieldset :disabled="busy">
        <template v-if="props.mode === 'import'">
          <UiButton
            data-action-log="passwords.file.select"
            type="button"
            :disabled="busy"
            :icon="{
              icon: 'upload_file',
            }"
            @click="fileInput?.click()"
          >
            {{ t("chooseFile") }}
          </UiButton>
          <input
            accept=".csv,.better"
            hidden
            type="file"
            ref="fileInput"
            :aria-label="t('chooseFile')"
            @change="select"
          >
          <p
            class="text_small"
            role="status"
          >
            {{ file?.name ?? t("choose") }}
          </p>

          <template v-if="format === 'csv' && headers.length > 0">
            <UiButton
              data-action-log="passwords.import.mapping.toggle"
              no-background
              type="button"
              wrap-text
              :aria-expanded="mappingOpen"
              :disabled="busy"
              :icon="{
                icon: mappingOpen ? 'collapse' : 'expand',
              }"
              @click="mappingOpen = !mappingOpen"
            >
              {{ mappingOpen ? t("hideMapping") : t("configureMapping") }}
            </UiButton>

            <template v-if="mappingOpen">
              <p class="text_small">{{ t("mappingHelp") }}</p>
              <UiSelect
                label-visible
                listbox-fixed
                v-for="(name, index) in names"
                :key="name"
                :disabled="busy"
                :label="$t(`spaces.passwords.${name}`)"
                :model-value="selectedColumns[index] ?? null"
                :options="
                  name === 'password' ? columnOptions : optionalColumnOptions
                "
                :placeholder="t('chooseColumn')"
                :required="name === 'password'"
                @selected="setColumn(index, $event)"
              />
            </template>
            <p
              role="alert"
              v-if="hasDuplicateColumns"
            >
              {{ t("duplicateColumns") }}
            </p>
          </template>

          <UiCheckbox
            data-action-log="passwords.import.skip"
            v-model="skip"
            :disabled="busy"
            :label="t('skip')"
          />
        </template>
        <UiSelect
          label-visible
          listbox-fixed
          required
          v-else
          v-model="selectedFormat"
          :disabled="busy"
          :label="t('format')"
          :options="formatOptions"
        />

        <UiAlert
          type="info"
          v-if="props.mode === 'export' && bufferedDownload"
          >{{
            t("buffered")
          }}</UiAlert
        >
        <template v-if="format === 'better'">
          <UiAlert type="info">{{ t("separate") }}</UiAlert>
          <UiInput
            label-visible
            type="password"
            v-model="password"
            :autocomplete="props.mode === 'export' ? 'new-password' : 'off'"
            :disabled="busy"
            :label="t('password')"
          />

          <UiInput
            autocomplete="new-password"
            label-visible
            type="password"
            v-if="props.mode === 'export'"
            v-model="repeat"
            :disabled="busy"
            :label="t('repeat')"
          />
        </template>

        <UiAlert
          type="warning"
          v-if="format === 'csv' && props.mode === 'export'"
          >{{
            t("danger")
          }}</UiAlert
        >
      </fieldset>

      <p
        role="status"
        v-if="busy"
      >
        {{
          publishing
            ? t("publishing")
            : t("progress", {
                count: processed,
              })
        }}
      </p>
      <div
        role="status"
        v-if="preview"
      >
        <p>{{ t("summary", preview) }}</p>
        <p v-if="preview.valid > available">
          {{
            t("overflow", {
              available,
            })
          }}
        </p>
        <ul v-if="preview.invalid">
          <li
            v-for="err in preview.errors"
            :key="err.line"
          >
            {{
              t("record", {
                line: err.line,
              })
            }} — {{ t(err.reason) }}
          </li>
        </ul>
        <p v-if="preview.invalid > preview.errors.length">
          {{ t("truncated") }}
        </p>
      </div>

      <p
        role="alert"
        v-if="message"
      >
        {{ message }}
      </p>
    </form>

    <template #actions
      ><UiButton
        data-action-log="passwords.file.cancel"
        no-background
        :disabled="publishing"
        @click="cancel"
        >{{
          $t("action.cancel")
        }}</UiButton
      ></template
    >
    <template #primary-action
      ><UiButton
        :data-action-log="`passwords.${props.mode}.confirm`"
        :disabled="!ready"
        :is-loading="busy"
        @click="submit"
        >{{
          props.mode === "export"
            ? $t("action.download")
            : preview
              ? t("publish", {
                  count: preview.valid,
                })
              : t("preview")
        }}</UiButton
      ></template
    >
  </UiDialog>
</template>

<i18n
  lang="json"
  src="./FileDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  onBeforeUnmount,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { useI18n } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types.js";
import type { FileDialogProps } from "./types.js";

import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import passwordBackup from "~/utils/spaces/passwords/backup/index.js";
import createPasswordClient from "~/utils/spaces/passwords/client/index.js";
import passwordFiles from "~/utils/spaces/passwords/files/index.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const props = defineProps<FileDialogProps>();
const emit = defineEmits<{
  close: [];
  done: [];
}>();

const { t } = useI18n({
  useScope: "local",
});

const request = useSafeFetch();
const bufferedDownload = !("showSaveFilePicker" in globalThis);
const local = new AbortController();
const signal = AbortSignal.any([
  local.signal,
  props.session().signal,
]);

const opened = computed({
  get: () => true,
  set: (v) => {
    if (!v) {
      cancel();
    }
  },
});

const fileInput = useTemplateRef<HTMLInputElement>("fileInput");
const file = shallowRef<File | null>(null);
const busy = shallowRef(false);
const skip = shallowRef(true);
const password = shallowRef("");
const repeat = shallowRef("");
const message = shallowRef("");
const format = shallowRef(props.mode === "export" ? "better" : "");

const formatOptions = computed<UiSelectOption[]>(() => [
  {
    id: "better",
    name: t("secured"),
  },
  {
    id: "csv",
    name: t("plain"),
  },
]);

const selectedFormat = computed<UiSelectOption | null>({
  get: () =>
    formatOptions.value.find((option) => option.id === format.value) ?? null,
  set: (option) => {
    if (!option || busy.value || option.id === format.value) {
      return;
    }

    format.value = option.id;
    globalThis.betterActionLogger?.add("passwords.export.format");
  },
});

const names = [
  "login",
  "password",
  "description",
];

const headers = shallowRef<string[]>([]);
const columns = ref<number[]>([]);
const mappingOpen = shallowRef(false);
const columnOptions = computed<UiSelectOption[]>(() =>
  headers.value.map((header, index) => ({
    id: String(index),
    name: `${index + 1} · ${header}`,
  })),
);
const optionalColumnOptions = computed<UiSelectOption[]>(() => [
  {
    id: "-1",
    name: t("none"),
  },
  ...columnOptions.value,
]);
const selectedColumns = computed(() =>
  columns.value.map((column, index) =>
    column < 0 && names[index] !== "password"
      ? optionalColumnOptions.value[0]
      : columnOptions.value[column],
  ),
);
const hasDuplicateColumns = computed(() => {
  const mapped = columns.value.filter((index) => index >= 0);
  return new Set(mapped).size !== mapped.length;
});

const processed = shallowRef(0);

const publishing = shallowRef(false);
const preview = shallowRef<Awaited<
  ReturnType<typeof passwordFiles.inspect>
> | null>(null);

const available = computed(() => MAX_PASSWORD_ENTRIES - props.count);
const ready = computed(() => {
  if (busy.value || !format.value) {
    return false;
  }

  if (
    format.value === "better" &&
    (!password.value ||
      (props.mode === "export" && password.value !== repeat.value))
  ) {
    return false;
  }

  if (props.mode === "export") {
    return true;
  }

  if (!file.value) {
    return false;
  }

  if (
    format.value === "csv" &&
    ((columns.value[1] ?? -1) < 0 || hasDuplicateColumns.value)
  ) {
    return false;
  }

  return (
    !preview.value ||
    (preview.value.valid > 0 && preview.value.valid <= available.value)
  );
});

watch(
  [
    password,
    skip,
  ],
  () => {
    preview.value = null;
    message.value = "";
  },
);

watch(format, () => {
  password.value = "";
  repeat.value = "";
});

/**
 * Invalidate the import preview only when a column assignment changes.
 *
 * @param index - Position of the destination field in the import mapping
 * @param option - CSV column index or -1 for an omitted optional field
 */
function setColumn(index: number, option: UiSelectOption) {
  const column = Number(option.id);

  if (busy.value || columns.value[index] === column) {
    return;
  }

  columns.value[index] = column;
  preview.value = null;
  message.value = "";
  globalThis.betterActionLogger?.add("passwords.import.mapping");
}

function dispose() {
  local.abort();
  preview.value = null;
  file.value = null;
  password.value = "";
  repeat.value = "";
  headers.value = [];
}

function cancel() {
  if (signal.aborted || publishing.value) {
    return;
  }
  dispose();
  emit("close");
}

onBeforeUnmount(dispose);

/**
 * Identify the file by its header and suggest unambiguous CSV columns.
 *
 * @param event - Change event from the local file input
 */
async function select(event: Event) {
  if (
    busy.value ||
    signal.aborted ||
    !(event.target instanceof HTMLInputElement)
  ) {
    return;
  }

  const selected = event.target.files?.[0];
  // Allow another attempt with the same file after a failed import.
  event.target.value = "";

  file.value = null;
  preview.value = null;
  headers.value = [];
  columns.value = [];
  mappingOpen.value = false;
  format.value = "";
  message.value = "";
  password.value = "";

  if (!selected) {
    return;
  }

  busy.value = true;

  try {
    const secured = await passwordBackup.hasSignature(selected);
    signal.throwIfAborted();

    if (secured) {
      format.value = "better";
    } else {
      if (selected.name.toLowerCase().endsWith(".better")) {
        throw new Error("invalid");
      }

      const { default: passwordCsv } = await import(
        "~/utils/spaces/passwords/csv/index.js"
      );
      await passwordCsv.read(selected, signal, (row) => {
        headers.value = row;
        const namesLower = row.map((value) => value.toLowerCase());

        columns.value = names.map((key) => {
          const found = namesLower.indexOf(key);
          return found === namesLower.lastIndexOf(key) ? found : -1;
        });
        mappingOpen.value = columns.value.includes(-1);
        return false;
      });
      format.value = "csv";
    }
    signal.throwIfAborted();
    file.value = selected;
  } catch {
    if (!signal.aborted) {
      message.value = t("invalid");
    }
  } finally {
    busy.value = false;
  }
}

/**
 * Export the current revision or advance the two-pass import.
 *
 * @description
 * The first pass produces counts and safe errors. Confirmation reads the file
 * again and stages entries before publishing the entire batch. Once
 * publication begins, wait for the receipt before allowing the dialog to close.
 */
async function submit() {
  if (signal.aborted || !ready.value) {
    return;
  }

  busy.value = true;
  message.value = "";
  processed.value = 0;

  try {
    const { auth, api: owner } = props.session();
    const api = createPasswordClient(request, props.spaceId, signal);
    const advance = (n: number) => {
      processed.value = n;
    };

    if (props.mode === "export") {
      await passwordFiles.save(
        api,
        auth,
        format.value === "better",
        password.value,
        signal,
        advance,
      );
      signal.throwIfAborted();
      emit("close");
    } else if (file.value) {
      const options = {
        file: file.value,
        password: password.value,
        secured: format.value === "better",
        skip: skip.value,
        columns: columns.value,
      };
      const expected = preview.value;

      if (!expected) {
        const result = await passwordFiles.inspect(
          api,
          auth,
          options,
          signal,
          advance,
        );
        signal.throwIfAborted();
        preview.value = result;
        return;
      }

      await owner.runBatch(
        auth,
        {
          kind: "import",
          total: expected.valid,
          protection: null,
        },
        null,
        async (write) => {
          const inspected = await passwordFiles.inspect(
            api,
            auth,
            options,
            signal,
            advance,
            write,
          );

          if (
            inspected.valid !== expected.valid ||
            inspected.invalid !== expected.invalid ||
            inspected.duplicates !== expected.duplicates ||
            inspected.valid > available.value
          ) {
            throw new Error("409");
          }
        },
        advance,
        signal,
        () => {
          publishing.value = true;
        },
      );
      signal.throwIfAborted();
      emit("done");
    }
  } catch (error) {
    if (
      signal.aborted ||
      (error instanceof DOMException && error.name === "AbortError")
    ) {
      return;
    }

    message.value = t(
      error instanceof Error && error.message === "409"
        ? "stale"
        : props.mode === "import"
          ? "invalid"
          : "failed",
    );
  } finally {
    publishing.value = false;
    busy.value = false;
  }
}
</script>

<style scoped>
.file,
fieldset {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--s-4);
  min-width: 0;
}

.file {
  overflow-wrap: anywhere;
}

fieldset {
  border: 0;
}

[role="alert"] {
  color: var(--status-error);
}
</style>
