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
      :label="t('language_select')"
      :listbox-align="'right'"
      :model-value="currentLocaleOption"
      :no-background="true"
      :no-border="true"
      :options="localeOptions"
      @selected="selectLocale($event, 'desktop')"
    />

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
      :icon="{
        icon: userIcon,
      }"
      :no-background="true"
      :no-border="true"
      :title="userTitle"
      :to="userTo"
    >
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
        <NuxtLink
          class="menu_link user_link"
          :aria-label="userTitle"
          :data-action-log="user ? 'profile.open' : undefined"
          :title="userTitle"
          :to="userTo"
          @click="closeMobileMenu"
        >
          <UiIcon :icon="userIcon" />
          <span class="user_name">
            {{ user?.username ?? $t("auth.log_in") }}
          </span>
        </NuxtLink>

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

        <NuxtLink
          class="menu_link"
          data-action-log="settings.open"
          :aria-label="t('settings_go_to')"
          :title="t('settings_go_to')"
          :to="$localePath(PATHS.SETTINGS.ROOT)"
          @click="closeMobileMenu"
        >
          <UiIcon icon="settings" />
          <span>{{ $t("settings._") }}</span>
        </NuxtLink>

        <NuxtLink
          class="menu_link"
          data-action-log="documentation.open"
          rel="noopener noreferrer"
          target="_blank"
          :aria-label="t('documentation_go_to')"
          :title="t('documentation_go_to')"
          :to="LINKS.DOCUMENTATION"
          @click="closeMobileMenu"
        >
          <UiIcon icon="open_in_tab" />
          <span>{{ $t("documentation._") }}</span>
        </NuxtLink>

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
            :content-align="'left'"
            :icon="{
              icon: 'log_out',
              palette: 'red',
            }"
            :is-loading="isLoggingOut"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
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
} from "#imports";

import type { UiButtonProps } from "~/components/ui/Button/types";
import type { AutoGeneratedIconTypes } from "~/components/ui/Icon/icons/autoGeneratedIconsData";
import type { UiSelectOption } from "~/components/ui/Select/types";

import LINKS from "~/constants/app/links.ts";
import PATHS from "~/constants/app/paths";

import logout from "~/utils/user/logout.js";

import useActionLoggerStore from "~/stores/actionLogger/index.ts";
import useProfileDraftStore from "~/stores/profile/draft.js";

import useAuthRedirect from "~/composables/useAuthRedirect.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useErrorReportDraft from "~/composables/useErrorReportDraft.js";

import ErrorReportForm from "~/components/errorReports/ErrorReportForm.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const actionLoggerStore = useActionLoggerStore();
const { locale, locales, setLocale, t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();
const { user } = useUserSession();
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

const userIcon = computed<AutoGeneratedIconTypes>(() =>
  user.value ? "account_circle" : "log_in",
);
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
.desktop_controls {
  display: none;
  gap: var(--s-3);
  align-items: center;
  margin-left: auto;

  @media (width >= 80rem) {
    display: flex;
  }
}

.menu_link {
  box-sizing: border-box;
  display: flex;
  gap: var(--s-3);
  align-items: center;
  width: 100%;
  min-height: var(--s-13);
  padding-inline: var(--s-3);
  color: var(--plt-neutral-text-default);
  text-decoration: none;
  border-radius: var(--br-1);
  border-color: transparent;
  border-width: 1px;
  border-style: solid;

  @media (hover: hover) {
    &:hover {
      background-color: var(--plt-neutral-bg-hover);
    }
  }

  &:active {
    background-color: var(--plt-neutral-bg-active);
  }

  &:focus-visible {
    outline: var(--outline-1) solid var(--plt-neutral-border-focus);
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
