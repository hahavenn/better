/**
 * Contracts spanning the common space registries.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import type {
  SpacePerTypeDataToCreate,
  SpaceType,
} from "~~/shared/types/spaces/core.js";

import "~~/tests/helpers/repositories/__mockImports.js";

import { SPACE_TYPE_CAPABILITIES } from "~~/shared/constants/spaces/capabilities.js";
import settingsDefaults from "~~/shared/constants/spaces/settings/_.js";
import {
  SPACE_TYPES,
  SPACE_TYPES_TUPLE,
} from "~~/shared/constants/spaces/types.js";

import createNotesSpaceData from "~~/tests/helpers/spaces/notes/__createBaseData.js";
import createPasswordsSpaceData from "~~/tests/helpers/spaces/passwords/__createBaseData.js";
import createNoteData from "~~/tests/helpers/spaces/values/notes/__createBaseData.js";

import fullSchemas from "~~/shared/schemas/spaces/__fullMap/_.js";
import createSchemas from "~~/shared/schemas/spaces/__toCreateMap/_.js";
import updateSchemas from "~~/shared/schemas/spaces/__toUpdateMap/_.js";
import settingsSchemas from "~~/shared/schemas/spaces/settings/__schemaMap.js";

import settingsRepositories from "~~/server/repositories/spaces/settings/_.js";
import valuesGetters from "~~/server/repositories/spaces/values/__getValuesBySpaceId.js";

import duplicateAdapters from "~~/server/services/spaces/__duplicate/_.js";
import valuesCreators from "~~/server/services/spaces/values/__createTransactionMap.js";

// Each type supplies valid initial data, or its exact empty creation contract.
const CREATE_FIXTURES: Record<SpaceType, () => SpacePerTypeDataToCreate> = {
  [SPACE_TYPES.PASSWORDS]: () => {
    const { type, settings, values } = createPasswordsSpaceData("user-id");
    return {
      type,
      settings,
      values,
    };
  },
  [SPACE_TYPES.NOTES]: () => {
    const { type, settings, values } = createNotesSpaceData("user-id", {
      values: [
        {
          ...createNoteData(),
          spaceId: null,
        },
      ],
    });
    return {
      type,
      settings,
      values,
    };
  },
};

describe("space registrations", () => {
  it("registers full/create schemas and full-value getters for every type", () => {
    const expected = [
      ...SPACE_TYPES_TUPLE,
    ].sort((first, second) => first.localeCompare(second));
    for (const registry of [
      fullSchemas,
      createSchemas,
      valuesGetters,
    ]) {
      expect(
        Object.keys(registry).sort((first, second) =>
          first.localeCompare(second),
        ),
      ).toEqual(expected);
    }
  });

  it("registers the settings dependencies exactly where full settings are non-null", () => {
    const typesWithSettings = SPACE_TYPES_TUPLE.filter(
      (type) => !fullSchemas[type].shape.settings.safeParse(null).success,
    ).sort((first, second) => first.localeCompare(second));
    for (const registry of [
      settingsSchemas,
      settingsDefaults,
      updateSchemas,
      settingsRepositories,
    ]) {
      expect(
        Object.keys(registry).sort((first, second) =>
          first.localeCompare(second),
        ),
      ).toEqual(typesWithSettings);
    }
  });

  it.each(SPACE_TYPES_TUPLE)(
    "keeps %s defaults and creation data compatible with its schemas",
    (type) => {
      const fixture = CREATE_FIXTURES[type]();
      expect(createSchemas[type].safeParse(fixture).success).toBe(true);
      expect(fullSchemas[type].shape.type.safeParse(type).success).toBe(true);
      expect(
        fullSchemas[type].shape.settings.safeParse(fixture.settings).success,
      ).toBe(true);
      const schema = settingsSchemas[type];
      if (schema) {
        expect(schema.safeParse(settingsDefaults[type]).success).toBe(true);
        expect(
          fullSchemas[type].shape.settings.safeParse(settingsDefaults[type])
            .success,
        ).toBe(true);
        expect(updateSchemas[type]?.safeParse({}).success).toBe(true);
      } else {
        expect(fixture.settings).toBeNull();
      }
    },
  );

  it.each(SPACE_TYPES_TUPLE)(
    "can persist the initial %s data its creation schema accepts",
    (type) => {
      const fixture = CREATE_FIXTURES[type]();
      const containsInitialValues =
        fixture.values !== null &&
        (!Array.isArray(fixture.values) || fixture.values.length > 0);
      expect(typeof valuesGetters[type]).toBe("function");
      if (containsInitialValues) {
        expect(typeof valuesCreators[type]).toBe("function");
      } else {
        expect(valuesCreators[type]).toBeUndefined();
      }
    },
  );

  it.each(SPACE_TYPES_TUPLE)(
    "matches %s duplication support to its actual adapter",
    (type) => {
      if (SPACE_TYPE_CAPABILITIES[type].duplicate) {
        expect(typeof duplicateAdapters[type]).toBe("function");
      } else {
        expect(duplicateAdapters[type]).toBeNull();
      }
    },
  );
});
