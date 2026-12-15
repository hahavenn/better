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

  describe("acknowledgedSpaceCreationTutorial", {
    tags: [
      "spaces",
    ],
  }, () => {
    it("defaults to false, persists across sessions and stays isolated per account", async () => {
      const password = ApiHelper.generate();
      const username = ApiHelper.generate();
      const first = await UsersHelper.register({
        password,
        username,
      });
      const second = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject({
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
      });
      const response = await updateSettings(
        {
          acknowledgedSpaceCreationTutorial: true,
        },
        first.Cookie,
      );
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        acknowledgedSpaceCreationTutorial: true,
        acknowledgedSpaceTutorials: [],
      });
      const signedIn = await UsersHelper.logIn({
        password,
        username,
      });
      await expect(
        (await getSettings(signedIn.Cookie)).json(),
      ).resolves.toMatchObject({
        acknowledgedSpaceCreationTutorial: true,
      });
      expect(
        await UserSettingsHelper.getByUserIdFromDb(first.user.id),
      ).toMatchObject({
        acknowledgedSpaceCreationTutorial: true,
      });
      await expect(
        (await getSettings(second.Cookie)).json(),
      ).resolves.toMatchObject({
        acknowledgedSpaceCreationTutorial: false,
      });
      expect(
        (
          await updateSettings(
            {
              acknowledgedSpaceCreationTutorial: false,
            },
            first.Cookie,
          )
        ).status,
      ).toBe(200);
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject({
        acknowledgedSpaceCreationTutorial: false,
      });
    });
    it.each([
      null,
      "true",
      1,
      [],
      {},
    ])("rejects non-boolean %j", async (acknowledgedSpaceCreationTutorial) => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      expect(
        (
          await updateSettings(
            {
              acknowledgedSpaceCreationTutorial,
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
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

  describe("animationsDisabled", () => {
    it("creates and returns the complete default preferences", async () => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await getSettings(registered.Cookie);

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: false,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toEqual({
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: false,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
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
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
      });
      const persistedResponse = await getSettings(registered.Cookie);
      expect(persistedResponse.status).toBe(200);
      await expect(persistedResponse.json()).resolves.toEqual({
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toEqual({
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: true,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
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

  describe("dateFormat", () => {
    it.each([
      "locale",
      "dd.MM.yyyy",
      "dd/MM/yyyy",
      "MM/dd/yyyy",
      "yyyy-MM-dd",
      "long",
    ])("persists %s", async (dateFormat) => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const response = await updateSettings(
        {
          dateFormat,
        },
        registered.Cookie,
      );
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        dateFormat,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        dateFormat,
      });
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
        themePalette: "neutral",
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        successToastsEnabled: false,
        themePalette: "neutral",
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

  describe("themePalette", () => {
    it.each([
      "forest",
      "red",
      "neutral",
      "random",
    ] as const)(
      "persists %s without resolving the stored preference",
      async (themePalette) => {
        const registered = await UsersHelper.register({
          password: ApiHelper.generate(),
          username: ApiHelper.generate(),
        });
        const response = await updateSettings(
          {
            themePalette,
          },
          registered.Cookie,
        );
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({
          acknowledgedSpaceCreationTutorial: false,
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          dateFormat: "locale",
          relativeDatesEnabled: true,
          timeFormat: "locale",
          timeSecondsEnabled: false,
          timeZone: null,
          weekStartsOn: "locale",
          infoToastsEnabled: true,
          successToastsEnabled: true,
          themePalette,
          uploadsAutoExpandEnabled: true,
        });
        await expect(
          (await getSettings(registered.Cookie)).json(),
        ).resolves.toMatchObject({
          themePalette,
        });
        await expect(
          UserSettingsHelper.getByUserIdFromDb(registered.user.id),
        ).resolves.toMatchObject({
          themePalette,
        });
      },
    );

    it.each([
      "unknown",
      "Green",
      "",
      null,
      42,
      true,
      [],
      {},
    ])("rejects %j without changing the preference", async (themePalette) => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      expect(
        (
          await updateSettings(
            {
              themePalette,
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        themePalette: "neutral",
      });
    });
  });

  describe("timeZone", () => {
    it.each([
      null,
      "UTC",
      "America/New_York",
      "Europe/Moscow",
    ])("persists zone %s", async (timeZone) => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const response = await updateSettings(
        {
          timeZone,
        },
        registered.Cookie,
      );
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        timeZone,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        timeZone,
      });
    });
  });

  describe("uploadsAutoExpandEnabled", {
    tags: [
      "files",
    ],
  }, () => {
    it("defaults to true and preserves each saved value across unrelated updates and accounts", async () => {
      const first = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const second = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject({
        uploadsAutoExpandEnabled: true,
      });
      expect(
        (
          await updateSettings(
            {
              uploadsAutoExpandEnabled: false,
            },
            first.Cookie,
          )
        ).status,
      ).toBe(200);
      expect(
        (
          await updateSettings(
            {
              animationsDisabled: true,
            },
            first.Cookie,
          )
        ).status,
      ).toBe(200);
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject({
        uploadsAutoExpandEnabled: false,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(first.user.id),
      ).resolves.toMatchObject({
        uploadsAutoExpandEnabled: false,
      });
      await expect(
        (await getSettings(second.Cookie)).json(),
      ).resolves.toMatchObject({
        uploadsAutoExpandEnabled: true,
      });
      const response = await updateSettings(
        {
          uploadsAutoExpandEnabled: true,
        },
        first.Cookie,
      );
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        uploadsAutoExpandEnabled: true,
      });
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject({
        uploadsAutoExpandEnabled: true,
      });
      await expect(
        UserSettingsHelper.getByUserIdFromDb(first.user.id),
      ).resolves.toMatchObject({
        uploadsAutoExpandEnabled: true,
      });
    });

    it.each([
      null,
      "false",
      0,
      [],
      {},
    ])("rejects invalid preference %j", async (uploadsAutoExpandEnabled) => {
      const registered = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      expect(
        (
          await updateSettings(
            {
              uploadsAutoExpandEnabled,
            },
            registered.Cookie,
          )
        ).status,
      ).toBe(422);
      await expect(
        UserSettingsHelper.getByUserIdFromDb(registered.user.id),
      ).resolves.toMatchObject({
        uploadsAutoExpandEnabled: true,
      });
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

  describe("combined", () => {
    it("persists all date preferences across sessions, partial updates and account isolation", async () => {
      const credentials = {
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      };
      const first = await UsersHelper.register(credentials);
      const second = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const preferences = {
        dateFormat: "MM/dd/yyyy",
        timeFormat: "12h",
        timeSecondsEnabled: true,
        relativeDatesEnabled: false,
        timeZone: "America/New_York",
        weekStartsOn: "sunday",
      };
      const response = await updateSettings(preferences, first.Cookie);
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject(preferences);
      expect(
        (
          await updateSettings(
            {
              themePalette: "forest",
            },
            first.Cookie,
          )
        ).status,
      ).toBe(200);
      const signedIn = await UsersHelper.logIn(credentials);
      await expect(
        (await getSettings(signedIn.Cookie)).json(),
      ).resolves.toMatchObject(preferences);
      await expect(
        UserSettingsHelper.getByUserIdFromDb(first.user.id),
      ).resolves.toMatchObject(preferences);
      await expect(
        (await getSettings(second.Cookie)).json(),
      ).resolves.toMatchObject({
        dateFormat: "locale",
        timeFormat: "locale",
        timeSecondsEnabled: false,
        relativeDatesEnabled: true,
        timeZone: null,
        weekStartsOn: "locale",
      });
      const invalidUpdates = [
        {
          dateFormat: "custom",
        },
        {
          timeFormat: "am/pm",
        },
        {
          timeSecondsEnabled: "true",
        },
        {
          relativeDatesEnabled: null,
        },
        {
          timeZone: "Mars/Unknown",
        },
        {
          timeZone: "",
        },
        {
          weekStartsOn: "saturday",
        },
      ];
      const rejected = await Promise.all(
        invalidUpdates.map((invalid) => updateSettings(invalid, first.Cookie)),
      );
      expect(rejected.map((rejection) => rejection.status)).toEqual(
        invalidUpdates.map(() => 422),
      );
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject(preferences);
      expect(
        (
          await updateSettings(
            {
              timeZone: null,
              weekStartsOn: "monday",
              timeFormat: "24h",
              timeSecondsEnabled: false,
            },
            first.Cookie,
          )
        ).status,
      ).toBe(200);
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject({
        timeZone: null,
        weekStartsOn: "monday",
        timeFormat: "24h",
        timeSecondsEnabled: false,
      });
    });

    it("updates a palette with another setting and isolates accounts", async () => {
      const first = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const second = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      expect(
        (
          await updateSettings(
            {
              themePalette: "forest",
              animationsDisabled: true,
            },
            first.Cookie,
          )
        ).status,
      ).toBe(200);
      await expect(
        (await getSettings(first.Cookie)).json(),
      ).resolves.toMatchObject({
        themePalette: "forest",
        animationsDisabled: true,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
      });
      await expect(
        (await getSettings(second.Cookie)).json(),
      ).resolves.toMatchObject({
        themePalette: "neutral",
        animationsDisabled: false,
      });
      expect(
        (
          await updateSettings(
            {
              themePalette: "red",
              userId: second.user.id,
            },
            first.Cookie,
          )
        ).status,
      ).toBe(422);
      await expect(
        (await getSettings(second.Cookie)).json(),
      ).resolves.toMatchObject({
        themePalette: "neutral",
      });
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
