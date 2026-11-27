<template>
  <component
    class="note_placeholder"
    :is="props.position === 'end' ? 'div' : 'li'"
  >
    <form
      ref="formRef"
      :data-tutorial-target="NOTES_TUTORIAL_TARGETS.CREATE_NOTE_FORM"
      @focusout="formFocusoutHandler"
      @pointerdown.capture="formPointerdownHandler"
      @submit.prevent="submitHandler"
    >
      <UiInput
        ref="inputRef"
        v-model="nameValue"
        :button="{
          actionLog: 'note.create',
          type: 'submit',
          ariaLabel: t('create_note'),
        }"
        :icon="{
          icon: 'check',
        }"
        :is-loading="props.isLoading"
        :label="t('name_label')"
        :placeholder="t('name_placeholder')"
        @btnClick="submitHandler"
        @cancel="hide(true)"
        @emptyBackspace="hide(true)"
        @enter="submitHandler"
      />
    </form>
  </component>
</template>

<i18n
  lang="json"
  src="./NotePlaceholder.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { useI18n } from "#imports";

import {
  ADD_NOTE_CONTROL_ID,
  ADD_NOTE_END_CONTROL_ID,
} from "~/constants/spaces/domIds.js";
import { NOTES_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/notes.js";

import useNotesUiStore from "~/stores/spaces/values/notes/ui.ts";

import useActiveSpace from "~/composables/useActiveSpace.js";

import UiInput from "~/components/ui/Input/UiInput.vue";

const { t } = useI18n({
  useScope: "local",
});

const emit = defineEmits<{
  /**
   * Emitted on submit with a normalized note name.
   *
   * @description A blank or whitespace-only name is normalized to `null`.
   */
  create: [
    name: string | null,
  ];
}>();

const props = withDefaults(
  defineProps<{
    /**
     * Whether the note creation request is in flight
     *
     * @description
     * Passed to the input: its button shows a spinner, the input is blocked
     * from interaction and `aria-busy` marks it as updating
     */
    isLoading?: boolean;

    /**
     * Form location, native container and focus restoration target.
     *
     * @description
     * The start form is a list item. The end form sits below the grid and
     * lets native focus reveal the input above the mobile keyboard.
     */
    position?: "start" | "end";
  }>(),
  {
    isLoading: false,
    position: "start",
  },
);

const { isNoteAdding } = storeToRefs(useNotesUiStore());
const activeSpace = useActiveSpace();

const formRef = useTemplateRef("formRef");
const inputRef = useTemplateRef("inputRef");
const nameValue = shallowRef("");
let isPointerInteractionInside = false;
let pointerFrameId: number | null = null;

onBeforeUnmount(() => {
  if (pointerFrameId !== null) {
    cancelAnimationFrame(pointerFrameId);
  }
});

// The placeholder is mounted only when shown (v-if), so mounting is the
// show moment — focus the input right away
onMounted(() => {
  inputRef.value?.focus({
    preventScroll: props.position === "start",
  });
});

// The input is blurred while it is blocked (`inert`); restore the focus once
// the request is finished, so the user can keep typing
watch(
  () => props.isLoading,
  (isLoading) => {
    if (isLoading) {
      return;
    }

    inputRef.value?.focus({
      preventScroll: props.position === "start",
    });
  },
);

/**
 * Hide the placeholder (leave the "add note" mode)
 */
function hide(restoreFocus = false) {
  if (props.isLoading) {
    return;
  }

  const spaceId = activeSpace.value?.id;
  const restoreFocusId =
    props.position === "end" ? ADD_NOTE_END_CONTROL_ID : ADD_NOTE_CONTROL_ID;
  isNoteAdding.value = false;
  nameValue.value = "";

  if (restoreFocus) {
    nextTick(() => {
      if (activeSpace.value?.id !== spaceId || isNoteAdding.value) {
        return;
      }
      const target =
        document.getElementById(restoreFocusId) ??
        document.getElementById(ADD_NOTE_CONTROL_ID);
      target?.focus({
        preventScroll: true,
      });
    });
  }
}

/**
 * Mark a pointer interaction that started inside the form
 *
 * @description Safari may blur the input without focusing a clicked button,
 * so the resulting `focusout` has no `relatedTarget`. Keep the marker through
 * that synchronous focus transition, then clear it before later interactions.
 */
function formPointerdownHandler() {
  isPointerInteractionInside = true;

  if (pointerFrameId !== null) {
    cancelAnimationFrame(pointerFrameId);
  }
  pointerFrameId = requestAnimationFrame(() => {
    pointerFrameId = null;
    isPointerInteractionInside = false;
  });
}

/**
 * Hide the placeholder when focus leaves its form
 *
 * @description
 * `focusout` bubbles (unlike `blur`), so the whole form is covered. Focus
 * moves between the form's own elements (input, submit button) without
 * hiding it — checked via `relatedTarget`
 */
function formFocusoutHandler(event: FocusEvent) {
  // While loading the input is `inert`, which blurs it programmatically —
  // the user has not left the form, so it must stay open
  if (props.isLoading || isPointerInteractionInside) {
    return;
  }

  const formEl = formRef.value;

  if (
    formEl === null ||
    (event.relatedTarget instanceof Node &&
      formEl.contains(event.relatedTarget))
  ) {
    return;
  }

  hide();
}

/**
 * Emit the creation with the normalized entered name
 *
 * @description
 * An empty or whitespace-only name is represented as `null`; otherwise the
 * trimmed name is emitted.
 */
function submitHandler() {
  if (props.isLoading) {
    return;
  }
  const trimmedName = nameValue.value.trim();
  const name = trimmedName.length === 0 ? null : trimmedName;

  emit("create", name);
}
</script>

<style scoped>
.note_placeholder {
  display: flex;
  align-items: center;

  height: fit-content;
  padding: var(--s-6);

  color: var(--plt-neutral-text-default);
  background: var(--surface-default);
  border-color: var(--plt-neutral-border-default);
  border-style: solid;
  border-width: var(--s-1);

  border-radius: var(--s-7);

  form {
    display: flex;

    width: 100%;
    border-radius: var(--br-1);
  }
}
</style>
