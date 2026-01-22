import type { User } from "~~/shared/types/user";

const useUserStore = defineStore("userStore", () => {
  const _user = useState<User|null>("user", () => shallowRef(null))
  const user = readonly(_user);
  function setUser(toSet: User) {
    _user.value = toSet;
  }

  return {
    user,
    setUser
  }
});
export default useUserStore