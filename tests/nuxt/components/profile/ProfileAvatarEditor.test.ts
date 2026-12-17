/**
 * Profile avatar entry menu and reversible photo drafts.
 *
 * @module-tag profile
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import useRequestsStore from "~/stores/requests.js";

import Camera from "~/components/profile/ProfileAvatarCamera.vue";
import ProfileAvatarEditor from "~/components/profile/ProfileAvatarEditor.vue";
import Editor from "~/components/ui/ImageEditor/UiImageEditor.vue";

const mocks = vi.hoisted(() => ({
  supported: vi.fn(),
}));
vi.mock("~/utils/media/isCaptureSupported.js", () => ({
  default: mocks.supported,
}));
enableAutoUnmount(afterEach);
beforeEach(() => {
  mocks.supported.mockReturnValue(true);
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:avatar-draft");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  useRequestsStore().resume();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});
const saved = {
  id: "11111111-1111-4111-8111-111111111111",
  width: 8,
  height: 8,
  size: 100,
};
function mount(photo: typeof saved | null = saved) {
  return mountSuspended(ProfileAvatarEditor, {
    attachTo: document.body,
    props: {
      saved: photo,
      editing: true,
      disabled: false,
      file: null,
      action: "keep",
    },
    global: {
      stubs: {
        UiImageEditor: true,
        ProfileAvatarCamera: true,
      },
    },
  });
}
describe("profile avatar editor", () => {
  it("hides unavailable camera actions and exposes upload plus deletion only for an existing photo", async () => {
    mocks.supported.mockReturnValue(false);
    const wrapper = await mount(null);
    await wrapper
      .get('[data-action-log="profile.avatar.menu.open"]')
      .trigger("click");
    expect(
      wrapper.find('[data-action-log="profile.avatar.camera.open"]').exists(),
    ).toBe(false);
    expect(
      wrapper.find('[data-action-log="profile.avatar.choose"]').exists(),
    ).toBe(true);
    expect(
      wrapper.find('[data-action-log="profile.avatar.remove"]').exists(),
    ).toBe(false);
    await wrapper.setProps({
      saved,
    });
    expect(
      wrapper.find('[data-action-log="profile.avatar.remove"]').exists(),
    ).toBe(true);
  });
  it("opens the native upload from its menu action and routes the selected file into bounded square editing", async () => {
    const wrapper = await mount();
    const click = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => undefined);
    await wrapper
      .get('[data-action-log="profile.avatar.menu.open"]')
      .trigger("click");
    await wrapper
      .get('[data-action-log="profile.avatar.choose"]')
      .trigger("click");
    expect(click).toHaveBeenCalledOnce();
    const original = new File(
      [
        "source",
      ],
      "photo.jpg",
      {
        type: "image/jpeg",
      },
    );
    const input = wrapper.get("input[type=file]");
    Object.defineProperty(input.element, "files", {
      value: [
        original,
      ],
      configurable: true,
    });
    await input.trigger("change");
    expect(wrapper.getComponent(Editor).props()).toMatchObject({
      source: original,
      initialTool: "crop",
      requiredAspectRatio: 1,
      previewRadius: 0.2,
      maxOutputSide: 1024,
    });
    const file = new File(
      [
        "png",
      ],
      "avatar.png",
      {
        type: "image/png",
      },
    );
    wrapper.getComponent(Editor).vm.$emit("apply", {
      file,
      history: {
        operations: [],
        cursor: 0,
      },
    });
    await flushPromises();
    expect(wrapper.emitted("update:file")?.at(-1)).toEqual([
      file,
    ]);
    expect(wrapper.emitted("update:action")?.at(-1)).toEqual([
      "replace",
    ]);
    expect(wrapper.findComponent(Editor).exists()).toBe(false);
  });
  it.each([
    true,
    false,
  ])(
    "removes a local draft and releases its URL with saved=%s",
    async (hasSaved) => {
      const wrapper = await mount(hasSaved ? saved : null);
      const file = new File(
        [
          "png",
        ],
        "avatar.png",
      );
      await wrapper.setProps({
        file,
        action: "replace",
      });
      await wrapper
        .get('[data-action-log="profile.avatar.menu.open"]')
        .trigger("click");
      await wrapper
        .get('[data-action-log="profile.avatar.remove"]')
        .trigger("click");
      expect(wrapper.emitted("update:action")?.at(-1)).toEqual([
        hasSaved ? "remove" : "keep",
      ]);
      expect(wrapper.emitted("update:file")?.at(-1)).toEqual([
        null,
      ]);
      await wrapper.setProps({
        file: null,
        action: hasSaved ? "remove" : "keep",
      });
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:avatar-draft");
    },
  );
  it("passes captured photos to the editor and closes camera/editor on session blocking", async () => {
    const wrapper = await mount();
    await wrapper
      .get('[data-action-log="profile.avatar.menu.open"]')
      .trigger("click");
    await wrapper
      .get('[data-action-log="profile.avatar.camera.open"]')
      .trigger("click");
    const photo = new Blob(
      [
        "frame",
      ],
      {
        type: "image/png",
      },
    );
    wrapper.getComponent(Camera).vm.$emit("photo", photo);
    await flushPromises();
    expect(wrapper.getComponent(Editor).props("source")).toBe(photo);
    useRequestsStore().stop();
    await flushPromises();
    expect(wrapper.findComponent(Editor).exists()).toBe(false);
    expect(wrapper.findComponent(Camera).exists()).toBe(false);
    expect(
      wrapper.get('[data-action-log="profile.avatar.menu.open"]').attributes(),
    ).toHaveProperty("disabled");
  });
});
