<template>
  <header class="profile_section_header">
    <h2>{{ props.title }}</h2>
    <div class="profile_actions">
      <template v-if="props.editing">
        <UiButton
          data-action-log="profile.cancel"
          no-background
          palette="neutral"
          :disabled="props.isSaving"
          :icon="{
            icon: 'close',
          }"
          :use-thematic-palette="false"
          @click="emit('cancel')"
          >{{
            t("cancel")
          }}</UiButton
        >
        <UiButton
          data-action-log="profile.save"
          palette="forest"
          type="submit"
          :icon="{
            icon: 'check',
          }"
          :is-loading="props.isSaving"
          >{{
            $t("action.save")
          }}</UiButton
        >
      </template>
      <UiButton
        data-action-log="profile.edit"
        v-else
        :icon="{
          icon: 'edit',
        }"
        :no-background="true"
        @click="emit('edit')"
        >{{
          $t("action.edit")
        }}</UiButton
      >
    </div>
  </header>
</template>
<i18n
  lang="json"
  src="./ProfileSectionHeader.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import UiButton from "~/components/ui/Button/UiButton.vue";

const props = defineProps<{
  title: string;
  editing: boolean;
  isSaving: boolean;
}>();
const emit = defineEmits<{
  edit: [];
  cancel: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>
