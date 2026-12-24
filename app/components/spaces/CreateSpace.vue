<template>
  <UiDialog
    close-action-log="space.create.close"
    fullscreen="mobile"
    :is-loading="pending"
    :model-value="true"
    @cancel="emit('close')"
  >
    <template #header="{ titleId }">
      <h2
        :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.INTRO"
        :id="titleId"
      >
        {{ t("creation_title") }}
      </h2>
    </template>
    <div
      class="creation"
      :inert="pending"
    >
      <SpaceCreationTutorial
        :pending="pending"
        :settings-help="optionsRef?.tutorial?.()"
        :space-type="spaceTypeModel ? (spaceTypeModel.id as SpaceType) : null"
      />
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
        listbox-fixed
        v-model="spaceTypeModel"
        :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.TYPE"
        :disabled="
          pending || Boolean(props.transfer || props.preset || props.postAction)
        "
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
    </div>
    <component
      :is="postActionComponent"
      v-if="postActionComponent && createdSpace && props.postAction"
      :data="props.postAction.data"
      :space-id="createdSpace.id"
      @completed="completePostAction"
    />
    <template #actions>
      <UiButton
        data-action-log="space.create.cancel"
        no-background
        :disabled="pending"
        @click="emit('close')"
      >
        {{ $t("action.cancel") }}
      </UiButton>
    </template>
    <template #primary-action>
      <UiButton
        data-action-log="space.create"
        :data-tutorial-target="SPACE_CREATION_TUTORIAL_TARGETS.CREATE"
        :disabled="!areFieldsValid"
        :is-loading="pending"
        @click="handler"
      >
        {{ $t("action.create") }}
      </UiButton>
    </template>
  </UiDialog>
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
  SpaceCreationPostAction,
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

import tutorialOffer from "~/utils/spaces/tutorialOffer.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

import useActiveSpaceStore from "~/stores/spaces/active.ts";
import useSpacesStore from "~/stores/spaces/index.ts";

import useToast from "~/composables/useToast.ts";

import __spaceCreationPostActionComponentMap from "./creation/_.js";

import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import SpaceBaseOptions from "./SpaceBaseOptions.vue";
import SpaceOptions from "./SpaceOptions.vue";
import SpaceCreationTutorial from "./tutorial/SpaceCreationTutorial.vue";

const props = defineProps<{
  /**
   * Preselect the requested type. Omit or pass null to start unselected.
   */
  initialType?: SpaceType | null;
  /**
   * Run a registered action after creating a matching space.
   */
  postAction?: SpaceCreationPostAction | null;
  /**
   * Transfer entries from a live source before opening the new space.
   *
   * @description
   * Keeps the destination type fixed. Return false to retain the source.
   */
  transfer?: (spaceId: SpaceBase["id"]) => Promise<boolean>;
  /**
   * Supply initial values only for the matching space type.
   *
   * @description
   * Omit or pass null to use the type's normal creation flow.
   */
  preset?: SpaceCreationPreset | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const { locale, t } = useI18n({
  useScope: "local",
});

const spaceStore = useSpacesStore();
const activeSpaceStore = useActiveSpaceStore();
const { user } = useUserSession();
const toast = useToast();
const createdSpace = shallowRef<Pick<SpaceBase, "id" | "type"> | null>(null);
const postActionComponent = computed(() => {
  const space = createdSpace.value;
  return space && props.postAction?.type === space.type
    ? __spaceCreationPostActionComponentMap[space.type]
    : undefined;
});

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

// Keep the type selector's existing validation on the first submit attempt.
const areFieldsValid = computed(
  () =>
    isNameValid.value &&
    isDescriptionValid.value &&
    (optionsRef.value?.isValid ?? true),
);
const isFormCorrect = computed(
  () => spaceTypeModel.value !== null && areFieldsValid.value,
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
 * until the create and list refresh requests have finished
 */
const isCreating = shallowRef(false);
const pending = computed(() => isCreating.value || createdSpace.value !== null);

/**
 * Offer the tutorial before the newly active space mounts.
 *
 * @param space - Created space whose follow-up work has finished
 */
function openCreatedSpace(space: Pick<SpaceBase, "id" | "type">) {
  tutorialOffer.write({
    spaceId: space.id,
    type: space.type,
  });
  activeSpaceStore.setActive(space.id);
  emit("close");
}

/**
 * Finish the registered action without reopening a terminated session.
 *
 * @param sessionEnded - Whether the action lost its session
 */
function completePostAction(sessionEnded: boolean) {
  if (sessionEnded || !createdSpace.value) {
    emit("close");
    return;
  }
  openCreatedSpace(createdSpace.value);
}

/**
 * Prepare, validate and create one space for the current account.
 *
 * @description
 * A type may resolve an interrupted request before retrying. A successful
 * creation keeps the source mounted until any transfer has finished.
 */
async function handler() {
  if (pending.value) {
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

    const creationResult = createResponse.ok
      ? createResponse.data.success[0]
      : await preparation?.resolve();

    if (!isCurrent()) {
      return;
    }

    if (!(createResponse.ok || creationResult)) {
      // The error toast is shown by the store request; keep the form as-is, so
      // the user can retry the creation
      return;
    }

    if (!creationResult) {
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

    // Retry only the list read. Never repeat creation or transfer entries to
    // a destination that cannot be opened from the local list.
    const refreshList = () =>
      spaceStore.fetch(undefined, {
        deferSelection: true,
        onError: "silent",
      });
    const result = await refreshList();
    if (!(result.ok || result.error.cancelled) && isCurrent()) {
      await refreshList();
    }

    if (!isCurrent()) {
      return;
    }

    if (!spaceStore.spaces.some((space) => space.id === creationResult.id)) {
      toast.show({
        description: t("errors.refresh_failed"),
        type: "warning",
      });
      emit("close");
      return;
    }

    const created = {
      id: creationResult.id,
      type: validated.data.type,
    };
    const discard = preparation?.finish(created.id);
    preparation = undefined;
    createdSpace.value = created;

    if (postActionComponent.value) {
      return;
    }

    if (props.transfer) {
      try {
        const transferred = await props.transfer(created.id);
        if (!(transferred && isCurrent())) {
          emit("close");
          return;
        }
      } finally {
        discard?.();
      }
    }
    openCreatedSpace(created);
  } finally {
    isCreating.value = false;
    preparation?.finish(null);
  }
}
</script>

<style scoped>
.creation,
.details {
  display: flex;
  flex-direction: column;
  gap: var(--s-7);
  min-width: 0;
}
</style>
