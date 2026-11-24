import {
  defineNuxtPlugin,
  onScopeDispose,
  shallowRef,
  useBroadcastChannel,
  useUserSession,
  watch,
} from "#imports";

import useUserSettingsStore from "~/stores/userSettings/index.js";

/**
 * Refresh saved thematic preferences in other tabs of the same account.
 *
 * @description
 * Broadcasts only completed palette saves and reloads authoritative settings
 * after incoming invalidations. Local requests finish before a queued refresh
 * starts, preserving optimistic edits. Random candidates remain document-owned.
 * The client plugin scope disposes watchers, its action subscription and the
 * VueUse channel when the application is disposed.
 */
export default defineNuxtPlugin(() => {
  const { loggedIn, user } = useUserSession();
  const store = useUserSettingsStore();
  const pending = shallowRef(false);
  const { data, post } = useBroadcastChannel<
    unknown,
    {
      type: "themePalette.updated";
      userId: string;
    }
  >({
    name: "better:themePalette",
  });

  const unsubscribe = store.$onAction(({ name, args, after: onSuccess }) => {
    if (name !== "update" || args[0] !== "themePalette") {
      return;
    }
    const userId = loggedIn.value ? user.value?.id : undefined;
    onSuccess((saved) => {
      if (saved && userId && loggedIn.value && user.value?.id === userId) {
        post({
          type: "themePalette.updated",
          userId,
        });
      }
    });
  });
  onScopeDispose(unsubscribe);

  watch(data, (message) => {
    if (
      !(loggedIn.value && user.value) ||
      typeof message !== "object" ||
      message === null ||
      !("type" in message) ||
      message.type !== "themePalette.updated" ||
      !("userId" in message) ||
      message.userId !== user.value.id
    ) {
      return;
    }
    pending.value = true;
  });

  watch(
    [
      pending,
      () => store.isLoading,
      () => store.isSaving,
    ],
    async ([needsRefresh, loading, saving]) => {
      if (
        !needsRefresh ||
        loading ||
        saving ||
        !loggedIn.value ||
        !user.value
      ) {
        return;
      }
      pending.value = false;
      await store.fetchSettings({
        force: true,
      });
    },
  );

  watch(
    () => (loggedIn.value ? user.value?.id : undefined),
    () => {
      pending.value = false;
    },
    {
      flush: "sync",
    },
  );
});
