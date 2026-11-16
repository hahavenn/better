/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeAll, describe, expect as expectResult, it } from "vitest";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import SpacesHelper from "~~/tests/helpers/spaces/index.js";
import NotesHelper from "~~/tests/helpers/spaces/values/notes/index.js";
import NoteItemsHelper from "~~/tests/helpers/spaces/values/notes/items/noteItems/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe(NOTES_ENDPOINTS.SET_CHECKLIST_MANY.name, () => {
  let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
  let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

  beforeAll(async () => {
    const registration = await UsersHelper.register({
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    });
    Cookie = registration.Cookie;
    userId = registration.user.id;
  });

  describe("canBeComplete", () => {
    it("applies mixed selected updates and resets only disabled values", async ({
      expect,
    }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const enabledId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: false,
      });
      const disabledId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
      });
      const preservedId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: true,
      });
      const disabledItemId = await NoteItemsHelper.createOne(
        spaceId,
        disabledId,
        Cookie,
        {
          complete: true,
        },
      );
      const preservedItemId = await NoteItemsHelper.createOne(
        spaceId,
        preservedId,
        Cookie,
        {
          complete: true,
        },
      );

      const response = await NotesHelper.setChecklist(
        spaceId,
        [
          {
            enabled: true,
            id: enabledId,
          },
          {
            enabled: false,
            id: disabledId,
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(204);
      const enabled = await NotesHelper.getByIdFromDb(enabledId);
      const disabled = await NotesHelper.getByIdFromDb(disabledId);
      const preserved = await NotesHelper.getByIdFromDb(preservedId);
      const disabledItem = await NoteItemsHelper.getByIdFromDb(disabledItemId);
      const preservedItem =
        await NoteItemsHelper.getByIdFromDb(preservedItemId);
      const space = await SpacesHelper.getByIdFromDb(spaceId);

      expect(enabled.canBeComplete).toBe(true);
      expect(disabled.canBeComplete).toBe(false);
      expect(disabledItem.complete).toBe(false);
      expect(preserved.canBeComplete).toBe(true);
      expect(preservedItem.complete).toBe(true);
      expect(enabled.updatedAt).toBe(disabled.updatedAt);
      expect(disabledItem.updatedAt).toBe(disabled.updatedAt);
      expect(space.updatedAt).toBe(disabled.updatedAt);
    });

    it.each([
      true,
      false,
    ])("sets every note with explicit all enabled=%s", async (enabled) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: !enabled,
      });
      const secondId = await NotesHelper.createOne(spaceId, Cookie, {
        canBeComplete: !enabled,
      });

      const response = await NotesHelper.setChecklist(
        spaceId,
        null,
        Cookie,
        enabled,
      );

      expectResult(response.status).toBe(204);
      expectResult(
        (await NotesHelper.getByIdFromDb(firstId)).canBeComplete,
      ).toBe(enabled);
      expectResult(
        (await NotesHelper.getByIdFromDb(secondId)).canBeComplete,
      ).toBe(enabled);
    });

    it("does not touch an empty space in all-mode", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const before = await SpacesHelper.getByIdFromDb(spaceId);

      const response = await NotesHelper.setChecklist(
        spaceId,
        null,
        Cookie,
        true,
      );

      expect(response.status).toBe(204);
      expect(await SpacesHelper.getByIdFromDb(spaceId)).toStrictEqual(before);
    });
  });

  describe("auth", () => {
    it("fails without auth", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY(spaceId),
        {
          body: JSON.stringify([
            {
              enabled: true,
              id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
            },
          ]),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
    });

    it("hides a space owned by another user", async ({ expect }) => {
      const otherRegistration = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });
      const spaceId = await SpacesHelper.notes.createOne(
        otherRegistration.Cookie,
        otherRegistration.user.id,
      );

      const response = await NotesHelper.setChecklist(
        spaceId,
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
    });

    it("rolls back when one selected note belongs to another space", async ({
      expect,
    }) => {
      const firstSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const secondSpaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const firstId = await NotesHelper.createOne(firstSpaceId, Cookie, {
        canBeComplete: false,
      });
      const foreignId = await NotesHelper.createOne(secondSpaceId, Cookie, {
        canBeComplete: false,
      });

      const response = await NotesHelper.setChecklist(
        firstSpaceId,
        [
          {
            enabled: true,
            id: firstId,
          },
          {
            enabled: true,
            id: foreignId,
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
      expect((await NotesHelper.getByIdFromDb(firstId)).canBeComplete).toBe(
        false,
      );
      expect((await NotesHelper.getByIdFromDb(foreignId)).canBeComplete).toBe(
        false,
      );
    });

    it("rejects a missing selected note", async ({ expect }) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);

      const response = await NotesHelper.setChecklist(
        spaceId,
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
        Cookie,
      );

      expect(response.status).toBe(404);
    });
  });

  describe("other", () => {
    it.each([
      [
        "missing mode",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("space-id"),
        undefined,
      ],
      [
        "empty selected body",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("space-id"),
        [],
      ],
      [
        "null selected body",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("space-id"),
        null,
      ],
      [
        "object selected body",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("space-id"),
        {},
      ],
      [
        "duplicate selected ids",
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("space-id"),
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
          {
            enabled: false,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
      ],
      [
        "selected body plus all query",
        NOTES_ENDPOINTS.SET_CHECKLIST_ALL("space-id", true),
        [
          {
            enabled: true,
            id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
          },
        ],
      ],
      [
        "unknown all query",
        "/api/spaces/space-id/notes/checklist?checklistAll=true&enabled=true&unknown=1",
        undefined,
      ],
      [
        "repeated all query",
        "/api/spaces/space-id/notes/checklist?checklistAll=true&enabled=true&enabled=false",
        undefined,
      ],
    ])("rejects %s", async (_name, endpoint, body) => {
      const spaceId = await SpacesHelper.notes.createOne(Cookie, userId);
      const resolvedEndpoint = endpoint.replace("space-id", spaceId);

      const response = await ApiHelper.fetch(resolvedEndpoint, {
        ...(body === undefined
          ? {}
          : {
              body: JSON.stringify(body),
            }),
        headers: {
          Cookie,
        },
        method: "PATCH",
      });

      expectResult(response.status).toBe(400);
    });
  });
});
