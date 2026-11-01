<template>
  <div class="settings_page">
    <div class="mobile_navigation">
      <h1 class="a11y_visible">{{ $t("settings._") }}</h1>

      <UiSelect
        :disabled="isNavigating"
        :label="tLocal('navigation')"
        :model-value="activeMobileOption"
        :options="mobileOptions"
        :selected-name="activeMobileName"
        @selected="selectSection"
      />
    </div>

    <UiContainer :is-loading="userSettingsStore.isSaving">
      <div class="settings_layout">
        <nav
          class="desktop_navigation"
          :aria-label="tLocal('navigation')"
        >
          <h1>{{ $t("settings._") }}</h1>

          <UiCustomScroll palette="neutral">
            <ul class="section_links">
              <li
                class="section_item"
                v-for="section in SETTINGS_SECTION_LIST"
                :key="section.id"
              >
                <UiLinkButton
                  data-action-log="settings.section.open"
                  :aria-current="isActive(section) ? 'page' : undefined"
                  :content-align="'left'"
                  :icon="{ icon: section.icon }"
                  :is-active="isActive(section)"
                  :no-background="true"
                  :no-border="!isActive(section)"
                  :to="localePath(section.path)"
                >
                  {{ $t(section.titleKey) }}
                </UiLinkButton>

                <ul
                  class="subsection_links"
                  v-if="isActive(section)"
                >
                  <li
                    v-for="subsection in getSubsections(section)"
                    :key="subsection.id"
                  >
                    <NuxtLink
                      class="subsection_link text_small"
                      data-action-log="settings.subsection.open"
                      :aria-current="
                        isActiveSubsection(subsection) ? 'location' : undefined
                      "
                      :class="{
                        current: isActiveSubsection(subsection),
                      }"
                      :to="{
                        hash: `#${subsection.id}`,
                        path: localePath(section.path),
                      }"
                    >
                      {{ $t(subsection.titleKey) }}
                    </NuxtLink>
                  </li>
                </ul>
              </li>
            </ul>
          </UiCustomScroll>
        </nav>

        <UiDivider
          class="desktop_divider"
          orientation="vertical"
        />

        <div class="active_section">
          <div class="section_content">
            <NuxtPage />
          </div>
        </div>
      </div>
    </UiContainer>
  </div>
</template>

<i18n
  lang="json"
  src="./settings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  definePageMeta,
  navigateTo,
  onMounted,
  shallowRef,
  useI18n,
  useLocalePath,
  useRoute,
} from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiContainer from "~/components/ui/Container/UiContainer.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

type SettingsSections = typeof SETTINGS_SECTIONS;
type SettingsSection = SettingsSections[keyof SettingsSections];
type SettingsSubsection = {
  [SectionId in keyof SettingsSections]: SettingsSections[SectionId]["subsections"][keyof SettingsSections[SectionId]["subsections"]];
}[keyof SettingsSections];

definePageMeta({
  middleware: "settings-auth",
});

const localePath = useLocalePath();
const route = useRoute();
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const { t: tLocal } = useI18n({
  useScope: "local",
});
const userSettingsStore = useUserSettingsStore();
const isNavigating = shallowRef(false);
const isMounted = shallowRef(false);
const SETTINGS_SECTION_LIST = Object.values(SETTINGS_SECTIONS);

onMounted(() => {
  isMounted.value = true;
});

const activeSection = computed(
  () =>
    SETTINGS_SECTION_LIST.find((section) => isActive(section)) ??
    SETTINGS_SECTIONS.account,
);
const mobileOptions = computed<UiSelectOption[]>(() =>
  SETTINGS_SECTION_LIST.map((section) => ({
    icon: section.icon,
    id: section.id,
    name: tGlobal(section.titleKey),
  })),
);
const activeMobileOption = computed(
  () =>
    mobileOptions.value.find(
      (option) => option.id === activeSection.value.id,
    ) ?? null,
);
const activeMobileName = computed(() =>
  tLocal("current_section", {
    section: tGlobal(activeSection.value.titleKey),
  }),
);

/**
 * Check whether a settings section matches the current localized route.
 *
 * @param section - Settings section to check
 * @return Whether the section is active
 */
function isActive(section: SettingsSection): boolean {
  return route.path === localePath(section.path);
}

/**
 * Get settings subsections in their content order.
 *
 * @param section - Settings section whose subsections to order
 * @return Subsections ordered as they appear in the section content
 */
function getSubsections(section: SettingsSection): SettingsSubsection[] {
  return Object.values(section.subsections);
}

/**
 * Check whether a settings subsection matches the current route hash.
 *
 * @param subsection - Settings subsection to check
 * @return Whether the subsection is the current in-page location
 */
function isActiveSubsection(subsection: SettingsSubsection): boolean {
  return isMounted.value && route.hash === `#${subsection.id}`;
}

async function selectSection(option: UiSelectOption) {
  const section = SETTINGS_SECTION_LIST.find(
    (settingsSection) => settingsSection.id === option.id,
  );

  if (!section || isActive(section) || isNavigating.value) {
    return;
  }

  globalThis.betterActionLogger?.add("settings.section.select");

  isNavigating.value = true;

  try {
    await navigateTo(localePath(section.path));
  } finally {
    // The parent settings page stays mounted between child routes, so the
    // select must become interactive again after navigation resolves.
    isNavigating.value = false;
  }
}
</script>

<style scoped>
.settings_page {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-6);
  width: 100%;

  .mobile_navigation {
    position: sticky;
    top: calc(var(--header-size) + var(--s-6));
    z-index: var(--z-sticky);
    width: 100%;
  }

  .settings_layout {
    display: flex;
    flex-grow: 1;
    width: 100%;

    .desktop_navigation {
      display: none;

      .section_links {
        display: flex;
        flex-direction: column;
        gap: var(--s-3);
        padding: 0;
        margin: 0;
        list-style: none;

        .section_item {
          display: flex;
          flex-direction: column;
          gap: var(--s-5);

          .subsection_links {
            display: flex;
            flex-direction: column;
            gap: var(--s-3);
            padding-inline-start: var(--s-10);

            .subsection_link {
              display: block;
              padding: var(--s-2) var(--s-5);
              opacity: 0.6;
              border-inline-start: var(--s-1) solid transparent;

              &.current {
                font-weight: 600;
                opacity: 1;
                border-inline-start-color: var(--plt-neutral-border-active);
              }

              @media (hover: hover) {
                &:hover {
                  opacity: 1;
                }
              }
            }
          }
        }
      }
    }

    .desktop_divider {
      display: none;
    }

    .active_section {
      flex: 1;
      min-width: 0;

      .section_content {
        display: flex;
        flex-direction: column;
        gap: var(--s-11);
        width: 100%;
      }
    }
  }

  @media (width >= 80rem) {
    .mobile_navigation {
      display: none;
    }

    .settings_layout {
      gap: var(--s-12);

      .desktop_navigation {
        /* Viewport minus the header, header/main gap, both container paddings,
           both container borders and the app's bottom padding */
        --max-navigation-height: calc(
          100dvh -
          var(--header-size) -
          var(--s-6) -
          var(--s-7) -
          var(--s-7) -
          var(--s-1) -
          var(--s-1) -
          var(--s-6)
        );

        position: sticky;
        top: calc(var(--header-size) + var(--s-6) + var(--s-7) + var(--s-1));

        display: flex;
        flex: 0 1 25%;
        flex-direction: column;
        gap: var(--s-8);
        align-self: flex-start;

        width: 25%;
        max-width: 20rem;
        max-height: var(--max-navigation-height);

        .section_links {
          flex: 1 1 auto;
          min-height: 0;
          max-height: calc(
            var(--max-navigation-height) -
            var(--s-19) -
            var(--s-8)
          );
          overflow-y: auto;
        }
      }

      .desktop_divider {
        display: block;
      }

      .active_section {
        padding-block: var(--s-8);

        .section_content {
          gap: var(--s-12);
          max-width: 48rem;
          margin-inline: auto;
        }
      }
    }
  }
}
</style>
