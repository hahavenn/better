import z from "zod";

import {
  MAX_SPACE_DESCRIPTION,
  MAX_SPACE_NAME,
} from "~~/shared/constants/spaces/index.ts";
import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.ts";

import SpaceBaseSettingsSchema from "./baseSettings/_.js";

import UserIdSchema from "../users/_id";
import SpaceIdSchema from "./_id";

/**
 * `type`, `settings` and `values` properties must be defined in actual
 * schemas for better schema organization
 */
const SpaceBaseSchema = z.strictObject({
  id: SpaceIdSchema,

  type: z.enum(SPACE_TYPES_TUPLE),
  name: z
    .string("Space name must be string")
    .refine((n) => n.length <= MAX_SPACE_NAME, {
      error: `Max space name length is ${MAX_SPACE_NAME}`,
    })
    .nullable(),
  description: z
    .string("Space description must be string")
    .refine((d) => d.length <= MAX_SPACE_DESCRIPTION, {
      error: `Max space description length is ${MAX_SPACE_DESCRIPTION}`,
    })
    .nullable(),

  archivedAt: z.iso
    .datetime({
      precision: 3,
    })
    .nullable(),
  /**
   * Base space settings, shared by all space types.
   * Always present as an object - no key flickering
   */
  baseSettings: SpaceBaseSettingsSchema,

  userId: UserIdSchema,

  createdAt: z.iso.datetime({
    precision: 3,
    error: "Space's createdAt property must be ISO date string",
  }),
  updatedAt: z.iso.datetime({
    precision: 3,
    error: "Space's updatedAt property must be ISO date string",
  }),
});
export default SpaceBaseSchema;
