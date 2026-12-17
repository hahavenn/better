/**
 * Complete private profile interactions.
 *
 * @module-tag profile
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createBaseData from "~~/tests/helpers/userProfiles/__createBaseData.js";

import useAvatarStore from "~/stores/profile/avatar.js";
import useProfileDraftStore from "~/stores/profile/draft.js";

import AvatarEditor from "~/components/profile/ProfileAvatarEditor.vue";
import ProfileDetails from "~/components/profile/ProfileDetails.vue";
import ProfileEntryList from "~/components/profile/ProfileEntryList.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";

const { request, show } = vi.hoisted(() => ({
  request: vi.fn(),
  show: vi.fn(),
}));
mockNuxtImport("useUserSession", () => () => ({
  loggedIn: {
    __v_isRef: true,
    value: true,
  },
  user: {
    __v_isRef: true,
    value: {
      id: "owner",
      username: "current_user",
    },
  },
}));
vi.mock("~/composables/useSafeFetch.js", () => ({
  default: () => request,
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show,
  }),
}));
enableAutoUnmount(afterEach);

describe("ProfileDetails", () => {
  beforeEach(() => {
    request.mockReset().mockResolvedValue({
      ok: true,
      data: createBaseData(),
    });
    show.mockReset();
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:profile-draft");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("shows localized personal text and actionable contact values without view-mode controls", async () => {
    const wrapper = await mountSuspended(ProfileDetails);
    expect(wrapper.getComponent(UiSubsections).findAll("h3")).toHaveLength(4);
    expect(wrapper.get("h2").text()).toBe("Profile current_user");
    expect(wrapper.findAll("input, select, textarea")).toHaveLength(0);
    expect(wrapper.findAll("dt").map((x) => x.text())).toEqual([
      "Full name:",
      "Date of birth:",
      "Sex:",
    ]);
    expect(wrapper.findAll("dd").map((x) => x.text())).toEqual([
      "Alex Example",
      "02/29/2000",
      "Female",
    ]);
    expect(wrapper.findAll("h3").map((x) => x.text())).toEqual([
      "About me",
      "Email addresses",
      "Phone numbers",
      "Links",
    ]);
    expect(wrapper.get('a[href="mailto:person@example.test"]').text()).toBe(
      "person@example.test",
    );
    expect(wrapper.get('a[href="tel:+1 555 0100"]').text()).toBe("+1 555 0100");
    expect(
      wrapper.get('a[href="https://example.test/profile"]').attributes(),
    ).toMatchObject({
      target: "_blank",
      rel: "noopener noreferrer",
    });
    expect(
      wrapper.find('[data-action-log="profile.about.edit"]').exists(),
    ).toBe(false);
  });

  it("opens every editor through Edit and keeps About open on blur, Enter and Escape", async () => {
    const wrapper = await mountSuspended(ProfileDetails, {
      attachTo: document.body,
    });
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    expect(
      wrapper.get<HTMLInputElement>('input[autocomplete="bday"]').element.value,
    ).toBe("02/29/2000");
    expect(document.activeElement).not.toBe(
      wrapper.get('input[autocomplete="name"]').element,
    );
    const textarea = wrapper.get("textarea");
    await textarea.setValue("Unsaved\nBiography");
    await textarea.trigger("keydown", {
      key: "Enter",
    });
    await textarea.trigger("keydown", {
      key: "Escape",
    });
    await textarea.trigger("blur");
    expect(wrapper.getComponent(UiTextArea).props("modelValue")).toBe(
      "Unsaved\nBiography",
    );
    expect(request).toHaveBeenCalledOnce();
    await wrapper.get('[data-action-log="profile.cancel"]').trigger("click");
    expect(wrapper.findAll("input, textarea, select")).toHaveLength(0);
    expect(wrapper.text()).toContain("First line\nSecond line");
    expect(document.activeElement).toBe(
      wrapper.get('[data-action-log="profile.edit"]').element,
    );
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    expect(
      wrapper.get<HTMLInputElement>('input[autocomplete="bday"]').element.value,
    ).toBe("02/29/2000");
  });

  it("saves the complete form with empty contact rows removed and returns to text", async () => {
    const wrapper = await mountSuspended(ProfileDetails);
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    await wrapper.get('input[autocomplete="name"]').setValue("New name");
    const emails = wrapper
      .findAllComponents(ProfileEntryList)
      .find((x) => x.props("kind") === "emails");
    if (!emails) {
      throw new Error("Email editor missing");
    }
    await emails.get('[data-action-log="profile.emails.add"]').trigger("click");
    const canonical = createBaseData({
      fullname: "New name",
    });
    request.mockResolvedValue({
      ok: true,
      data: canonical,
    });
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    const { avatar: _avatar, ...fields } = canonical;
    expect(request).toHaveBeenLastCalledWith(expect.any(String), {
      method: "PATCH",
      body: {
        ...fields,
        avatarAction: "keep",
      },
    });
    expect(wrapper.find("input").exists()).toBe(false);
    expect(wrapper.text()).toContain("New name");
    expect(show).toHaveBeenCalledOnce();
  });

  it("blocks saving the previous birthday while text is unfinished, clears stale errors and cancels the draft", async () => {
    const wrapper = await mountSuspended(ProfileDetails, {
      attachTo: document.body,
    });
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    const input = wrapper.get<HTMLInputElement>('input[autocomplete="bday"]');
    await input.setValue("02/2");
    expect(useProfileDraftStore().isDirty).toBe(true);
    expect(input.attributes("aria-invalid")).toBe("false");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(request).toHaveBeenCalledOnce();
    expect(input.element.value).toBe("02/2");
    await input.setValue("02/29/2000");
    expect(input.attributes("aria-invalid")).toBe("false");
    expect(useProfileDraftStore().isDirty).toBe(false);
    await input.setValue("02/30/2000");
    expect(input.attributes("aria-invalid")).toBe("true");
    await wrapper.get('[data-action-log="profile.cancel"]').trigger("click");
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    expect(
      wrapper.get<HTMLInputElement>('input[autocomplete="bday"]').element.value,
    ).toBe("02/29/2000");
  });

  it("retains the full draft after a failed save and allows retry", async () => {
    const wrapper = await mountSuspended(ProfileDetails);
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    await wrapper.get("textarea").setValue("Still here");
    request.mockResolvedValue({
      ok: false,
      error: {
        code: 500,
      },
    });
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(wrapper.get("textarea").element.value).toBe("Still here");
    expect(wrapper.get('[role="alert"]').text()).toContain(
      "Could not save changes",
    );
    expect(useProfileDraftStore().isDirty).toBe(true);
  });

  it("reports invalid fullname inline with first-field focus and no summary warning", async () => {
    const wrapper = await mountSuspended(ProfileDetails, {
      attachTo: document.body,
    });
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    const fullname = wrapper.get('input[autocomplete="name"]');
    await fullname.setValue("x".repeat(201));
    await wrapper.get("form").trigger("submit");
    expect(request).toHaveBeenCalledOnce();
    expect(fullname.attributes("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(fullname.element);
    expect(wrapper.text()).not.toContain("Check the highlighted fields");
  });

  it("shows retry after an unavailable initial profile without exposing editors", async () => {
    request.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
      },
    });
    const wrapper = await mountSuspended(ProfileDetails);
    expect(wrapper.find('[data-action-log="profile.edit"]').exists()).toBe(
      false,
    );
    await wrapper.get('[data-action-log="profile.retry"]').trigger("click");
    await flushPromises();
    expect(wrapper.get("h2").text()).toBe("Profile current_user");
  });
  it("keeps a prepared photo after save failure, publishes it through multipart and cancels a deletion draft", async () => {
    const wrapper = await mountSuspended(ProfileDetails);
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    const file = new File(
      [
        "png",
      ],
      "avatar.png",
      {
        type: "image/png",
      },
    );
    const avatarEditor = wrapper.getComponent(AvatarEditor);
    avatarEditor.vm.$emit("update:file", file);
    avatarEditor.vm.$emit("update:action", "replace");
    request.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
      },
    });
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(avatarEditor.props("file")).toBe(file);
    expect(useAvatarStore().avatar).toBeNull();
    const avatar = {
      id: "11111111-1111-4111-8111-111111111111",
      width: 8,
      height: 8,
      size: 3,
    };
    request.mockResolvedValueOnce({
      ok: true,
      data: createBaseData({
        avatar,
      }),
    });
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    const body = request.mock.calls.at(-1)?.[1].body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("avatar")).toBeInstanceOf(File);
    expect(JSON.parse(String(body.get("profile")))).toMatchObject({
      avatarAction: "replace",
    });
    expect(useAvatarStore().avatar).toEqual(avatar);
    await wrapper.get('[data-action-log="profile.edit"]').trigger("click");
    wrapper.getComponent(AvatarEditor).vm.$emit("update:action", "remove");
    await flushPromises();
    expect(useProfileDraftStore().isDirty).toBe(true);
    await wrapper.get('[data-action-log="profile.cancel"]').trigger("click");
    expect(wrapper.getComponent(AvatarEditor).props("action")).toBe("keep");
    expect(useAvatarStore().avatar).toEqual(avatar);
  });
});
