<template>
  <SettingsSubsection
    :id="SETTINGS_SECTIONS.application.subsections.themePalette.id"
    :title="$t(SETTINGS_SECTIONS.application.subsections.themePalette.titleKey)"
  >
    <p>{{ t("description") }}</p>
    <UiDropdown
      class="palette_dropdown"
      fit-content
      v-model:open="open"
    >
      <template #trigger="{ panelId, toggle }">
        <UiButton
          aria-haspopup="dialog"
          ref="triggerRef"
          :aria-controls="panelId"
          :aria-expanded="open"
          :aria-label="
            t('choose', {
              palette: selectedName,
            })
          "
          :disabled="blocked"
          :palette="resolvedPalette"
          @click="toggle"
        >
          {{ selectedName }}
        </UiButton>
      </template>

      <div
        class="palette_options"
        role="dialog"
        ref="optionsRef"
        :aria-label="t('dialog')"
      >
        <UiPaletteGrid
          :disabled="unavailable"
          :selected="selected === 'random' ? null : selected"
          @select="select"
        />
        <UiDivider :thickness="'--s-1'" />
        <UiCheckbox
          :disabled="unavailable"
          :label="t('random')"
          :model-value="selected === 'random'"
          @update:model-value="select($event ? 'random' : lastFixedPalette)"
        />
      </div>
    </UiDropdown>
  </SettingsSubsection>
</template>

<i18n
  lang="json"
  src="./ThemePaletteSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, nextTick, shallowRef, useTemplateRef, watch } from "vue";
import { useI18n } from "#imports";

import type { ThemePalette } from "~~/shared/types/users.js";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import useThemePaletteStore from "~/stores/themePalette.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiPaletteGrid from "~/components/ui/PaletteGrid/UiPaletteGrid.vue";

const { t: globalT } = useI18n({
  useScope: "global",
});
const { t } = useI18n({
  useScope: "local",
});
const userSettingsStore = useUserSettingsStore();
const themePaletteStore = useThemePaletteStore();
const open = shallowRef(false);
const triggerRef = useTemplateRef("triggerRef");
const optionsRef = useTemplateRef("optionsRef");
const selected = computed(() => userSettingsStore.settings.themePalette);
const lastFixedPalette = shallowRef<Exclude<ThemePalette, "random">>("neutral");
const selectedName = computed(() =>
  selected.value === "random"
    ? t("random")
    : globalT(`color.palettes.${selected.value}`),
);
const unavailable = computed(
  () => userSettingsStore.isLoading || !userSettingsStore.isLoaded,
);
const blocked = computed(() => unavailable.value || userSettingsStore.isSaving);
const resolvedPalette = computed(() =>
  userSettingsStore.isLoaded ? themePaletteStore.palette : "neutral",
);

/**
 * Focus the selected option without scrolling its dropdown out of position.
 */
function focusSelection() {
  optionsRef.value
    ?.querySelector<HTMLButtonElement>(
      'button[aria-pressed="true"], button[role="checkbox"][aria-checked="true"]',
    )
    ?.focus({
      preventScroll: true,
    });
}

watch(
  selected,
  (palette) => {
    if (palette !== "random") {
      lastFixedPalette.value = palette;
    }
  },
  {
    immediate: true,
  },
);

watch(open, async (isOpen) => {
  if (isOpen) {
    await nextTick();
    focusSelection();
  }
});

/**
 * Close the picker before saving the selected preference.
 *
 * @description
 * Keep outgoing choices visually stable while the store saves optimistically.
 * Failed saves roll back without reopening; completion restores trigger focus.
 *
 * @param palette - Registered palette or random mode
 */
async function select(palette: ThemePalette) {
  if (blocked.value) {
    return;
  }
  if (palette === selected.value) {
    open.value = false;
    await nextTick();
    triggerRef.value?.focus();
    return;
  }

  globalThis.betterActionLogger?.add("userSettings.themePalette.change");
  open.value = false;
  await userSettingsStore.update("themePalette", palette);
  await nextTick();
  triggerRef.value?.focus();
}
</script>

<style scoped>
.palette_options {
  display: flex;
  flex-direction: column;
  gap: var(--s-5);
}
</style>
