<template>
  <form
    class="profile_section"
    novalidate
    ref="formRef"
    @submit.prevent="save"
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
        @edit="edit"
      />
      <div class="profile_identity">
        <div
          class="profile_avatar"
          role="img"
          :aria-label="t('avatar')"
        >
          <UiIcon
            icon="account_circle"
            :scale="8"
          />
        </div>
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
          <UiInput
            autocomplete="bday"
            type="date"
            v-model="birthDate"
            :error="errors['birthDate'] ?? null"
            :label="t('birth_date')"
            :label-visible="true"
            :submit-on-enter="true"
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
            <dd>{{ formattedBirthDate }}</dd>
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
import { computed, useId } from "vue";
import { useI18n, useUserSession } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types.js";
import type { ProfileEntry, UserProfile } from "~~/shared/types/profile.js";

import {
  MAX_PROFILE_ABOUT_LENGTH,
  MAX_PROFILE_FULLNAME_LENGTH,
} from "~~/shared/constants/profile.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import UserProfileSchema from "~~/shared/schemas/users/profile/profile.js";

import useProfileSection from "~/composables/useProfileSection.js";

import ProfileEntryList from "~/components/profile/ProfileEntryList.vue";
import ProfileSectionHeader from "~/components/profile/ProfileSectionHeader.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const { t, locale } = useI18n({
  useScope: "local",
});
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const { user } = useUserSession();
const {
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
});

/**
 * Bind a nullable text field without putting empty strings in saved data.
 *
 * @param key - Biography, calendar or full-name field
 * @return Writable text model for the editor
 */
function textField(key: "about" | "fullname" | "birthDate") {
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
const birthDate = textField("birthDate");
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
const formattedBirthDate = computed(() =>
  saved.value?.birthDate
    ? new Intl.DateTimeFormat(locale.value, {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(`${saved.value.birthDate}T00:00:00.000Z`))
    : tGlobal("profile.empty"),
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
