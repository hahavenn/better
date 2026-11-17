import { defineStore } from "pinia";
import { shallowRef } from "vue";

/**
 * Coordinate the active editor's navigation and explicit sign-out warning.
 *
 * @description
 * Only flags are shared. Draft values remain inside the editor. The ownership
 * token prevents an outgoing editor or session from clearing a newer editor.
 */
const useProfileDraftStore = defineStore("profileDraft", () => {
  const isDirty = shallowRef(false);
  const isSaving = shallowRef(false);
  const isConfirmationOpen = shallowRef(false);
  let owner = 0;
  let confirmation: Promise<boolean> | null = null;
  let resolveConfirmation: ((accepted: boolean) => void) | null = null;

  /**
   * Complete the current discard question, including Escape and session reset.
   *
   * @param accepted - Whether the requested departure may continue
   */
  function resolveDiscard(accepted: boolean) {
    isConfirmationOpen.value = false;
    const resolve = resolveConfirmation;
    resolveConfirmation = null;
    confirmation = null;
    resolve?.(accepted);
  }

  /**
   * Ask once before leaving changed data; never interrupt an active write.
   *
   * @return Whether navigation or explicit sign-out may proceed
   */
  function confirmDiscard(): Promise<boolean> {
    if (isSaving.value) {
      return Promise.resolve(false);
    }
    if (!isDirty.value) {
      return Promise.resolve(true);
    }
    if (confirmation) {
      return confirmation;
    }
    isConfirmationOpen.value = true;
    confirmation = new Promise<boolean>((resolve) => {
      resolveConfirmation = resolve;
    });
    return confirmation;
  }

  /**
   * Clear flags and pending questions after session termination.
   */
  function reset() {
    owner += 1;
    isDirty.value = false;
    isSaving.value = false;
    resolveDiscard(false);
  }

  /**
   * Register a newly mounted editor.
   *
   * @return Token for this editor's lifetime
   */
  function claim() {
    reset();
    return owner;
  }

  /**
   * Reject results belonging to a disposed editor or an ended session.
   *
   * @param token - Editor ownership token
   * @return Whether this editor still owns the current session's draft
   */
  function isOwner(token: number) {
    return token === owner;
  }

  /**
   * Publish flags without storing any user-entered content.
   *
   * @param token - Editor ownership token
   * @param dirty - Whether the draft differs from saved data
   * @param saving - Whether a write is running
   */
  function update(token: number, dirty: boolean, saving: boolean) {
    if (token === owner) {
      isDirty.value = dirty;
      isSaving.value = saving;
    }
  }

  /**
   * Release only the outgoing editor's own flags.
   *
   * @param token - Editor ownership token
   */
  function release(token: number) {
    if (token === owner) {
      reset();
    }
  }

  return {
    claim,
    confirmDiscard,
    isConfirmationOpen,
    isDirty,
    isSaving,
    isOwner,
    release,
    reset,
    resolveDiscard,
    update,
  };
});
export default useProfileDraftStore;
