import { describe, it } from "vitest";
import { FetchError } from "ofetch";

import customFetch from "../../helpers/api/customFetch.js";

import USER_ENDPOINTS from "../../../shared/constants/endpoints/user.js";
import type { AuthRegisterResponse } from "../../../shared/types/api_response/auth/register.js";

describe(USER_ENDPOINTS.AUTH.REGISTER, () => {
  const userToRegister = {
    login: "hahavenn_register",
    password: "hahavenn",
  } as const;

  it("should register a new user", async ({ expect }) => {
    const response = await customFetch.raw<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { body: userToRegister, method: "POST" }
    )

    expect(response.status).toBe(201);
    expect(response._data?.login).toBe(userToRegister.login);
    expect(response._data?.id).toBeTypeOf("string");
  });

  it("shouldn't register an existing user", async ({ expect }) => {
    await customFetch<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { 
        body: userToRegister, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("Registered an existing user")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(409);
      expect(error.statusText).toBe(`User with login '${userToRegister.login}' already exist`);
    })
  });

  it("shouldn't register a new user with invalid login", async ({ expect }) => {
    await customFetch<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { 
        body: { login: "*1&@!!!", password: "qwerty" }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("Registered a new user with invalid login")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Login can contain only: letters, hieroglyphs, numbers, underscore and dash");
    })
  });

  it("shouldn't register a new user with long login", async ({ expect }) => {
    await customFetch<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { 
        body: {
          login: "hahahahahahahahahahavenn",
          password: "qwerty",
        }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("Registered a new user with long login")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Max login length is 20");
    })
  });

  it("shouldn't register a new user with non-string login", async ({ expect }) => {
    await customFetch<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { 
        body: {
          login: 123,
          password: "qwerty",
        }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("Registered a new user with non-string login")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Login should be string");
    })
  });

  it("shouldn't register a new user with non-string password", async ({ expect }) => {
    await customFetch<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { 
        body: {
          login: "hahavenn",
          password: 123,
        }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("Registered a new user with non-string password")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Password should be string");
    })
  });

  it("shouldn't register a new user with long password", async ({ expect }) => {
    await customFetch<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { 
        body: {
          login: "hahavenn",
          password: "some very long password above 64 symbols, i don't know how many i need to write, hope it will be enough",
        }, 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("Registered a new user with long password")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Max password length is 64");
    })
  });

  it("shouldn't register a new user with incorrect body", async ({ expect }) => {
    await customFetch<AuthRegisterResponse>(
      USER_ENDPOINTS.AUTH.REGISTER,
      { 
        body: JSON.stringify(123), 
        method: "POST" 
      }
    ).then(() => {
      throw new Error("Registered a new user with incorrect body")
    }).catch((error) => {
      if(!(error instanceof FetchError)) throw new Error("Unknown error", { cause: error })
      expect(error.status).toBe(422);
      expect(error.statusText).toBe("Invalid input. Expected { login, password }");
    })
  });
});
