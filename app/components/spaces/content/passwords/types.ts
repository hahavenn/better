export type PasswordSpaceProps = {
  /**
   * Identifier of the currently mounted, user-owned vault.
   */
  spaceId: string;
};

export type FileDialogProps = PasswordSpaceProps & {
  /**
   * Export existing entries, or import a file into the current space.
   */
  mode: "import" | "export";
  /**
   * Count of committed entries used for import capacity feedback.
   */
  count: number;
  /**
   * Accessor that checks the current lifetime before exposing request access.
   */
  session: () => {
    api: import("~/types/spaces/values/passwords/client.js").PasswordVaultClient;
    auth: import("~~/shared/types/spaces/values/passwords/index.js").PasswordVaultAccess;
    signal: AbortSignal;
  };
};
