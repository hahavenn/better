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
      <UiDropdown
        align="right"
        v-if="actionLoggerStore.enabled"
        v-model:open="desktopReportOpen"
      >
        <template #trigger="{ open, panelId, toggle }">
          <UiButton
            aria-haspopup="true"
            :aria-controls="panelId"
            :aria-expanded="open"
            :data-action-log="open ? undefined : 'errorReport.open'"
            :icon="{
              icon: 'bug_report',
            }"
            :no-background="true"
            :no-border="true"
            @click="toggle"
          >
            {{ t("error_report") }}
          </UiButton>
        </template>

        <ErrorReportForm :draft="reportDraft" />
      </UiDropdown>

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

      <template
        v-if="
          view === 'menu' || (view === 'report' && !actionLoggerStore.enabled)
        "
      >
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
          data-action-log="errorReport.open"
          v-if="actionLoggerStore.enabled"
          :content-align="'left'"
          :icon="{
            icon: 'bug_report',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="view = 'report'"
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

      <template v-else-if="actionLoggerStore.enabled">
        <UiButton
          data-action-log="errorReport.back"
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

        <ErrorReportForm :draft="reportDraft" />
      </template>
    </UiDropdown>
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
import {
  computed,
  shallowRef,
  useI18n,
  useLocalePath,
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
const desktopReportOpen = shallowRef(false);
const mobileDropdownOpen = shallowRef(false);
const reportDraft = useErrorReportDraft(shallowRef(""), closeReport);
const view = shallowRef<"language" | "menu" | "report">("menu");
const isLoggingOut = shallowRef(false);
const switchingLocaleCode = shallowRef<string | null>(null);

watch(
  () => actionLoggerStore.enabled,
  (enabled) => {
    if (!enabled) {
      desktopReportOpen.value = false;
      if (view.value === "report") {
        view.value = "menu";
      }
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

const userTo = computed(() =>
  user.value ? localePath(PATHS.PROFILE) : getAuthLocation(),
);
const userTitle = computed(() =>
  user.value ? t("profile_go_to") : t("auth_go_to"),
);

function closeReport() {
  desktopReportOpen.value = false;
  mobileDropdownOpen.value = false;
  view.value = "menu";
}

function closeMobileMenu() {
  mobileDropdownRef.value?.toggle();
}

function onMobileDropdownOpenChange(open: boolean) {
  if (!open) {
    view.value = "menu";
  }
}

function isCurrentLocale(option: UiSelectOption) {
  return option.id === locale.value;
}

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
