<template>
  <div class="protection">
    <UiCheckbox
      data-action-log="passwords.master.toggle"
      v-model="enabled"
      :disabled="pending"
      :label="
        t('use', {
          hint: enabled ? t('warning') : t('account'),
        })
      "
    />

    <template v-if="enabled">
      <UiInput
        autocomplete="new-password"
        label-visible
        type="password"
        v-model="master"
        :disabled="pending"
        :label="t('master')"
      />

      <UiInput
        autocomplete="new-password"
        label-visible
        type="password"
        v-model="repeat"
        :disabled="pending"
        :error="repeat && !isValid ? t('mismatch') : null"
        :label="t('repeat')"
      />
    </template>

    <p
      role="alert"
      v-if="error"
    >
      {{ error }}
    </p>
  </div>
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, onBeforeUnmount, shallowRef, watch } from "vue";
import { onBeforeRouteLeave, useEventListener, useI18n } from "#imports";

import type { PasswordCreationLookupResponse } from "~~/shared/apiResponses/spaces/values/passwords/index.js";
import type { PasswordVaultInitialProtection } from "~~/shared/types/spaces/values/passwords/index.js";

import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";

import passwordCrypto from "~/utils/spaces/passwords/crypto/index.js";

import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

const { t } = useI18n({
  useScope: "local",
});

const enabled = shallowRef(true);
const master = shallowRef("");
const repeat = shallowRef("");
const isValid = computed(
  () =>
    !enabled.value ||
    (master.value.length > 0 && master.value === repeat.value),
);
const error = shallowRef("");
const pending = shallowRef(false);

const request = useSafeFetch();
const life = usePasswordsUiStore().lifetime();

let controller = new AbortController();
let key: Uint8Array<ArrayBuffer> | null = null;

/**
 * Release secrets without erasing the reason a creation attempt failed.
 */
function clearSecrets() {
  master.value = "";
  repeat.value = "";
  key?.fill(0);
  key = null;
}

watch(enabled, () => {
  clearSecrets();
  error.value = "";
});

function dispose() {
  controller.abort();
  clearSecrets();
}

function leave() {
  dispose();
  controller = new AbortController();
}

onBeforeRouteLeave(leave);

useEventListener("pagehide", leave);

const unregister = life.register(dispose);

onBeforeUnmount(() => {
  dispose();
  unregister();
});

/**
 * Prepare a vault without sending the master password to the server.
 *
 * @description
 * The form owns the data key until creation succeeds or is abandoned. Only a
 * matching first opening may consume the handoff.
 * @return Creation hooks and initial values, or null on validation or key
 *   failure
 */
async function prepare() {
  error.value = "";

  if (!isValid.value) {
    return null;
  }

  const { signal } = controller;
  pending.value = true;

  try {
    const cryptoContextId = crypto.randomUUID();
    let values: PasswordVaultInitialProtection = {
      cryptoContextId,
      mode: "server",
      envelope: null,
      fingerprint: null,
    };

    if (enabled.value) {
      key = passwordCrypto.getRandomBytes(32);
      values = await passwordCrypto.protectKey(
        cryptoContextId,
        key,
        master.value,
        signal,
      );
    }

    signal.throwIfAborted();
    master.value = "";
    repeat.value = "";

    return {
      values,

      /**
       * Report a missing server key without exposing server configuration.
       *
       * @param reason - Safe creation failure reported by the service
       */
      failure(reason: string | undefined) {
        if (reason === "Server key unavailable") {
          error.value = t("unavailable");
        }
      },

      /**
       * Resolve an interrupted request by its original creation context.
       *
       * @return Created space ID or null when it cannot be confirmed
       */
      async resolve() {
        const result = await request<PasswordCreationLookupResponse>(
          passwordUrl("", "resolve"),
          {
            method: "POST",
            body: {
              cryptoContextId,
            },
            signal,
          },
          {
            onError: "silent",
          },
        );
        return result.ok ? result.data : null;
      },

      /**
       * Transfer the key to the first opening or discard it on failure.
       *
       * @param id - Created space ID, or null on failure
       * @return Cleanup for a cancelled navigation, if a key was transferred
       */
      finish(id: string | null) {
        pending.value = false;

        if (id && key && !signal.aborted) {
          const discard = life.prepare(id, cryptoContextId, key);
          key = null;
          return discard;
        }

        return clearSecrets();
      },
    };
  } catch {
    pending.value = false;
    clearSecrets();

    if (!signal.aborted) {
      error.value = t("failed");
    }

    return null;
  }
}

defineExpose({
  isValid,
  prepare,
  tutorial: () => t("tutorial"),
});
</script>

<style scoped>
.protection {
  display: grid;
  gap: var(--s-4);
}

[role="alert"] {
  color: var(--status-error);
}
</style>
