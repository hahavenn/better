export type ActiveSpaceDeleteAction = () => boolean;

export type ActiveSpaceDeleteActionRegistration = (
  deleteAction: ActiveSpaceDeleteAction,
) => () => void;

export type TransferOperation = "copy" | "move";
