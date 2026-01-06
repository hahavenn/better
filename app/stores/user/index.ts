import type { User } from "~~/shared/types/user";

const useUserStore = defineStore("userStore", () => {
  const user = shallowRef<User|null>(null);

  return {
    user
  }
});
export default useUserStore