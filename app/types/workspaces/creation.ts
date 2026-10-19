import type {
  WorkspacePerTypeDataToCreate,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.js";

export type WorkspaceCreationPreset = {
  [Type in WorkspaceType]: Pick<
    Extract<
      WorkspacePerTypeDataToCreate,
      {
        type: Type;
      }
    >,
    "type" | "values"
  >;
}[WorkspaceType];

export type WorkspaceCreationPostAction = {
  data: unknown;
  type: WorkspaceType;
};
