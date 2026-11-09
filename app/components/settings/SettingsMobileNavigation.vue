<template>
  <UiDropdown
    class="settings_mobile_navigation"
    v-model:open="open"
    :is-loading="isNavigating"
    :match-trigger-width="true"
  >
    <template #trigger="{ open: isOpen, panelId, toggle }">
      <UiButton
        class="navigation_toggle"
        :aria-controls="panelId"
        :aria-expanded="isOpen"
        :content-align="'left'"
        :icon="{
          icon: activeSection.icon,
        }"
        :is-loading="isNavigating"
        @click="toggle"
      >
        <span class="trigger_label">
          {{
            tLocal("current_section", {
              section: tGlobal(activeSection.titleKey),
            })
          }}
        </span>

        <UiIcon
          class="navigation_expand"
          v-if="!isNavigating"
          :icon="isOpen ? 'collapse' : 'expand'"
          :scale="0.8"
        />
      </UiButton>
    </template>

    <nav :aria-label="props.navigationLabel">
      <ul class="section_links">
        <li
          class="section_item"
          v-for="section in SETTINGS_SECTION_LIST"
          :key="section.id"
        >
          <UiLinkButton
            class="section_link"
            :aria-current="isActive(section) ? 'page' : undefined"
            :content-align="'left'"
            :icon="{
              icon: section.icon,
            }"
            :is-active="isActive(section)"
            :no-background="true"
            :no-border="!isActive(section)"
            :to="localePath(section.path)"
            @click.prevent="openSection(section)"
          >
            <span>{{ tGlobal(section.titleKey) }}</span>

            <UiIcon
              class="current_marker"
              icon="check"
              v-if="isActive(section)"
              :scale="0.8"
            />
          </UiLinkButton>

          <ul class="subsection_links">
            <li
              v-for="subsection in getSubsections(section)"
              :key="subsection.id"
            >
              <NuxtLink
                class="subsection_link text_small"
                :aria-current="
                  isActiveSubsection(section, subsection)
                    ? 'location'
                    : undefined
                "
                :class="{
                  current: isActiveSubsection(section, subsection),
                }"
                :to="{
                  hash: `#${subsection.id}`,
                  path: localePath(section.path),
                }"
                @click.prevent="openSubsection(section, subsection)"
              >
                <span>{{ tGlobal(subsection.titleKey) }}</span>

                <UiIcon
                  class="current_marker"
                  icon="check"
                  v-if="isActiveSubsection(section, subsection)"
                  :scale="0.8"
                />
              </NuxtLink>
            </li>
          </ul>
        </li>
      </ul>
    </nav>
  </UiDropdown>
</template>

<i18n
  lang="json"
  src="./SettingsMobileNavigation.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  navigateTo,
  onMounted,
  shallowRef,
  useI18n,
  useLocalePath,
  useRoute,
} from "#imports";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

type SettingsSections = typeof SETTINGS_SECTIONS;
type SettingsSection = SettingsSections[keyof SettingsSections];
type SettingsSubsection = {
  [SectionId in keyof SettingsSections]: SettingsSections[SectionId]["subsections"][keyof SettingsSections[SectionId]["subsections"]];
}[keyof SettingsSections];

const props = defineProps<{
  navigationLabel: string;
}>();

const localePath = useLocalePath();
const route = useRoute();
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const { t: tLocal } = useI18n({
  useScope: "local",
});

const open = shallowRef(false);
const isMounted = shallowRef(false);
const isNavigating = shallowRef(false);
const SETTINGS_SECTION_LIST = Object.values(SETTINGS_SECTIONS);

onMounted(() => {
  isMounted.value = true;
});

const activeSection = computed(
  () =>
    SETTINGS_SECTION_LIST.find((section) => isActive(section)) ??
    SETTINGS_SECTIONS.account,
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
 * Check whether a settings subsection matches the current route and hash.
 *
 * @param section - Parent settings section
 * @param subsection - Settings subsection to check
 * @return Whether the subsection is the current in-page location
 */
function isActiveSubsection(
  section: SettingsSection,
  subsection: SettingsSubsection,
): boolean {
  return (
    isMounted.value && isActive(section) && route.hash === `#${subsection.id}`
  );
}

/**
 * Navigate to a settings destination once and close the dropdown.
 *
 * @param section - Destination settings section
 * @param hash - Optional destination subsection hash
 * @param actionLog - Stable semantic target for the accepted navigation
 */
async function openDestination(
  section: SettingsSection,
  hash: string,
  actionLog: "settings.section.open" | "settings.subsection.open",
) {
  const path = localePath(section.path);

  if (isNavigating.value) {
    return;
  }

  open.value = false;

  if (route.path === path && route.hash === hash) {
    return;
  }

  globalThis.betterActionLogger?.add(actionLog);
  isNavigating.value = true;

  try {
    await navigateTo({
      ...(hash
        ? {
            hash,
          }
        : {}),
      path,
    });
  } finally {
    // The parent settings page stays mounted between child routes, so the
    // trigger must become interactive again after navigation resolves.
    isNavigating.value = false;
  }
}

/**
 * Open a settings section from its beginning.
 *
 * @param section - Destination settings section
 */
function openSection(section: SettingsSection) {
  return openDestination(section, "", "settings.section.open");
}

/**
 * Open a subsection within its settings section.
 *
 * @param section - Parent settings section
 * @param subsection - Destination settings subsection
 */
function openSubsection(
  section: SettingsSection,
  subsection: SettingsSubsection,
) {
  return openDestination(
    section,
    `#${subsection.id}`,
    "settings.subsection.open",
  );
}
</script>

<style scoped>
.settings_mobile_navigation {
  width: 100%;

  .navigation_toggle {
    min-width: 0;
    padding-inline: var(--s-6);

    .trigger_label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .navigation_expand {
      flex-shrink: 0;
      margin-inline-start: auto;
    }
  }

  .section_links,
  .subsection_links {
    display: flex;
    flex-direction: column;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .section_links {
    gap: var(--s-3);

    .section_item {
      display: flex;
      flex-direction: column;
      gap: var(--s-2);

      .subsection_links {
        gap: var(--s-2);
        padding-inline-start: var(--s-10);

        .subsection_link {
          display: flex;
          align-items: center;
          gap: var(--s-3);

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

  .current_marker {
    flex-shrink: 0;
    margin-inline-start: auto;
  }
}

:deep(.navigation_toggle > .content),
:deep(.section_link > .content) {
  width: 100%;
  min-width: 0;
}

:deep(.section_link > .content) {
  justify-content: flex-start;
}
</style>
