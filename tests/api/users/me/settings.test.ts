/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { describe, expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(USERS_ENDPOINTS.ME.SETTINGS, () => {
  async function getSettings(Cookie?: string): Promise<Response> {
    return await ApiHelper.fetch(USERS_ENDPOINTS.ME.SETTINGS, {
      ...(Cookie
        ? {
            headers: {
              Cookie,
            },
          }
        : {}),
    });
  }

  async function updateSettings(
    body: unknown,
    Cookie?: string,
  ): Promise<Response> {
    return await ApiHelper.fetch(USERS_ENDPOINTS.ME.SETTINGS, {
      body: JSON.stringify(body),
      ...(Cookie
        ? {
            headers: {
              Cookie,
            },
          }
        : {}),
      method: "PATCH",
    });
  }

  describe("animationsDisabled", () => {
    it("creates and returns disabled animations by default", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await getSettings(registered.Cookie);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        acknowledgedSpaceTutorials: [],
        animationsDisabled: false,
        infoToastsEnabled: true,
        successToastsEnabled: true,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toEqual({
        acknowledgedSpaceTutorials: [],
        animationsDisabled: false,
        infoToastsEnabled: true,
        successToastsEnabled: true,
        userId: registered.user.id,
      });
    });

    it("updates and persists the animation preference", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await updateSettings(
        {
          animationsDisabled: true,
        },
        registered.Cookie,
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        infoToastsEnabled: true,
        successToastsEnabled: true,
      });
      const persistedResponse = await getSettings(registered.Cookie);
      expect(persistedResponse.status).toBe(200);
      await expect(persistedResponse.json()).resolves.toEqual({
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        infoToastsEnabled: true,
        successToastsEnabled: true,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toEqual({
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        infoToastsEnabled: true,
        successToastsEnabled: true,
        userId: registered.user.id,
      });
    });

    it("rejects a non-boolean value", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await updateSettings(
        {
          animationsDisabled: "true",
        },
        registered.Cookie,
      );

      expect(response.status).toBe(422);
    });
  });

  describe("acknowledgedSpaceTutorials", {
    tags: [
      "spaces",
    ],
  }, () => {
    it("updates and persists acknowledged space tutorial types", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await updateSettings(
        {
          acknowledgedSpaceTutorials: [
            "notes",
          ],
        },
        registered.Cookie,
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        acknowledgedSpaceTutorials: [
          "notes",
        ],
      });
      const persistedResponse = await getSettings(registered.Cookie);
      expect(persistedResponse.status).toBe(200);
      await expect(persistedResponse.json()).resolves.toMatchObject({
        acknowledgedSpaceTutorials: [
          "notes",
        ],
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        acknowledgedSpaceTutorials: [
          "notes",
        ],
      });
    });

    it.each([
      [
        "an unknown type",
        [
          "unknown",
        ],
      ],
      [
        "duplicate types",
        [
          "notes",
          "notes",
        ],
      ],
      [
        "a non-array value",
        "notes",
      ],
    ])("rejects %s", async (_name, acknowledgedSpaceTutorials) => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      expect(
        (
          await updateSettings(
            {
              acknowledgedSpaceTutorials,
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
    });
  });

  describe("infoToastsEnabled", () => {
    it("updates and persists the informational toast preference", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await updateSettings(
        {
          infoToastsEnabled: false,
        },
        registered.Cookie,
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        infoToastsEnabled: false,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        infoToastsEnabled: false,
      });
    });

    it("rejects a non-boolean value", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      expect(
        (
          await updateSettings(
            {
              infoToastsEnabled: "false",
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
    });
  });

  describe("successToastsEnabled", () => {
    it("updates and persists the successful-operation toast preference", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await updateSettings(
        {
          successToastsEnabled: false,
        },
        registered.Cookie,
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        successToastsEnabled: false,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        successToastsEnabled: false,
      });
    });

    it("rejects a non-boolean value", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      expect(
        (
          await updateSettings(
            {
              successToastsEnabled: "false",
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
    });
  });

  describe("auth", () => {
    it("requires authorization to get settings", async () => {
      expect((await getSettings()).status).toBe(401);
    });

    it("requires authorization to update settings", async () => {
      expect(
        (
          await updateSettings({
            animationsDisabled: true,
          })
        ).status,
      ).toBe(401);
    });
  });

  describe("other", () => {
    it("rejects an empty update", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      expect((await updateSettings({}, registered.Cookie)).status).toBe(422);
    });

    it("rejects unexpected properties", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      expect(
        (
          await updateSettings(
            {
              animationsDisabled: true,
              unexpected: true,
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
    });
  });
});
