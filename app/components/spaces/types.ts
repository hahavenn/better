export type ActiveSpaceDeleteAction = () => boolean;

export type ActiveSpaceDeleteActionRegistration = (
  deleteAction: ActiveSpaceDeleteAction,
) => () => void;
