import {
  computed,
  nextTick,
  onScopeDispose,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import type z from "zod";
import {
  onBeforeRouteLeave,
  onBeforeRouteUpdate,
  useEventListener,
  useI18n,
  useRequestHeaders,
  useUserSession,
} from "#imports";

import type {
  UserProfile,
  UserProfileUpdate,
} from "~~/shared/types/profile.js";

import useProfileAvatarStore from "~/stores/profile/avatar.js";
import useProfileDraftStore from "~/stores/profile/draft.js";
import useSessionLifecycleStore from "~/stores/sessionLifecycle.js";

import useContainerLoading from "~/composables/useContainerLoading.js";
import useSafeFetch from "~/composables/useSafeFetch.js";
import useToast from "~/composables/useToast.js";

/**
 * Configure profile persistence and validation of local field drafts.
 *
 * @template Data - Complete profile DTO validated and saved by this editor
 */
type UseProfileSectionOptions<Data extends UserProfile> = {
  /**
   * API endpoint used to load and save the profile section.
   *
   * @description
   * Reads the complete DTO with GET and submits validated updates with PATCH.
   */
  endpoint: string;

  /**
   * Schema validating the complete canonical draft before saving.
   *
   * @description
   * Validation failures become field errors. Successful parsed output supplies
   * the save request body.
   */
  schema: z.ZodType<Data>;

  /**
   * Report unsaved field input outside the canonical profile draft.
   *
   * @description
   * Optional reactive selector combined with canonical-draft changes while
   * editing. Returning true keeps navigation and unload guards active, even
   * when incomplete visible text has not changed the DTO.
   */
  additionalDirty?: () => boolean;

  /**
   * Report validation errors for field drafts outside the canonical DTO.
   *
   * @description
   * Evaluated on each save attempt. Keys are form-field paths and values are
   * ready-to-display localized messages. A non-empty map blocks saving even
   * when the schema accepts the canonical draft; omit or return an empty map
   * when no local input errors remain.
   */
  inputErrors?: () => Record<string, string>;
};

/**
 * Own the complete profile's fetch, draft, validation and save lifecycle.
 *
 * @template Data - Complete profile DTO
 * @description
 * Local field drafts can report unsaved input and validation errors separately
 * from the canonical DTO, preventing incomplete text from saving an old value.
 *
 * @param options - Schema, endpoint and optional local input-state selectors
 * @return Profile state and explicit editor actions
 */
export default function <Data extends UserProfile>(
  options: UseProfileSectionOptions<Data>,
) {
  const request = useSafeFetch();
  const headers = import.meta.server
    ? useRequestHeaders([
        "cookie",
      ])
    : undefined;
  const loading = useContainerLoading();
  const avatarStore = useProfileAvatarStore();
  const avatarFile = shallowRef<File | null>(null);
  const avatarAction = shallowRef<UserProfileUpdate["avatarAction"]>("keep");
  const draftStore = useProfileDraftStore();
  const sessionLifecycle = useSessionLifecycleStore();
  const { loggedIn, user } = useUserSession();
  const sessionUserId = user.value?.id;
  const { t } = useI18n({
    useScope: "global",
  });
  const toast = useToast();
  const formRef = useTemplateRef<HTMLFormElement>("formRef");
  const saved = shallowRef<Data | null>(null);
  const draft = shallowRef<Data | null>(null);
  const editing = shallowRef(false);
  const isSaving = shallowRef(false);
  const error = shallowRef<string | null>(null);
  const errors = shallowRef<Record<string, string>>({});
  const dirty = computed(
    () =>
      editing.value &&
      (avatarAction.value !== "keep" ||
        JSON.stringify(draft.value) !== JSON.stringify(saved.value) ||
        options.additionalDirty?.() === true),
  );
  const owner = draftStore.claim();
  let active = true;
  let pendingLoad: Promise<void> | null = null;
  let releaseLoad: (() => void) | null = null;

  watch(
    [
      dirty,
      isSaving,
    ],
    ([changed, pending]) => draftStore.update(owner, changed, pending),
    {
      immediate: true,
      flush: "sync",
    },
  );
  watch(
    [
      draft,
      avatarFile,
      avatarAction,
    ],
    () => {
      errors.value = {};
      error.value = null;
    },
  );
  onScopeDispose(() => {
    active = false;
    releaseLoad?.();
    releaseLoad = null;
    avatarFile.value = null;
    draftStore.release(owner);
  });

  /**
   * Protect actual departures while allowing session-ending recovery.
   *
   * @description
   * Discard an accepted draft before navigation continues so redirects do not
   * prompt again for the same changes.
   *
   * @return Whether the navigation may proceed
   */
  async function mayLeave() {
    if (!loggedIn.value || sessionLifecycle.isEnding) {
      return true;
    }
    const accepted = await draftStore.confirmDiscard();
    if (accepted && active && loggedIn.value && !sessionLifecycle.isEnding) {
      await cancel();
    }
    return accepted;
  }
  onBeforeRouteLeave(mayLeave);
  onBeforeRouteUpdate(async (to, from) => {
    if (to.path === from.path) {
      return true;
    }
    return await mayLeave();
  });
  useEventListener("beforeunload", (event: BeforeUnloadEvent) => {
    if (
      loggedIn.value &&
      !sessionLifecycle.isEnding &&
      (dirty.value || isSaving.value)
    ) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  /**
   * Read authoritative data; an unavailable profile cannot be overwritten.
   *
   * @description
   * Deduplicate this editor's reads independently of other operations in the
   * shared layout container. Disposing the editor releases its loading outline
   * immediately, while the response guard ignores its unfinished request.
   *
   * @return Completion of the load
   */
  function load(): Promise<void> {
    if (!active) {
      return Promise.resolve();
    }
    if (pendingLoad) {
      return pendingLoad;
    }
    const release = loading.start();
    releaseLoad = release;
    pendingLoad = (async () => {
      try {
        const result = await request<Data>(options.endpoint, {
          ...(headers
            ? {
                headers,
              }
            : {}),
        });
        if (
          !(active && loggedIn.value && draftStore.isOwner(owner)) ||
          user.value?.id !== sessionUserId ||
          sessionLifecycle.isEnding
        ) {
          return;
        }
        if (result.ok) {
          avatarStore.accept(result.data.avatar);
          saved.value = result.data;
          draft.value = structuredClone(result.data);
          error.value = null;
        } else if (!result.error.cancelled && result.error.code !== 401) {
          error.value = t("profile.errors.load");
        }
      } finally {
        release();
        releaseLoad = null;
        pendingLoad = null;
      }
    })();
    return pendingLoad;
  }

  /**
   * Open a fresh draft of the saved profile.
   */
  function edit() {
    if (!saved.value || loading.isLoading.value) {
      return;
    }
    avatarFile.value = null;
    avatarAction.value = "keep";
    draft.value = structuredClone(saved.value);
    editing.value = true;
  }

  /**
   * Restore all saved profile values and return focus to the edit control.
   */
  async function cancel() {
    if (isSaving.value || !saved.value) {
      return;
    }
    avatarFile.value = null;
    avatarAction.value = "keep";
    draft.value = structuredClone(saved.value);
    editing.value = false;
    await nextTick();
    formRef.value
      ?.querySelector<HTMLButtonElement>('button[data-action-log$=".edit"]')
      ?.focus();
  }

  /**
   * Validate the complete profile, preserving its draft on every failure.
   *
   * @return Completion of a successful or failed save attempt
   */
  async function save() {
    if (!editing.value || isSaving.value || loading.isLoading.value) {
      return;
    }
    const validation = options.schema.safeParse(draft.value);
    const inputErrors = options.inputErrors?.() ?? {};
    if (!validation.success || Object.keys(inputErrors).length > 0) {
      const nextErrors: Record<string, string> = {
        ...inputErrors,
      };
      for (const issue of validation.success ? [] : validation.error.issues) {
        const path = issue.path.join(".");
        const field =
          issue.path.at(-1) === "label" ? "label" : String(issue.path[0]);
        nextErrors[path] = t(`profile.validation.${field}`);
      }
      errors.value = nextErrors;
      error.value = null;
      await nextTick();
      formRef.value
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
      return;
    }
    const { avatar: _avatar, ...fields } = validation.data;
    const profile = {
      ...fields,
      avatarAction: avatarAction.value,
    };
    let body: typeof profile | FormData = profile;
    if (avatarAction.value === "replace") {
      if (!avatarFile.value) {
        return;
      }
      const form = new FormData();
      form.set("profile", JSON.stringify(profile));
      form.set("avatar", avatarFile.value, "avatar.png");
      body = form;
    }
    isSaving.value = true;
    try {
      await loading.track(async () => {
        const result = await request<Data>(options.endpoint, {
          method: "PATCH",
          body,
        });
        if (
          !(active && loggedIn.value && draftStore.isOwner(owner)) ||
          user.value?.id !== sessionUserId ||
          sessionLifecycle.isEnding
        ) {
          return;
        }
        if (result.ok) {
          avatarStore.accept(result.data.avatar);
          saved.value = result.data;
          draft.value = structuredClone(result.data);
          avatarFile.value = null;
          avatarAction.value = "keep";
          editing.value = false;
          toast.show({
            type: "success",
            description: t("profile.saved"),
          });
        } else if (!result.error.cancelled && result.error.code !== 401) {
          error.value = t("profile.errors.save");
        }
      });
    } finally {
      isSaving.value = false;
    }
    if (!editing.value) {
      await nextTick();
      formRef.value
        ?.querySelector<HTMLButtonElement>('button[data-action-log$=".edit"]')
        ?.focus();
    }
  }

  return {
    avatarFile,
    avatarAction,
    cancel,
    draft,
    edit,
    editing,
    error,
    errors,
    isLoading: loading.isLoading,
    isSaving,
    load,
    save,
    saved,
  };
}
