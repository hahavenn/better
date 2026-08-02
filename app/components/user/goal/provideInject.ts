import type { InjectionKey } from "vue";

import type { UserGoal } from "~~/shared/types/goal";

const goalIdKey = Symbol("goalIdKey") as InjectionKey<UserGoal["id"]>;

export { goalIdKey };
