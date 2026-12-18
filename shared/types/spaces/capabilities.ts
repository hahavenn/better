/**
 * Operations supported by a space type.
 *
 * @description
 * Describes static type support. Authorization and the current state of a
 * particular space are checked separately by the operation's owner.
 */
export type SpaceTypeCapabilities = {
  readonly duplicate: boolean;
};
