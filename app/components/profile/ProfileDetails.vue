<template>
  <form
    class="profile_section"
    novalidate
    ref="formRef"
    @submit.prevent="saveProfile"
  >
    <template v-if="saved && draft">
      <ProfileSectionHeader
        :editing="editing"
        :is-saving="isSaving"
        :title="
          t('title', {
            username: user?.username ?? '',
          })
        "
        @cancel="cancel"
        @edit="editProfile"
      />
      <UiSubsections>
        <div class="profile_identity">
          <ProfileAvatarEditor
            v-model:file="avatarFile"
            v-model:action="avatarAction"
            :disabled="isSaving"
            :editing="editing"
            :saved="saved.avatar"
          />
          <div
            class="profile_fields"
            v-if="editing"
          >
            <UiInput
              autocomplete="name"
              v-model="fullname"
              :error="errors['fullname'] ?? null"
              :label="t('fullname')"
              :label-visible="true"
              :max-length="MAX_PROFILE_FULLNAME_LENGTH"
              :placeholder="$t('profile.empty')"
              :submit-on-enter="true"
            />
            <DatePicker
              autocomplete="bday"
              min="0001-01-01"
              v-model="birthDate"
              :disabled="isSaving"
              :error="
                birthDateInputState.valid ? (errors['birthDate'] ?? null) : null
              "
              :label="t('birth_date')"
              :max="maximumBirthDate"
              @focusin="refreshBirthDateLimit"
              @input-state="updateBirthDateInputState"
            />
            <UiSelect
              :highlight="Boolean(errors['gender'])"
              :label="t('gender')"
              :label-visible="true"
              :model-value="selectedGender"
              :options="genderOptions"
              @selected="selectGender"
            />
          </div>
          <dl
            class="profile_fields"
            v-else
          >
            <div class="profile_value">
              <dt>{{ t("fullname") }}:</dt>
              <dd>{{ saved.fullname || $t("profile.empty") }}</dd>
            </div>
            <div class="profile_value">
              <dt>{{ t("birth_date") }}:</dt>
              <dd>
                <DateTimeDisplay
                  kind="date"
                  :empty-label="$t('profile.empty')"
                  :value="saved.birthDate"
                />
              </dd>
            </div>
            <div class="profile_value">
              <dt>{{ t("gender") }}:</dt>
              <dd>{{ t(saved.gender ?? "unspecified") }}</dd>
            </div>
          </dl>
        </div>
        <section
          class="profile_about"
          :aria-labelledby="aboutTitleId"
        >
          <h3 :id="aboutTitleId">{{ t("about") }}</h3>
          <UiTextArea
            v-if="editing"
            v-model="about"
            :error="errors['about'] ?? null"
            :label="t('about')"
            :max-length="MAX_PROFILE_ABOUT_LENGTH"
            :placeholder="$t('profile.empty')"
            :rows="5"
            :save-on-enter="false"
          />
          <p
            class="profile_about_text"
            v-else
          >
            {{ about || $t("profile.empty") }}
          </p>
        </section>
        <ProfileEntryList
          kind="emails"
          :key="`emails-${editing}`"
          v-model="emails"
          :editing="editing"
          :errors="errors"
          :title="t('emails')"
        />
        <ProfileEntryList
          kind="phones"
          :key="`phones-${editing}`"
          v-model="phones"
          :editing="editing"
          :errors="errors"
          :title="t('phones')"
        />
        <ProfileEntryList
          kind="links"
          :key="`links-${editing}`"
          v-model="links"
          :editing="editing"
          :errors="errors"
          :title="t('links')"
        />
      </UiSubsections>
    </template>
    <p
      class="profile_error"
      role="alert"
      v-if="error"
    >
      {{ error }}
    </p>
    <UiButton
      data-action-log="profile.retry"
      v-if="!saved"
      :is-loading="isLoading"
      @click="load"
      >{{
        $t("profile.retry")
      }}</UiButton
    >
  </form>
</template>
<i18n
  lang="json"
  src="./ProfileDetails.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { computed, nextTick, shallowRef, useId, watch } from "vue";
import { useI18n, useUserSession } from "#imports";

import type { UiDatePickerInputState } from "~/components/ui/DatePicker/types.js";
import type { UiSelectOption } from "~/components/ui/Select/types.js";
import type { ProfileEntry, UserProfile } from "~~/shared/types/profile.js";

import {
  MAX_PROFILE_ABOUT_LENGTH,
  MAX_PROFILE_FULLNAME_LENGTH,
} from "~~/shared/constants/profile.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import UserProfileSchema from "~~/shared/schemas/users/profile/profile.js";

import useProfileSection from "~/composables/useProfileSection.js";

import ProfileAvatarEditor from "~/components/profile/ProfileAvatarEditor.vue";
import ProfileEntryList from "~/components/profile/ProfileEntryList.vue";
import ProfileSectionHeader from "~/components/profile/ProfileSectionHeader.vue";
import DatePicker from "~/components/shared/DatePicker/DatePicker.vue";
import DateTimeDisplay from "~/components/shared/DateTimeDisplay/DateTimeDisplay.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const { t } = useI18n({
  useScope: "local",
});
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const { user } = useUserSession();
const birthDateInputState = shallowRef<UiDatePickerInputState>({
  valid: true,
  dirty: false,
});
const maximumBirthDate = shallowRef(new Date().toISOString().slice(0, 10));
const {
  avatarFile,
  avatarAction,
  cancel,
  draft,
  edit,
  editing,
  error,
  errors,
  isLoading,
  isSaving,
  load,
  save,
  saved,
} = useProfileSection({
  endpoint: USERS_ENDPOINTS.ME.PROFILE,
  schema: UserProfileSchema,
  additionalDirty: () => birthDateInputState.value.dirty,
  inputErrors: () =>
    birthDateInputState.value.valid
      ? {}
      : {
          birthDate: tGlobal("profile.validation.birthDate"),
        },
});

/**
 * Bind a nullable text field without putting empty strings in saved data.
 *
 * @param key - Biography or full-name field
 * @return Writable text model for the editor
 */
function textField(key: "about" | "fullname") {
  return computed({
    get: () => draft.value?.[key] ?? "",
    set: (value: string) => {
      if (draft.value) {
        draft.value = {
          ...draft.value,
          [key]: value || null,
        };
      }
    },
  });
}

/**
 * Bind one ordered list while preserving other section fields.
 *
 * @param key - Entry list field
 * @return Writable list model
 */
function entriesField(key: "emails" | "phones" | "links") {
  return computed({
    get: () => draft.value?.[key] ?? [],
    set: (value: ProfileEntry[]) => {
      if (draft.value) {
        draft.value = {
          ...draft.value,
          [key]: value,
        };
      }
    },
  });
}
const about = textField("about");
const fullname = textField("fullname");
/**
 * Clear submitted feedback when the visible date draft changes.
 *
 * @description
 * Incomplete or invalid drafts retain the previous canonical model. Their local
 * feedback belongs to the picker; stale form errors must not override it when
 * the user restores the same previously saved date.
 *
 * @param state - Current visible draft validity and dirty state
 */
function updateBirthDateInputState(state: UiDatePickerInputState) {
  birthDateInputState.value = state;
  if (errors.value["birthDate"]) {
    const { birthDate: _birthDateError, ...remaining } = errors.value;
    errors.value = remaining;
  }
}
const birthDate = computed({
  get: () => draft.value?.birthDate ?? null,
  set: (value: string | null) => {
    if (!draft.value || isSaving.value || draft.value.birthDate === value) {
      return;
    }
    globalThis.betterActionLogger?.add("profile.birthDate.change");
    draft.value = {
      ...draft.value,
      birthDate: value,
    };
  },
});
watch(editing, (active) => {
  if (!active) {
    birthDateInputState.value = {
      valid: true,
      dirty: false,
    };
  }
});
function refreshBirthDateLimit() {
  maximumBirthDate.value = new Date().toISOString().slice(0, 10);
}
function editProfile() {
  refreshBirthDateLimit();
  return edit();
}
/**
 * Reconcile the UTC date limit before validating a long-lived editor.
 *
 * @return Completion of the existing profile save action
 */
async function saveProfile() {
  refreshBirthDateLimit();
  await nextTick();
  return save();
}
const emails = entriesField("emails");
const phones = entriesField("phones");
const links = entriesField("links");
const genderOptions = computed<UiSelectOption[]>(() => [
  {
    id: "unspecified",
    name: t("unspecified"),
  },
  {
    id: "male",
    name: t("male"),
  },
  {
    id: "female",
    name: t("female"),
  },
]);
const selectedGender = computed(
  () =>
    genderOptions.value.find(
      (option) => option.id === (draft.value?.gender ?? "unspecified"),
    ) ?? null,
);
/**
 * Accept only the three supported gender choices.
 *
 * @param option - Selected gender
 */
function selectGender(option: UiSelectOption) {
  const value: UserProfile["gender"] =
    option.id === "male" || option.id === "female" ? option.id : null;
  if (!(editing.value && draft.value) || draft.value.gender === value) {
    return;
  }
  globalThis.betterActionLogger?.add("profile.gender.change");
  draft.value = {
    ...draft.value,
    gender: value,
  };
}
const aboutTitleId = useId();
await load();
</script>
