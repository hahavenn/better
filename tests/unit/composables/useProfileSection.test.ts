/**
 * Private profile editor lifecycle.
 *
 * @module-tag profile
 */
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type EffectScope, effectScope, nextTick, shallowRef } from "vue";

import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import UserProfileSchema from "~~/shared/schemas/users/profile/profile.js";

import useProfileDraftStore from "~/stores/profile/draft.js";

import useProfileSection from "~/composables/useProfileSection.js";

const { request, show, start, release, leave, update, events } = vi.hoisted(
  () => ({
    request: vi.fn(),
    show: vi.fn(),
    start: vi.fn(),
    release: vi.fn(),
    leave: vi.fn(),
    update: vi.fn(),
    events: new Map<string, (event: unknown) => void>(),
  }),
);
const loggedIn = shallowRef(true);
const user = shallowRef({
  id: "owner",
});
const loading = shallowRef(false);
let ending = false;
const scopes: EffectScope[] = [];

vi.mock("vue", async (original) => {
  const vue = await original<typeof import("vue")>();
  return {
    ...vue,
    useTemplateRef: () => vue.shallowRef(null),
  };
});
vi.mock("#imports", () => ({
  onBeforeRouteLeave: leave,
  onBeforeRouteUpdate: update,
  useEventListener: (name: string, handler: (event: unknown) => void) =>
    events.set(name, handler),
  useI18n: () => ({
    t: (key: string) => key,
  }),
  useRequestHeaders: () => ({
    cookie: "session",
  }),
  useUserSession: () => ({
    loggedIn,
    user,
  }),
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => request,
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show,
  }),
}));
vi.mock("~/composables/useContainerLoading.js", () => ({
  default: () => ({
    isLoading: loading,
    start,
    track: (operation: () => Promise<unknown>) => operation(),
  }),
}));
vi.mock("~/stores/sessionLifecycle.js", () => ({
  default: () => ({
    get isEnding() {
      return ending;
    },
  }),
}));

function controller(
  options: {
    additionalDirty?: () => boolean;
    inputErrors?: () => Record<string, string>;
  } = {},
) {
  const scope = effectScope();
  scopes.push(scope);
  const editor = scope.run(() =>
    useProfileSection({
      endpoint: "/profile",
      schema: UserProfileSchema,
      ...options,
    }),
  );
  if (!editor) {
    throw new Error("Editor scope did not initialize");
  }
  return {
    editor,
    scope,
  };
}

describe("useProfileSection", () => {
  it("does not ask twice when an accepted departure redirects", async () => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    editor.draft.value = createBaseData({
      fullname: "Changed",
    });
    await nextTick();
    const guard = leave.mock.calls[0]?.[0] as () => Promise<boolean>;
    const pending = guard();
    useProfileDraftStore().resolveDiscard(true);
    await expect(pending).resolves.toBe(true);
    expect(useProfileDraftStore().isDirty).toBe(false);
    await expect(guard()).resolves.toBe(true);
  });
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    events.clear();
    ending = false;
    user.value = {
      id: "owner",
    };
    loggedIn.value = true;
    loading.value = false;
    request.mockResolvedValue({
      ok: true,
      data: createBaseData(),
    });
    start.mockReturnValue(release);
  });
  afterEach(() => {
    for (const scope of scopes.splice(0)) {
      scope.stop();
    }
  });

  it("deduplicates pending reads and releases loading on disposal", async () => {
    let finish: ((value: unknown) => void) | undefined;
    request.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { editor, scope } = controller();
    const first = editor.load();
    const second = editor.load();
    expect(request).toHaveBeenCalledOnce();
    scope.stop();
    expect(release).toHaveBeenCalledOnce();
    finish?.({
      ok: true,
      data: createBaseData(),
    });
    await Promise.all([
      first,
      second,
    ]);
    expect(editor.saved.value).toBeNull();
  });

  it("retries a failed read without exposing an editable empty profile", async () => {
    request.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
      },
    });
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    expect(editor.editing.value).toBe(false);
    expect(editor.error.value).toBe("profile.errors.load");
    await editor.load();
    expect(editor.saved.value).toEqual(createBaseData());
    expect(editor.error.value).toBeNull();
  });

  it("restores every field on cancel and clears dirty flags", async () => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    editor.draft.value = createBaseData({
      fullname: "Changed",
      emails: [],
    });
    await nextTick();
    expect(useProfileDraftStore().isDirty).toBe(true);
    await editor.cancel();
    expect(editor.draft.value).toEqual(createBaseData());
    expect(editor.editing.value).toBe(false);
    expect(useProfileDraftStore().isDirty).toBe(false);
  });

  it("does not send invalid data and reports inline errors without a summary", async () => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    request.mockClear();
    editor.draft.value = createBaseData({
      fullname: "x".repeat(201),
    });
    await nextTick();
    await editor.save();
    expect(request).not.toHaveBeenCalled();
    expect(editor.errors.value["fullname"]).toBe("profile.validation.fullname");
    expect(editor.error.value).toBeNull();
    expect(editor.editing.value).toBe(true);
  });

  it("tracks a separate invalid input draft and blocks saving a previously accepted DTO", async () => {
    const dirty = shallowRef(false);
    const { editor } = controller({
      additionalDirty: () => dirty.value,
      inputErrors: () =>
        dirty.value
          ? {
              birthDate: "Incomplete date",
            }
          : {},
    });
    await editor.load();
    await editor.edit();
    dirty.value = true;
    await nextTick();
    expect(useProfileDraftStore().isDirty).toBe(true);
    request.mockClear();
    await editor.save();
    expect(request).not.toHaveBeenCalled();
    expect(editor.errors.value).toMatchObject({
      birthDate: "Incomplete date",
    });
    dirty.value = false;
    await nextTick();
    expect(useProfileDraftStore().isDirty).toBe(false);
  });

  it("normalizes the complete save payload, blocks repeats and keeps a failed draft", async () => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    editor.draft.value = createBaseData({
      emails: [
        {
          label: "Blank",
          value: " ",
        },
        {
          label: null,
          value: " arbitrary ",
        },
      ],
    });
    let finish: ((value: unknown) => void) | undefined;
    request.mockClear().mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const pending = editor.save();
    await editor.save();
    await editor.cancel();
    const { avatar: _avatar, ...fields } = createBaseData({
      emails: [
        {
          label: null,
          value: "arbitrary",
        },
      ],
    });
    expect(request).toHaveBeenCalledExactlyOnceWith("/profile", {
      method: "PATCH",
      body: {
        ...fields,
        avatarAction: "keep",
      },
    });
    expect(editor.isSaving.value).toBe(true);
    finish?.({
      ok: false,
      error: {
        code: 503,
      },
    });
    await pending;
    expect(editor.editing.value).toBe(true);
    expect(editor.draft.value?.emails).toHaveLength(2);
    expect(editor.error.value).toBe("profile.errors.save");
    expect(show).not.toHaveBeenCalled();
  });

  it("returns to canonical view after a successful save", async () => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    const canonical = createBaseData({
      fullname: "New name",
    });
    editor.draft.value = canonical;
    request.mockResolvedValue({
      ok: true,
      data: canonical,
    });
    await editor.save();
    expect(editor.saved.value).toEqual(canonical);
    expect(editor.editing.value).toBe(false);
    expect(show).toHaveBeenCalledWith({
      type: "success",
      description: "profile.saved",
    });
  });

  it.each([
    "owner",
    "session",
    "ending",
  ])("rejects a late save after %s changes", async (change) => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    let finish: ((value: unknown) => void) | undefined;
    request.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const pending = editor.save();
    if (change === "owner") {
      user.value = {
        id: "other",
      };
    } else if (change === "session") {
      useProfileDraftStore().reset();
    } else {
      ending = true;
    }
    finish?.({
      ok: true,
      data: createBaseData({
        fullname: "Stale",
      }),
    });
    await pending;
    expect(editor.saved.value?.fullname).toBe("Alex Example");
    expect(show).not.toHaveBeenCalled();
  });

  it("protects dirty departures and bypasses them only for session termination", async () => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    editor.draft.value = createBaseData({
      fullname: "Changed",
    });
    await nextTick();
    const guard = leave.mock.calls[0]?.[0] as () => Promise<boolean>;
    const pending = guard();
    expect(useProfileDraftStore().isConfirmationOpen).toBe(true);
    useProfileDraftStore().resolveDiscard(false);
    await expect(pending).resolves.toBe(false);
    ending = true;
    await expect(guard()).resolves.toBe(true);
  });

  it("warns on unload for dirty data and ignores hash-only route updates", async () => {
    const { editor } = controller();
    await editor.load();
    await editor.edit();
    editor.draft.value = createBaseData({
      fullname: "Changed",
    });
    await nextTick();
    const event = {
      preventDefault: vi.fn(),
      returnValue: undefined,
    };
    events.get("beforeunload")?.(event);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    const guard = update.mock.calls[0]?.[0] as (
      to: {
        path: string;
      },
      from: {
        path: string;
      },
    ) => Promise<boolean>;
    await expect(
      guard(
        {
          path: "/profile",
        },
        {
          path: "/profile",
        },
      ),
    ).resolves.toBe(true);
    expect(editor.editing.value).toBe(true);
  });
  it("silences cancelled reads and saves while retaining the draft", {
    tags: [
      "auth",
    ],
  }, async () => {
    const { editor } = controller();
    const cancelled = {
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    };
    request.mockResolvedValueOnce(cancelled);
    await editor.load();
    expect(editor.error.value).toBeNull();
    await editor.load();
    await editor.edit();
    request.mockResolvedValueOnce(cancelled);
    await editor.save();
    expect(editor.error.value).toBeNull();
    expect(editor.editing.value).toBe(true);
    expect(show).not.toHaveBeenCalled();
  });
});
