/**
 * Fresh administrator password verification.
 *
 * @module-tag admin
 * @module-tag auth
 */
import { expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAdminPassword from "~~/server/guards/ensureAdminPassword.js";

const verify = vi.hoisted(() => vi.fn());
vi.mock("#imports", () => ({
  createError: (data: object) =>
    Object.assign(new Error("Password verification failed"), data),
}));
vi.mock("~~/server/services/users/index.js", () => ({
  default: {
    verifyCurrentPassword: verify,
  },
}));

it("requires a fresh password check for each destructive request", async () => {
  verify
    .mockResolvedValueOnce({
      data: true,
    })
    .mockResolvedValueOnce({
      error: CustomError.create({
        code: CustomError.codes.INVALID,
        message: "invalid",
      }),
    });
  await ensureAdminPassword("admin", "password");
  expect(verify).toHaveBeenCalledWith("admin", "password");
  await expect(ensureAdminPassword("admin", "wrong")).rejects.toMatchObject({
    statusCode: 403,
  });
});
