import type {
  SpacePerTypeDataToCreate,
  SpaceType,
} from "~~/shared/types/spaces/core.js";

/**
 * Manage transient type-specific state for one creation attempt.
 */
export type CreationPreparation = {
  /**
   * Validated by the shared creation schema before submission.
   */
  values: SpacePerTypeDataToCreate["values"];
  /**
   * Report a type-specific failure after the form releases its state.
   */
  failure?: (reason: string | undefined) => void;
  /**
   * Look up the created ID after a lost response. Null means unresolved.
   */
  resolve: () => Promise<{
    id: string;
  } | null>;
  /**
   * Release temporary state or transfer it to the newly created space.
   *
   * @param id - Created space ID, or null to abandon the attempt
   * @return Optional cleanup for a handoff that navigation never consumes
   */
  finish: (id: string | null) => (() => void) | undefined;
};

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
