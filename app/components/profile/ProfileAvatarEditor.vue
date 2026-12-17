<template>
  <div class="profile_photo">
    <UiDropdown
      v-model:open="menuOpen"
      @open-change="refreshCameraSupport"
    >
      <template #trigger="{ open, panelId, toggle }">
        <div
          class="photo_frame"
          :style="{
            borderRadius: `${AVATAR_RADIUS_RATIO * 100}%`,
          }"
        >
          <UserAvatar
            class="profile_avatar"
            size="--s-22"
            :decorative="editing"
            :label="t('photo')"
            :src="preview"
          />
          <button
            class="photo_replace"
            data-action-log="profile.avatar.menu.open"
            type="button"
            v-if="editing"
            :aria-controls="panelId"
            :aria-expanded="open"
            :aria-label="t(preview ? 'replace' : 'choose')"
            :disabled="interactionsDisabled"
            :title="t(preview ? 'replace' : 'choose')"
            @click="toggle"
          >
            <UiIcon
              class="photo_edit_icon"
              icon="edit"
              :scale="3"
            />
          </button>
        </div>
      </template>
      <UiButton
        content-align="left"
        data-action-log="profile.avatar.camera.open"
        v-if="editing && cameraSupported"
        :disabled="interactionsDisabled"
        :icon="{
          icon: 'photo_camera',
        }"
        :no-background="true"
        :no-border="true"
        @click="openCamera"
      >
        {{ t("take_photo") }}
      </UiButton>
      <UiButton
        content-align="left"
        data-action-log="profile.avatar.choose"
        v-if="editing"
        :disabled="interactionsDisabled"
        :icon="{
          icon: 'photo',
        }"
        :no-background="true"
        :no-border="true"
        @click="choose"
      >
        {{ t("upload_photo") }}
      </UiButton>
      <UiButton
        content-align="left"
        data-action-log="profile.avatar.remove"
        palette="red"
        v-if="editing && preview"
        :disabled="interactionsDisabled"
        :icon="{
          icon: 'delete',
        }"
        :no-background="true"
        :no-border="true"
        :use-thematic-palette="false"
        @click="remove"
      >
        {{ t("remove_photo") }}
      </UiButton>
    </UiDropdown>
    <input
      accept="image/*"
      class="a11y_visible"
      tabindex="-1"
      type="file"
      v-if="editing"
      ref="inputRef"
      :aria-label="t('upload_photo')"
      :disabled="interactionsDisabled"
      @change="select"
    >
    <ProfileAvatarCamera
      v-if="cameraOpen && editing && !interactionsDisabled"
      @close="cameraOpen = false"
      @photo="acceptPhoto"
    />
    <UiImageEditor
      initial-tool="crop"
      name="avatar.png"
      v-if="source"
      :max-output-side="AVATAR_MAX_SIDE"
      :on-action="logEditorAction"
      :preview-radius="AVATAR_RADIUS_RATIO"
      :required-aspect-ratio="1"
      :source="source"
      @apply="apply"
      @cancel="source = null"
    />
  </div>
</template>
<i18n
  lang="json"
  src="./ProfileAvatarEditor.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import {
  computed,
  onMounted,
  onScopeDispose,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { useI18n, useUserSession } from "#imports";

import type { ImageEditorResult } from "~/types/media/imageEditor.js";
import type {
  UserAvatar as UserAvatarMetadata,
  UserProfileUpdate,
} from "~~/shared/types/profile.js";

import {
  AVATAR_MAX_SIDE,
  AVATAR_RADIUS_RATIO,
} from "~~/shared/constants/avatars.js";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import isCaptureSupported from "~/utils/media/isCaptureSupported.js";

import useRequestsStore from "~/stores/requests.js";

import ProfileAvatarCamera from "~/components/profile/ProfileAvatarCamera.vue";
import UserAvatar from "~/components/shared/UserAvatar/UserAvatar.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiImageEditor from "~/components/ui/ImageEditor/UiImageEditor.vue";

const props = defineProps<{
  /**
   * Saved avatar metadata; null when the profile has no photo.
   */
  saved: UserAvatarMetadata | null;
  /**
   * Allow choosing a replacement while the profile form is being edited.
   */
  editing: boolean;
  /**
   * Block photo changes while the profile save is in progress.
   */
  disabled: boolean;
}>();
const file = defineModel<File | null>("file", {
  required: true,
});
const action = defineModel<UserProfileUpdate["avatarAction"]>("action", {
  required: true,
});
const { t } = useI18n({
  useScope: "local",
});
const { user } = useUserSession();
const requests = useRequestsStore();
const interactionsDisabled = computed(
  () => props.disabled || requests.isBlocked,
);
const inputRef = useTemplateRef<HTMLInputElement>("inputRef");
const menuOpen = shallowRef(false);
const cameraOpen = shallowRef(false);
const cameraSupported = shallowRef(false);
const source = shallowRef<Blob | null>(null);
const localUrl = shallowRef<string | null>(null);
let active = true;
const preview = computed(() =>
  action.value === "remove"
    ? null
    : (localUrl.value ??
      (props.saved ? USERS_ENDPOINTS.ME.AVATAR_CONTENT(props.saved.id) : null)),
);
watch(
  file,
  (value) => {
    if (localUrl.value) {
      URL.revokeObjectURL(localUrl.value);
    }
    localUrl.value =
      value && import.meta.client ? URL.createObjectURL(value) : null;
  },
  {
    immediate: true,
    flush: "sync",
  },
);
watch(
  () => [
    props.editing,
    interactionsDisabled.value,
    user.value?.id,
  ],
  () => {
    source.value = null;
    menuOpen.value = false;
    cameraOpen.value = false;
    if (!user.value) {
      file.value = null;
      action.value = "keep";
    }
  },
  {
    flush: "sync",
  },
);
/**
 * Refresh camera availability without requesting access to any device.
 *
 * @description Runs after hydration and whenever the avatar menu opens.
 */
function refreshCameraSupport() {
  cameraSupported.value = isCaptureSupported("photo");
}
onMounted(refreshCameraSupport);

/**
 * Open the native photo picker within the upload button's user activation.
 */
function choose() {
  if (!props.editing || interactionsDisabled.value) {
    return;
  }
  menuOpen.value = false;
  inputRef.value?.click();
}

/**
 * Open the profile-owned camera only when its browser API is available.
 */
function openCamera() {
  if (
    !props.editing ||
    interactionsDisabled.value ||
    !isCaptureSupported("photo")
  ) {
    return;
  }
  menuOpen.value = false;
  cameraOpen.value = true;
}

/**
 * Remove the visible photo from the reversible profile draft.
 *
 * @description
 * The existing file watcher revokes a discarded local preview URL. Removing
 * a new unsaved photo restores keep when there was no saved avatar to delete.
 */
function remove() {
  if (!props.editing || interactionsDisabled.value || !preview.value) {
    return;
  }
  menuOpen.value = false;
  cameraOpen.value = false;
  source.value = null;
  action.value = props.saved ? "remove" : "keep";
  file.value = null;
}

/**
 * Pass a new camera frame to the same editor used for uploaded photos.
 *
 * @param photo - Encoded frame whose camera tracks have already been released.
 */
function acceptPhoto(photo: Blob) {
  const accepting =
    active && cameraOpen.value && props.editing && !interactionsDisabled.value;
  cameraOpen.value = false;
  if (accepting) {
    source.value = photo;
  }
}
/**
 * Borrow the selected original only for the current editor opening.
 *
 * @param event - Native file selection, including a repeated selection.
 */
function select(event: Event) {
  const input = event.target as HTMLInputElement;
  const selected = input.files?.[0];
  input.value = "";
  if (!(selected && props.editing) || interactionsDisabled.value) {
    return;
  }
  source.value = selected;
}
/**
 * Apply prepared bytes to the reversible form draft.
 *
 * @param result - Bounded square PNG from this editor opening.
 */
function apply(result: ImageEditorResult) {
  if (!(active && props.editing) || interactionsDisabled.value) {
    return;
  }
  file.value = result.file;
  action.value = "replace";
  source.value = null;
}
function logEditorAction(suffix: string) {
  globalThis.betterActionLogger?.add(`profile.avatar.editor.${suffix}`);
}
onScopeDispose(() => {
  active = false;
  source.value = null;
  if (localUrl.value) {
    URL.revokeObjectURL(localUrl.value);
  }
});
</script>
<style scoped>
.profile_photo {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 0 0 auto;
}
.profile_avatar {
  border: var(--s-1) solid var(--plt-neutral-border-default);
}
.photo_frame {
  position: relative;
  display: inline-flex;

  .photo_replace {
    display: flex;
    align-items: center;
    justify-content: center;
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--media-overlay-shade);

    border: 0;
    cursor: pointer;

    &:focus-visible {
      outline: var(--outline-1) solid var(--plt-neutral-border-focus);
      outline-offset: calc(-1 * var(--outline-1));
    }

    &:disabled {
      cursor: not-allowed;
    }
  }
}
.photo_edit_icon :deep(svg) {
  fill: var(--media-overlay-text) !important;
}
</style>
