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
        :settings-help="optionsRef?.tutorial?.()"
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
      :require-protection="requireProtection"
    />

    <UiSelect
      v-model="spaceTypeModel"
      :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.TYPE"
      :disabled="isCreating || props.postCreatePending"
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
      ref="optionsRef"
      v-model="spaceSettingsModel"
      :data-tutorial-target="
        spaceSettingsModel === null && !optionsRef?.tutorial?.()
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
import {
  computed,
  onBeforeUnmount,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { useI18n, useUserSession } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types";
import type {
  CreationPreparation,
  SpaceCreationPreset,
} from "~/types/spaces/creation.js";
import type { SpaceBaseSettings } from "~~/shared/types/spaces/baseSettings.js";
import type {
  SpaceBase,
  SpaceFull,
  SpaceType,
} from "~~/shared/types/spaces/core.ts";

import { SPACE_CREATION_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/creation.js";
import typesOptions from "~/constants/spaces/typesOptions.ts";
import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/spaces/baseSettings.js";
import { REQUIRE_CREATION_PROTECTION } from "~~/shared/constants/spaces/creationPolicy.js";
import {
  MAX_SPACE_DESCRIPTION,
  MAX_SPACE_NAME,
} from "~~/shared/constants/spaces/index.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

import useActiveSpaceStore from "~/stores/spaces/active.ts";
import useSpacesStore from "~/stores/spaces/index.ts";

import useToast from "~/composables/useToast.ts";

import SpaceBaseOptions from "./SpaceBaseOptions.vue";
import SpaceOptions from "./SpaceOptions.vue";
import SpaceCreationTutorial from "./tutorial/SpaceCreationTutorial.vue";

const props = defineProps<{
  /**
   * Preselect the requested type. Omit or pass null to start unselected.
   */
  initialType?: SpaceType | null;
  /**
   * Keep submission and the tutorial disabled during post-creation work.
   *
   * @default false
   */
  postCreatePending?: boolean;
  /**
   * Supply initial values only for the matching space type.
   *
   * @description
   * Omit or pass null to use the type's normal creation flow.
   */
  preset?: SpaceCreationPreset | null;
}>();

const emit = defineEmits<{
  created: [
    space: Pick<SpaceBase, "id" | "type">,
    discard?: (() => void) | undefined,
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

/**
 * Access type-specific preparation without reading the form's secrets.
 */
const optionsRef =
  useTemplateRef<InstanceType<typeof SpaceOptions>>("optionsRef");

const requireProtection = computed(() =>
  Boolean(
    spaceTypeModel.value &&
      REQUIRE_CREATION_PROTECTION[spaceTypeModel.value.id as SpaceType],
  ),
);

/**
 * Invalidate pending preparation when the form unmounts or changes type.
 */
let generation = 0;

onBeforeUnmount(() => {
  generation++;
});

watch(
  spaceTypeModel,
  () => {
    generation++;
    spaceBaseSettingsModel.value = {
      ...spaceBaseSettingsModel.value,
      deleteRequiresPassword:
        requireProtection.value || DEFAULT_BASE_SETTINGS.deleteRequiresPassword,
    };
    spaceSettingsModel.value = null;
  },
  {
    immediate: true,
  },
);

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

/**
 * Prepare, validate and create one space for the current account.
 *
 * @description
 * A type may resolve an interrupted request before retrying. A successful
 * creation passes any cleanup callback to the navigation owner.
 */
async function handler() {
  if (isCreating.value || props.postCreatePending) {
    return;
  }

  if (!isFormCorrect.value) {
    isCreateAttempted.value = true;
    return;
  }

  if (!(spaceTypeModel.value?.id && user.value?.id)) {
    return;
  }

  isCreating.value = true;

  const current = generation;
  const currentOwner = user.value.id;
  const isCurrent = () =>
    current === generation && user.value?.id === currentOwner;

  let preparation: CreationPreparation | null | undefined;

  try {
    preparation = await optionsRef.value?.prepare?.();

    if (!isCurrent() || preparation === null) {
      return;
    }

    const validated = SpacesValidator.toCreate({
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
      userId: currentOwner,
      values:
        preparation?.values ??
        (props.preset?.type === spaceTypeModel.value.id
          ? props.preset.values
          : []),
      settings: spaceSettingsModel.value,
    });

    if (!validated.data) {
      toast.show({
        description: t("errors.create_failed"),
        type: "error",
      });
      return;
    }

    const createResponse = await spaceStore.create([
      validated.data,
    ]);

    if (!isCurrent()) {
      return;
    }

    const createdSpace = createResponse.ok
      ? createResponse.data.success[0]
      : await preparation?.resolve();

    if (!isCurrent()) {
      return;
    }

    if (!(createResponse.ok || createdSpace)) {
      // The error toast is shown by the store request; keep the form as-is, so
      // the user can retry the creation
      return;
    }

    if (!createdSpace) {
      if (createResponse.ok) {
        preparation?.failure?.(createResponse.data.failed[0]?.reason);
      }

      // The API reports a failed creation without an HTTP error (207) — with a
      // single space it means nothing was created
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

    if (!isCurrent()) {
      return;
    }

    const discard = preparation?.finish(createdSpace.id);
    preparation = undefined;
    activeSpaceStore.setActive(createdSpace.id);

    const created = {
      id: createdSpace.id,
      type: validated.data.type,
    };

    if (discard) {
      emit("created", created, discard);
    } else {
      emit("created", created);
    }
  } finally {
    isCreating.value = false;
    preparation?.finish(null);
  }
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
