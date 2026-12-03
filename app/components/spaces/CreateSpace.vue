<template>
  <form class="creation">
    <div class="heading">
      <h1
        tabindex="-1"
        ref="headingRef"
        :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.INTRO"
      >
        {{ t("creation_title") }}
      </h1>

      <SpaceCreationTutorial
        :pending="isCreating || props.postCreatePending"
        :space-type="spaceTypeModel ? (spaceTypeModel.id as SpaceType) : null"
      />
    </div>

    <div
      class="details"
      :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.DETAILS"
    >
      <UiInput
        v-model="spaceNameModel"
        v-model:is-valid="isNameValid"
        :label="t('name')"
        :label-visible="true"
        :max-length="MAX_SPACE_NAME"
        :placeholder="t('name_example')"
      />

      <UiInput
        v-model="spaceDescriptionModel"
        v-model:is-valid="isDescriptionValid"
        :label="t('description')"
        :label-visible="true"
        :max-length="MAX_SPACE_DESCRIPTION"
        :placeholder="t('description_example')"
      />
    </div>

    <SpaceBaseOptions
      v-model="spaceBaseSettingsModel"
      :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.BASE_SETTINGS"
    />

    <UiSelect
      v-model="spaceTypeModel"
      :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.TYPE"
      :highlight="isCreateAttempted && spaceTypeModel === null"
      :label="t('type')"
      :label-visible="true"
      :options="spaceTypeOptions"
      :placeholder="t('type_placeholder')"
      :required="true"
    />

    <SpaceOptions
      v-if="spaceTypeModel"
      :key="spaceTypeModel.id"
      v-model="spaceSettingsModel"
      :data-tutorial-target="
        spaceSettingsModel === null
          ? undefined
          : SPACE_CREATION_TUTORIAL_TARGETS.SETTINGS
      "
      :type="spaceTypeModel.id as SpaceType"
    />

    <!-- Disabled only on overflow (its error is already shown by `UiInput`):
         a disabled button receives no clicks, so while the type is not
         selected the button stays clickable and highlights the select -->
    <UiButton
      data-action-log="space.create"
      style="margin-top: var(--s-5);"
      :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.CREATE"
      :disabled="!(isNameValid && isDescriptionValid)"
      :is-loading="isCreating || props.postCreatePending"
      :type="'button'"
      @click="handler"
    >
      {{ $t("action.create") }}
    </UiButton>
  </form>
</template>

<i18n
  lang="json"
  src="./CreateSpace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, shallowRef, useTemplateRef, watch } from "vue";
import { useI18n, useUserSession } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types";
import type { SpaceCreationPreset } from "~/types/spaces/creation.js";
import type { SpaceBaseSettings } from "~~/shared/types/spaces/baseSettings.js";
import type {
  SpaceBase,
  SpaceFull,
  SpaceType,
} from "~~/shared/types/spaces/core.ts";

import { SPACE_CREATION_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/creation.js";
import typesOptions from "~/constants/spaces/typesOptions.ts";
import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/spaces/baseSettings.js";
import {
  MAX_SPACE_DESCRIPTION,
  MAX_SPACE_NAME,
} from "~~/shared/constants/spaces/index.js";

import useActiveSpaceStore from "~/stores/spaces/active.ts";
import useSpacesStore from "~/stores/spaces/index.ts";

import useToast from "~/composables/useToast.ts";

import SpaceBaseOptions from "./SpaceBaseOptions.vue";
import SpaceOptions from "./SpaceOptions.vue";
import SpaceCreationTutorial from "./tutorial/SpaceCreationTutorial.vue";

const props = defineProps<{
  initialType?: SpaceType | null;
  postCreatePending?: boolean;
  preset?: SpaceCreationPreset | null;
}>();

const emit = defineEmits<{
  created: [
    space: Pick<SpaceBase, "id" | "type">,
  ];
}>();

const { locale, t } = useI18n({
  useScope: "local",
});
const spaceStore = useSpacesStore();
const activeSpaceStore = useActiveSpaceStore();
const { user } = useUserSession();
const toast = useToast();
const headingRef = useTemplateRef<HTMLElement>("headingRef");

const spaceNameModel = shallowRef("");
const spaceDescriptionModel = shallowRef("");
/**
 * Whether the name and description inputs are valid (filled within their
 * max length), reported by `UiInput` via the `isValid` model
 */
const isNameValid = shallowRef(true);
const isDescriptionValid = shallowRef(true);
const spaceTypeOptions = computed<UiSelectOption[]>(() =>
  typesOptions(locale.value).map((option) => ({
    id: option.type,
    name: option.name,
    icon: option.icon,
  })),
);
const spaceTypeModel = shallowRef<UiSelectOption | null>(
  props.initialType
    ? (spaceTypeOptions.value.find(
        (option) => option.id === props.initialType,
      ) ?? null)
    : null,
);
/**
 * Space type-specific settings, filled by `SpaceOptions`
 *
 * @description
 * `null` when no type is selected, the selected type has no settings, or
 * they are not initialized yet; an object of the type's settings otherwise
 */
const spaceSettingsModel = shallowRef<SpaceFull["settings"] | null>(null);
/**
 * Base space settings, shared by all space types, filled by
 * `SpaceBaseOptions`
 */
const spaceBaseSettingsModel = shallowRef<SpaceBaseSettings>({
  ...DEFAULT_BASE_SETTINGS,
});
// Reset settings model if type changed
watch(spaceTypeModel, () => {
  spaceSettingsModel.value = null;
});

const isFormCorrect = computed(
  () =>
    spaceTypeModel.value !== null &&
    isNameValid.value &&
    isDescriptionValid.value,
);
/**
 * Whether the user has already tried to create the space with an
 * incorrect form
 *
 * @description
 * After the first failed attempt, fields that must be filled in (the type
 * select) stay highlighted until they become correct
 */
const isCreateAttempted = shallowRef(false);
/**
 * Whether the space creation request is in flight
 *
 * @description
 * Puts the submit button into the loader state and blocks repeated submits
 * until the create + refetch round trip is finished
 */
const isCreating = shallowRef(false);

async function handler() {
  if (isCreating.value || props.postCreatePending) {
    return;
  }

  if (!isFormCorrect.value) {
    isCreateAttempted.value = true;
    return;
  }

  if (
    !(
      spaceTypeModel.value?.id &&
      user.value?.id &&
      spaceSettingsModel.value &&
      isFormCorrect.value
    )
  ) {
    return;
  }

  isCreating.value = true;

  // The API accepts an array, but the app creates a single space at a
  // time (see `spaceStore.create`), so only the first result is handled.
  // Batch creation will need per-item success/failure reporting
  const createResponse = await spaceStore.create([
    {
      id: null,
      baseSettings: spaceBaseSettingsModel.value,
      createdAt: null,
      updatedAt: null,
      name: spaceNameModel.value.length > 0 ? spaceNameModel.value : null,
      description:
        spaceDescriptionModel.value.length > 0
          ? spaceDescriptionModel.value
          : null,
      type: spaceTypeModel.value.id as SpaceType,
      userId: user.value.id,
      values:
        props.preset?.type === spaceTypeModel.value.id
          ? props.preset.values
          : [],
      settings: spaceSettingsModel.value,
    },
  ]);

  if (!createResponse.ok) {
    // The error toast is shown by the store request; keep the form as-is, so
    // the user can retry the creation
    isCreating.value = false;
    return;
  }

  const [createdSpace] = createResponse.data.success;
  if (!createdSpace) {
    // The API reports a failed creation without an HTTP error (207) — with a
    // single space it means nothing was created
    isCreating.value = false;
    toast.show({
      description: t("errors.create_failed"),
      type: "error",
    });
    return;
  }

  // Best-effort refresh of the list so the created space becomes visible;
  // a failure here is only a warning — the space itself is already created
  await spaceStore.fetch(undefined, {
    onError: "warning",
  });

  isCreating.value = false;

  activeSpaceStore.setActive(createdSpace.id);
  emit("created", {
    id: createdSpace.id,
    type: spaceTypeModel.value.id as SpaceType,
  });
}

defineExpose({
  focusHeading: () => headingRef.value?.focus(),
});
</script>

<style scoped>
.creation {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-7);

  align-self: center;
  justify-content: center;

  max-width: 320px;

  align-items: flex-start;

  @media (width < 80rem) {
    justify-content: flex-start;
  }

  .heading,
  .details {
    display: flex;
    flex-direction: column;
    gap: var(--s-7);
    width: 100%;
  }

  .heading {
    gap: var(--s-3);
  }

  h1 {
    align-self: center;
    text-align: center;
  }

  p {
    text-align: center;
  }
}
</style>
