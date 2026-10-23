import type {
  SpacePerTypeDataToCreate,
  SpaceType,
} from "~~/shared/types/spaces/core.js";

export type SpaceCreationPreset = {
  [Type in SpaceType]: Pick<
    Extract<
      SpacePerTypeDataToCreate,
      {
        type: Type;
      }
    >,
    "type" | "values"
  >;
}[SpaceType];

export type SpaceCreationPostAction = {
  data: unknown;
  type: SpaceType;
};
