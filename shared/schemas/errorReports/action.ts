import z from "zod";

import {
  MAX_ACTION_LOG_SETTINGS_LENGTH,
  MAX_ACTION_LOG_TARGET_LENGTH,
} from "~~/shared/constants/errorReports.js";
import { WORKSPACE_TYPES_TUPLE } from "~~/shared/constants/workspaces/types.js";

import WorkspaceBaseSettingsSchema from "~~/shared/schemas/workspaces/baseSettings/_.js";
import NotesSettingsSchema from "~~/shared/schemas/workspaces/settings/notes/_.js";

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
      .refine((value) =>
        __matchesJsonSchema(value, WorkspaceBaseSettingsSchema),
      ),
    route: ErrorReportRouteSchema,
    settings: z.string().max(MAX_ACTION_LOG_SETTINGS_LENGTH),
    workspaceType: z.enum(WORKSPACE_TYPES_TUPLE).nullable(),

    createdAt: z.iso.datetime({
      precision: 3,
    }),
  })
  .refine(
    ({ settings, workspaceType }) =>
      settings === "" ||
      (workspaceType === "notes" &&
        __matchesJsonSchema(settings, NotesSettingsSchema)),
    {
      path: [
        "settings",
      ],
    },
  );
export default ActionLogEntrySchema;
