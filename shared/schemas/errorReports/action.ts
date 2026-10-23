import z from "zod";

import {
  MAX_ACTION_LOG_SETTINGS_LENGTH,
  MAX_ACTION_LOG_TARGET_LENGTH,
} from "~~/shared/constants/errorReports.js";
import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.js";

import SpaceBaseSettingsSchema from "~~/shared/schemas/spaces/baseSettings/_.js";
import __spaceSettingsSchemaMap from "~~/shared/schemas/spaces/settings/__schemaMap.js";

import ErrorReportRouteSchema from "./route.js";

const ACTION_TARGET_REGEX = /^[a-z][A-Za-z0-9]*(?:\.[a-z][A-Za-z0-9]*)+$/;

function __matchesJsonSchema(value: string, schema: z.ZodType): boolean {
  if (value === "") {
    return true;
  }

  try {
    return schema.safeParse(JSON.parse(value)).success;
  } catch {
    return false;
  }
}

function __matchesSpaceSettings(
  value: string,
  spaceType: (typeof SPACE_TYPES_TUPLE)[number] | null,
): boolean {
  if (value === "") {
    return true;
  }

  if (spaceType === null) {
    return false;
  }

  const schema = __spaceSettingsSchemaMap[spaceType];
  return schema ? __matchesJsonSchema(value, schema) : false;
}

const ActionLogEntrySchema = z
  .strictObject({
    target: z
      .string()
      .trim()
      .min(1)
      .max(MAX_ACTION_LOG_TARGET_LENGTH)
      .regex(ACTION_TARGET_REGEX),

    baseSettings: z
      .string()
      .max(MAX_ACTION_LOG_SETTINGS_LENGTH)
      .refine((value) => __matchesJsonSchema(value, SpaceBaseSettingsSchema)),
    route: ErrorReportRouteSchema,
    settings: z.string().max(MAX_ACTION_LOG_SETTINGS_LENGTH),
    spaceType: z.enum(SPACE_TYPES_TUPLE).nullable(),

    createdAt: z.iso.datetime({
      precision: 3,
    }),
  })
  .refine(
    ({ settings, spaceType }) => __matchesSpaceSettings(settings, spaceType),
    {
      path: [
        "settings",
      ],
    },
  );
export default ActionLogEntrySchema;
