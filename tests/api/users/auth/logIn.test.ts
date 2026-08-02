import { FetchError } from "ofetch";
import { beforeAll, describe, it } from "vitest";

import type { UsersAuthLogInResponse } from "../../../../shared/apiResponses/users/auth/logIn.js";

import { USER_ENDPOINTS } from "../../../../shared/constants/users.js";

import customFetch from "../../../helpers/api/customFetch.js";
import registerUser from "../../../helpers/users/register.js";

describe(USER_ENDPOINTS.AUTH.LOG_IN, () => {
  const userToLogIn = {
    password: "hahavenn",
    username: "hahavenn_username",
  } as const;
  let userId: string;

  beforeAll(async () => {
    const user = await registerUser(userToLogIn);
    userId = user.id;
  });

  it("should log in an existing user", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USER_ENDPOINTS.AUTH.LOG_IN,
      {
        body: userToLogIn,
        method: "POST",
      },
    );

    expect(response.status).toBe(200);
    expect(response._data?.username).toBe(userToLogIn.username);
    expect(response._data?.id).toBe(userId);
  });

  it("shouldn't log in a non-existing user", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: {
        password: "hardpassword",
        username: "big_boss",
      },
      method: "POST",
    })
      .then(() => {
        throw new Error("User exist");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(404);
        expect(error.statusText).toBe(
          `User with provided username 'big_boss' doesn't exist`,
        );
      });
  });

  it("shouldn't log in user with incorrect password", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: {
        password: "invalidpassword",
        username: userToLogIn.username,
      },
      method: "POST",
    })
      .then(() => {
        throw new Error("User logged in with incorrect password");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(401);
        expect(error.statusText).toBe("Invalid password");
      });
  });

  it("shouldn't log in user with invalid username", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: {
        password: "password",
        username: "admin**#((@(*@*",
      },
      method: "POST",
    })
      .then(() => {
        throw new Error("User logged in with invalid username");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(422);
        expect(error.statusText).toBe(
          "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
        );
      });
  });

  it("shouldn't log in user with long username", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: {
        password: "password",
        username: "hahahahahahahahahahavenn",
      },
      method: "POST",
    })
      .then(() => {
        throw new Error("User logged in with very long username");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(422);
        expect(error.statusText).toBe("Max username length is 20");
      });
  });

  it("shouldn't log in user with non-string username", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: {
        password: "password",
        username: 123,
      },
      method: "POST",
    })
      .then(() => {
        throw new Error("User logged in with non-string username");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(422);
        expect(error.statusText).toBe("Username must be string");
      });
  });

  it("shouldn't log in user with non-string password", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: {
        password: 123,
        username: userToLogIn.username,
      },
      method: "POST",
    })
      .then(() => {
        throw new Error("User logged in with non-string password");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(422);
        expect(error.statusText).toBe("Password must be string");
      });
  });

  it("shouldn't log in user with long password", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: {
        password:
          "some very long password above 64 symbols, i don't know how many i need to write, hope it will be enough",
        username: userToLogIn.username,
      },
      method: "POST",
    })
      .then(() => {
        throw new Error("User logged in with very long password");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(422);
        expect(error.statusText).toBe("Max password length is 64");
      });
  });

  it("shouldn't log in user with incorrect body", async ({ expect }) => {
    await customFetch<UsersAuthLogInResponse>(USER_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify(123),
      method: "POST",
    })
      .then(() => {
        throw new Error("User logged in with incorrect request body");
      })
      .catch((error) => {
        if (!(error instanceof FetchError)) {
          throw new Error("Unknown error", {
            cause: error,
          });
        }
        expect(error.status).toBe(422);
        expect(error.statusText).toBe(
          "Invalid input: expected object, received number",
        );
      });
  });
});
