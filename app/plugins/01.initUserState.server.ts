import useUserStore from "~/stores/user";

import USER_ENDPOINTS from "~~/shared/constants/endpoints/user";
import type { ErrorResponse } from "~~/shared/types/api_response/error";
import type { UserMeResponse } from "~~/shared/types/api_response/user/me";

export default defineNuxtPlugin(async () => {
  const userStore = useUserStore();

  const requestFetch = useRequestFetch();
  let response: UserMeResponse | ErrorResponse
  try {
    response = await requestFetch<UserMeResponse | ErrorResponse>(USER_ENDPOINTS.ME);
    if("message" in response) throw response.message
  } catch (error) {
    return
  }

  userStore.setUser(response)
})