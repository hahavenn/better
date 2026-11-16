import { SPACE_TYPES_TUPLE } from "../shared/constants/spaces/types.js";

export default SPACE_TYPES_TUPLE.map((type) => ({
  name: `space/${type}`,
}));
