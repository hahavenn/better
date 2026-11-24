<template>
  <div class="profile_page">
    <UiSidebarLayout
      :is-navigation-loading="isNavigating || draftStore.isSaving"
    >
      <template #title>
        <div class="profile_title">
          <h1>{{ $t("profile.title") }}</h1>
          <UiButton
            class="profile_logout_desktop"
            data-action-log="auth.logout"
            palette="red"
            :disabled="draftStore.isSaving"
            :icon="{
              icon: 'log_out',
            }"
            :is-loading="isLoggingOut"
            :use-thematic-palette="false"
            @click="logoutHandler"
          >
            {{ $t("auth.log_out") }}
          </UiButton>
          <UiDivider class="profile_logout_divider" />
        </div>
      </template>
      <template #navigation-trigger="{ open, panelId, toggle }">
        <UiNavigationTrigger
          :icon="{
            icon: 'account_circle',
          }"
          :is-loading="isNavigating || draftStore.isSaving"
          :open="open"
          :panel-id="panelId"
          @click="toggle"
          >{{
            $t("profile.title")
          }}</UiNavigationTrigger
        >
      </template>
      <template #navigation="{ close, placement }">
        <UiNavigation
          :is-navigating="isNavigating || draftStore.isSaving"
          :label="t('navigation')"
          @navigate="openDestination($event, close)"
        >
          <UiNavigationItem
            :icon="{
              icon: 'account_circle',
            }"
            :to="localePath(PATHS.PROFILE)"
            >{{
              $t("profile.title")
            }}</UiNavigationItem
          >
        </UiNavigation>
        <template v-if="placement === 'dropdown'">
          <UiDivider class="profile_logout_mobile_divider" />
          <UiButton
            data-action-log="auth.logout"
            palette="red"
            :disabled="draftStore.isSaving"
            :icon="{
              icon: 'log_out',
            }"
            :is-loading="isLoggingOut"
            :no-background="true"
            :no-border="true"
            :use-thematic-palette="false"
            @click="logoutHandler"
            >{{
              $t("auth.log_out")
            }}</UiButton
          >
        </template>
      </template>
      <NuxtPage />
    </UiSidebarLayout>
    <ProfileUnsavedDialog />
  </div>
</template>
<i18n
  lang="json"
  src="./profile.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { shallowRef } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { definePageMeta, useI18n, useLocalePath } from "#imports";

import PATHS from "~/constants/app/paths.js";

import logout from "~/utils/user/logout.js";

import useProfileDraftStore from "~/stores/profile/draft.js";

import useNavigation from "~/composables/useNavigation.js";

import ProfileUnsavedDialog from "~/components/profile/ProfileUnsavedDialog.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiNavigation from "~/components/ui/Navigation/UiNavigation.vue";
import UiNavigationItem from "~/components/ui/Navigation/UiNavigationItem.vue";
import UiNavigationTrigger from "~/components/ui/Navigation/UiNavigationTrigger.vue";
import UiSidebarLayout from "~/components/ui/SidebarLayout/UiSidebarLayout.vue";

definePageMeta({
  middleware: "profile-auth",
});
const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();
const draftStore = useProfileDraftStore();
const { isNavigating, navigate } = useNavigation();
const isLoggingOut = shallowRef(false);
/**
 * Connect the shared sidebar to feature-owned navigation logging.
 *
 * @param destination - Selected profile section
 * @param close - Mobile dropdown dismissal
 */
async function openDestination(
  destination: RouteLocationRaw,
  close: () => void,
) {
  if (draftStore.isSaving || isLoggingOut.value) {
    return;
  }
  await navigate(destination, {
    onSelect: close,
    beforeNavigate: () => {
      globalThis.betterActionLogger?.add("profile.section.open");
    },
  });
}

/**
 * Preserve explicit sign-out while asking before discarding an edited section.
 */
async function logoutHandler() {
  if (isLoggingOut.value || draftStore.isSaving) {
    return;
  }
  isLoggingOut.value = true;
  try {
    if (await draftStore.confirmDiscard()) {
      await logout();
    }
  } finally {
    isLoggingOut.value = false;
  }
}
</script>
<style>
.profile_page {
  display: flex;
  flex-grow: 1;
  width: 100%;

  .profile_title {
    display: flex;
    flex-direction: column;
    gap: var(--s-8);
  }

  .profile_logout_desktop,
  .profile_logout_divider {
    display: none;
  }

  .profile_logout_mobile_divider {
    margin-block: var(--s-3);
  }

  @media (width >= 80rem) {
    .profile_logout_desktop {
      display: inline-flex;
    }

    .profile_logout_divider {
      display: block;
    }
  }

  .profile_section {
    display: flex;
    flex-direction: column;
    gap: var(--s-9);
    min-width: 0;

    .profile_section_header {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: start;
      gap: var(--s-6);

      h2 {
        min-width: 0;
        overflow-wrap: anywhere;
      }

      @media (width < 48rem) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .profile_actions {
      display: flex;
      gap: var(--s-4);
      flex-wrap: nowrap;
      justify-content: flex-end;

      @media (width < 48rem) {
        width: 100%;

        > button {
          flex: 1 1 0;
          min-width: 0;
        }
      }
    }

    .profile_fields,
    .profile_entries {
      display: flex;
      flex-direction: column;
      gap: var(--s-7);
      min-width: 0;
    }

    .profile_error {
      color: var(--status-error);
    }

    .profile_value {
      overflow-wrap: anywhere;

      dt,
      dd {
        display: inline;
      }

      dt {
        font-weight: 700;
        margin-inline-end: var(--s-3);
      }
    }

    .profile_identity {
      display: grid;
      grid-template-columns: 16rem minmax(0, 1fr);
      align-items: start;
      gap: var(--s-9);

      @media (width < 48rem) {
        grid-template-columns: minmax(0, 1fr);
      }
    }

    .profile_about {
      display: flex;
      flex-direction: column;
      gap: var(--s-7);
      min-width: 0;

      .profile_about_text {
        width: 100%;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
    }

    .profile_avatar {
      display: grid;
      place-items: center;
      width: 16rem;
      aspect-ratio: 1;
      border-radius: 50%;
      background: var(--plt-neutral-bg-hover);
      color: var(--plt-neutral-icon-default);

      @media (width < 48rem) {
        width: 100%;
      }
    }

    .profile_entry {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-items: start;
      gap: var(--s-5);
      min-width: 0;

      &.with_icon {
        grid-template-columns: var(--s-10) minmax(0, 1fr);
      }

      .profile_entry_icon {
        align-items: center;
        width: var(--s-10);
        height: var(--s-10);
      }

      .profile_entry_text {
        min-width: 0;
        overflow-wrap: anywhere;

        a {
          text-decoration: underline;
        }
      }

      .profile_entry_remove {
        margin-block-start: calc(var(--s-10) + var(--s-3));
      }

      &.editing {
        grid-template-columns: repeat(2, minmax(0, 1fr)) auto;

        &.with_icon {
          grid-template-columns: var(--s-10) repeat(2, minmax(0, 1fr)) auto;
        }

        .profile_entry_icon {
          height: var(--s-13);
          margin-block-start: calc(var(--s-10) + var(--s-3));

          @media (width >= 48rem) {
            height: var(--s-16);
          }
        }
      }
    }

    .profile_entry_add {
      align-self: flex-start;
      width: auto;
    }
  }
}
</style>
