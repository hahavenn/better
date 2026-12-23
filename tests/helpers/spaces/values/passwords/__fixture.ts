import { randomUUID } from "node:crypto";

import register from "~~/tests/helpers/users/__register.js";

import create from "../../passwords/__createOne.js";
import open from "./__open.js";

/**
 * Create an isolated owner and a server-managed space.
 *
 * @return Credentials and authenticated vault client
 */
export default async function () {
  const credentials = {
    username: randomUUID(),
    password: randomUUID(),
  };
  const { Cookie, user } = await register(credentials);
  const id = await create(Cookie, user.id);

  return {
    Cookie,
    user,
    credentials,
    ...(await open(Cookie, id)),
  };
}
