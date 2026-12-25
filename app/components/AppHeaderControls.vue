<template>
  <div class="desktop_controls">
    <UiLinkButton
      data-action-log="documentation.open"
      rel="noopener noreferrer"
      target="_blank"
      :aria-label="t('documentation_go_to')"
      :icon="{
        icon: 'open_in_tab',
      }"
      :no-background="true"
      :no-border="true"
      :title="t('documentation_go_to')"
      :to="LINKS.DOCUMENTATION"
    >
      {{ $t("documentation._") }}
    </UiLinkButton>

    <ClientOnly>
      <UiButton
        aria-haspopup="dialog"
        data-action-log="errorReport.open"
        no-background
        no-border
        v-if="actionLoggerStore.enabled"
        :icon="{
          icon: 'bug_report',
        }"
        @click="reportOpen = true"
        >{{
          t("error_report")
        }}</UiButton
      >
      <template #fallback></template>
    </ClientOnly>

    <UiSelect
      :disabled="isSwitchingLocale"
      :fit-content="true"
      :icon="{
        icon: 'language',
      }"
      :interactive-background="true"
      :label="t('language_select')"
      :listbox-align="'right'"
      :model-value="currentLocaleOption"
      :no-background="true"
      :no-border="true"
      :options="localeOptions"
      @selected="selectLocale($event, 'desktop')"
    />

    <UiLinkButton
      data-action-log="admin.open"
      v-if="canAccessAdmin"
      :aria-label="t('admin_go_to')"
      :icon="{
        icon: 'admin_panel_settings',
      }"
      :no-background="true"
      :no-border="true"
      :title="t('admin_go_to')"
      :to="$localePath(PATHS.ADMIN)"
    >
      {{ $t("admin.title") }}
    </UiLinkButton>

    <UiLinkButton
      data-action-log="settings.open"
      :aria-label="t('settings_go_to')"
      :icon="{
        icon: 'settings',
      }"
      :no-background="true"
      :no-border="true"
      :title="t('settings_go_to')"
      :to="$localePath(PATHS.SETTINGS.ROOT)"
    >
      {{ $t("settings._") }}
    </UiLinkButton>

    <UiLinkButton
      :aria-label="userTitle"
      :data-action-log="user ? 'profile.open' : undefined"
      :no-background="true"
      :no-border="true"
      :title="userTitle"
      :to="userTo"
    >
      <UiIcon
        class="auth_icon"
        icon="log_in"
        v-if="!user"
      />
      <UserAvatar
        size="--s-10"
        v-if="user"
        :decorative="true"
        :inherit-color="true"
        :label="userTitle"
        :src="
          avatarStore.avatar
            ? USERS_ENDPOINTS.ME.AVATAR_CONTENT(avatarStore.avatar.id)
            : null
        "
      />
      <span class="user_name">
        {{ user?.username ?? $t("auth.log_in") }}
      </span>
    </UiLinkButton>
  </div>

  <ClientOnly>
    <template #fallback></template>

    <UiDropdown
      align="right"
      v-if="!isDesktop"
      ref="mobileDropdownRef"
      v-model:open="mobileDropdownOpen"
      @open-change="onMobileDropdownOpenChange"
    >
      <template #trigger="{ open, panelId, toggle }">
        <UiButton
          aria-haspopup="true"
          data-action-log="app.menu.toggle"
          :aria-controls="panelId"
          :aria-expanded="open"
          :aria-label="t('menu')"
          :icon="{
            icon: 'menu',
          }"
          :no-background="true"
          :square="true"
          @click="toggle"
        />
      </template>

      <template v-if="view === 'menu'">
        <UiLinkButton
          :aria-label="userTitle"
          :content-align="'left'"
          :data-action-log="user ? 'profile.open' : undefined"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :title="userTitle"
          :to="userTo"
          @click="closeMobileMenu"
        >
          <UiIcon
            class="auth_icon"
            icon="log_in"
            v-if="!user"
          />
          <UserAvatar
            size="--s-10"
            v-if="user"
            :decorative="true"
            :inherit-color="true"
            :label="userTitle"
            :src="
              avatarStore.avatar
                ? USERS_ENDPOINTS.ME.AVATAR_CONTENT(avatarStore.avatar.id)
                : null
            "
          />
          <span class="user_name">
            {{ user?.username ?? $t("auth.log_in") }}
          </span>
        </UiLinkButton>

        <UiButton
          data-action-log="language.open"
          :content-align="'left'"
          :icon="{
            icon: 'language',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="view = 'language'"
        >
          {{ t("language") }}
          · {{ currentLocaleOption?.name }}
        </UiButton>

        <UiLinkButton
          data-action-log="admin.open"
          v-if="canAccessAdmin"
          :aria-label="t('admin_go_to')"
          :content-align="'left'"
          :icon="{
            icon: 'admin_panel_settings',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :title="t('admin_go_to')"
          :to="$localePath(PATHS.ADMIN)"
          @click="closeMobileMenu"
        >
          {{ $t("admin.title") }}
        </UiLinkButton>

        <UiLinkButton
          data-action-log="settings.open"
          :aria-label="t('settings_go_to')"
          :content-align="'left'"
          :icon="{
            icon: 'settings',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :title="t('settings_go_to')"
          :to="$localePath(PATHS.SETTINGS.ROOT)"
          @click="closeMobileMenu"
        >
          {{ $t("settings._") }}
        </UiLinkButton>

        <UiLinkButton
          data-action-log="documentation.open"
          rel="noopener noreferrer"
          target="_blank"
          :aria-label="t('documentation_go_to')"
          :content-align="'left'"
          :icon="{
            icon: 'open_in_tab',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :title="t('documentation_go_to')"
          :to="LINKS.DOCUMENTATION"
          @click="closeMobileMenu"
        >
          {{ $t("documentation._") }}
        </UiLinkButton>

        <UiButton
          aria-haspopup="dialog"
          data-action-log="errorReport.open"
          v-if="actionLoggerStore.enabled"
          :content-align="'left'"
          :icon="{
            icon: 'bug_report',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openReport"
        >
          {{ t("error_report") }}
        </UiButton>

        <template v-if="user">
          <UiDivider :thickness="'--s-1'" />

          <UiButton
            data-action-log="auth.logout"
            palette="red"
            :content-align="'left'"
            :icon="{
              icon: 'log_out',
              palette: 'red',
            }"
            :is-loading="isLoggingOut"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            :use-thematic-palette="false"
            @click="logoutHandler"
          >
            {{ $t("auth.log_out") }}
          </UiButton>
        </template>
      </template>

      <template v-else-if="view === 'language'">
        <UiButton
          data-action-log="language.back"
          :content-align="'left'"
          :icon="{
            icon: 'arrow_back',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="view = 'menu'"
        >
          {{ $t("action.back") }}
        </UiButton>

        <UiDivider :thickness="'--s-1'" />

        <UiButton
          v-for="option in localeOptions"
          :key="option.id"
          :aria-pressed="isCurrentLocale(option)"
          :content-align="'left'"
          :data-action-log="
            isCurrentLocale(option) ? undefined : 'language.change'
          "
          :disabled="isSwitchingLocale"
          :is-active="isCurrentLocale(option)"
          :is-loading="switchingLocaleCode === option.id"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          v-bind="getLocaleOptionButtonIconProps(option)"
          @click="selectLocale(option, 'mobile')"
        >
          {{ option.name }}
        </UiButton>
      </template>
    </UiDropdown>
    <UiDialog
      fullscreen="mobile"
      v-model="reportOpen"
    >
      <template #header="{ titleId }"
        ><h2 :id="titleId">{{ t("error_report") }}</h2></template
      >
      <ErrorReportForm :draft="reportDraft" />
    </UiDialog>
  </ClientOnly>
</template>

<i18n
  lang="json"
  src="./AppHeaderControls.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useMounted } from "@vueuse/core";
import {
  computed,
  shallowRef,
  useI18n,
  useLocalePath,
  useRouter,
  useTemplateRef,
  useUserSession,
  watch,
} from "#imports";

import type { UiButtonProps } from "~/components/ui/Button/types";
import type { UiSelectOption } from "~/components/ui/Select/types";

import LINKS from "~/constants/app/links.ts";
import PATHS from "~/constants/app/paths";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import logout from "~/utils/user/logout.js";
import hasAdminAccess from "~~/shared/helpers/userGroups/hasAdminAccess.js";

import useActionLoggerStore from "~/stores/actionLogger/index.ts";
import useProfileAvatarStore from "~/stores/profile/avatar.js";
import useProfileDraftStore from "~/stores/profile/draft.js";

import useAuthRedirect from "~/composables/useAuthRedirect.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useErrorReportDraft from "~/composables/useErrorReportDraft.js";

import ErrorReportForm from "~/components/errorReports/ErrorReportForm.vue";
import UserAvatar from "~/components/shared/UserAvatar/UserAvatar.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const avatarStore = useProfileAvatarStore();
const actionLoggerStore = useActionLoggerStore();
const { locale, locales, setLocale, t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();
const { user } = useUserSession();
const canAccessAdmin = computed(() => hasAdminAccess(user.value?.groups ?? []));
const profileDraftStore = useProfileDraftStore();
const { getAuthLocation } = useAuthRedirect();
const { isDesktop } = useBreakpoints();

const mobileDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("mobileDropdownRef");
const reportOpen = shallowRef(false);
const mobileDropdownOpen = shallowRef(false);
const reportDraft = useErrorReportDraft(shallowRef(""), closeReport);
const view = shallowRef<"language" | "menu">("menu");
const isLoggingOut = shallowRef(false);
const switchingLocaleCode = shallowRef<string | null>(null);

watch(
  () => actionLoggerStore.enabled,
  (enabled) => {
    if (!enabled) {
      reportOpen.value = false;
    }
  },
);

const localeOptions = computed(() =>
  locales.value.map((configuredLocale) => {
    const code =
      typeof configuredLocale === "string"
        ? configuredLocale
        : configuredLocale.code;
    const name =
      typeof configuredLocale === "string"
        ? configuredLocale
        : configuredLocale.name;

    return {
      id: code as typeof locale.value,
      name: name ?? code,
    };
  }),
);
const currentLocaleOption = computed(
  () => localeOptions.value.find((option) => isCurrentLocale(option)) ?? null,
);
const isSwitchingLocale = computed(() => switchingLocaleCode.value !== null);

const mounted = useMounted();
const router = useRouter();
const userTo = computed(() => {
  if (user.value) {
    return localePath(PATHS.PROFILE);
  }
  // URL fragments never reach SSR. Restore them after hydration so the
  // initial sign-in link matches the server and still returns to the anchor.
  const path = router.currentRoute.value.fullPath;
  return getAuthLocation(mounted.value ? path : path.split("#")[0]);
});
const userTitle = computed(() =>
  user.value ? t("profile_go_to") : t("auth_go_to"),
);

/**
 * Dismiss feedback after the draft owner has accepted a successful response.
 */
function closeReport() {
  reportOpen.value = false;
}

/**
 * Transfer the mobile menu to the same feedback dialog used on desktop.
 */
function openReport() {
  mobileDropdownOpen.value = false;
  reportOpen.value = true;
}

/**
 * Dismiss the open mobile dropdown through its trigger controller.
 */
function closeMobileMenu() {
  mobileDropdownRef.value?.toggle();
}

/**
 * Reset the nested language menu for the next opening.
 *
 * @param open - Whether the mobile dropdown is now visible
 */
function onMobileDropdownOpenChange(open: boolean) {
  if (!open) {
    view.value = "menu";
  }
}

/**
 * Compare a menu option with the active application locale.
 *
 * @param option - Candidate language
 * @return Whether the option is already active
 */
function isCurrentLocale(option: UiSelectOption) {
  return option.id === locale.value;
}

/**
 * Mark the active language in the mobile menu.
 *
 * @param option - Candidate language
 * @return Check icon props for the current language or an empty object
 */
function getLocaleOptionButtonIconProps(
  option: UiSelectOption,
): Pick<UiButtonProps, "icon"> {
  return isCurrentLocale(option)
    ? {
        icon: {
          icon: "check",
        },
      }
    : {};
}

/**
 * Apply a configured locale once and close the mobile menu on success.
 *
 * @param option - Language chosen in the header
 * @param source - Control responsible for recording the action
 * @return Completion of the accepted switch or an ignored selection
 */
async function selectLocale(
  option: UiSelectOption,
  source: "desktop" | "mobile",
) {
  const configuredOption = localeOptions.value.find(
    (localeOption) => localeOption.id === option.id,
  );

  if (
    !configuredOption ||
    isCurrentLocale(configuredOption) ||
    isSwitchingLocale.value
  ) {
    return;
  }

  switchingLocaleCode.value = configuredOption.id;

  if (source === "desktop") {
    globalThis.betterActionLogger?.add("language.change");
  }

  try {
    await setLocale(configuredOption.id);

    if (source === "mobile") {
      closeMobileMenu();
    }
  } finally {
    switchingLocaleCode.value = null;
  }
}

/**
 * Guard against duplicate sign-out attempts while checking unsaved edits.
 *
 * @return Completion after cancellation or sign-out
 */
async function logoutHandler() {
  if (isLoggingOut.value) {
    return;
  }

  isLoggingOut.value = true;
  closeMobileMenu();

  try {
    if (await profileDraftStore.confirmDiscard()) {
      await logout();
    }
  } finally {
    isLoggingOut.value = false;
  }
}
</script>

<style scoped>
.auth_icon {
  scale: calc(var(--ui-button-size) / var(--s-16));
  :deep(svg) {
    fill: var(--ui-button-icon-color) !important;
  }
}

.desktop_controls {
  display: none;
  gap: var(--s-3);
  align-items: center;
  margin-left: auto;

  @media (width >= 80rem) {
    display: flex;
  }
}

.user_name {
  display: block;
  max-width: 13rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
