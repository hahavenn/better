import { beforeAll, describe, it } from "vitest";
import { FetchError } from "ofetch";

import customFetch from "../../helpers/api/customFetch.js";
import registerUser from "../../helpers/user/register.js";

import USER_ENDPOINTS from "../../../shared/constants/endpoints/user.js";
import type { AuthLoginResponse } from "../../../shared/types/api_response/auth/login.js";

describe(USER_ENDPOINTS.AUTH.LOGIN, () => {
  const userToLogin = {
    login: "hahavenn_login",
    password: "hahavenn",
  } as const;
  let userId: string

  beforeAll(async () => {
    const user = await registerUser(userToLogin);
    userId = user.id
  });

  it("should login an existing user", async ({ expect }) => {
    const response = await customFetch.raw<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { body: userToLogin, method: "POST" }
    )

    expect(response.status).toBe(200);
    expect(response._data?.login).toBe(userToLogin.login);
    expect(response._data?.id).toBe(userId);
  });

  it("shouldn't login a non-existing user", async ({ expect }) => { 
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: { login: "big_boss", password: "hardpassword" }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User exist")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(401);
      expect(error.statusText).toBe("Invalid login or password");
    })
  });

  it("shouldn't login user with incorrect password", async ({ expect }) => {
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: { login: userToLogin.login, password: "invalidpassword" }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User logged in with incorrect password")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(401);
      expect(error.statusText).toBe("Invalid login or password");
    })
  });

  it("shouldn't login user with invalid login", async ({ expect }) => {
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: { login: "admin**#((@(*@*", password: "password" }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User logged in with invalid login")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Login can contain only: letters, hieroglyphs, numbers, underscore and dash");
    })
  });

  it("shouldn't login user with long login", async ({ expect }) => {
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: { login: "hahahahahahahahahahavenn", password: "password" }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User logged in with very long login")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Max login length is 20");
    })
  });

  it("shouldn't login user with non-string login", async ({ expect }) => {
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: { login: 123, password: "password" }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User logged in with non-string login")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Login should be string");
    })
  });

  it("shouldn't login user with non-string password", async ({ expect }) => {
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: { login: userToLogin.login, password: 123 }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User logged in with non-string password")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Password should be string");
    })
  });

  it("shouldn't login user with long password", async ({ expect }) => {
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: { login: userToLogin.login, password: "some very long password above 64 symbols, i don't know how many i need to write, hope it will be enough" }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User logged in with very long password")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Max password length is 64");
    })
  });

  it("shouldn't login user with incorrect body", async ({ expect }) => {
    await customFetch<AuthLoginResponse>(
      USER_ENDPOINTS.AUTH.LOGIN,
      { 
        body: JSON.stringify(123), 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("User logged in with incorrect request body")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Invalid input. Expected { login, password }");
    })
  });
});
