/**
 * Password request limits and strict schemas.
 *
 * @module-tag space/passwords
 */
import { describe, expect, it } from "vitest";

import { validateCommand } from "~~/shared/validators/spaces/values/passwords/index.js";

const access = {
  mode: "server",
  contentRevision: 1,
  generation: 1,
  wrappingRevision: 1,
  dek: null,
};
const operation = {
  access,
  operationId: crypto.randomUUID(),
};

describe("validateCommand", () => {
  it.each([
    99,
    100,
    101,
  ])("validates %i entries consistently across commands", (count) => {
    const records = Array.from(
      {
        length: count,
      },
      () => ({
        login: "",
        password: " ",
        description: "",
        createdAt: null,
        updatedAt: null,
      }),
    );
    const ids = records.map(() => crypto.randomUUID());
    const entries = ids.map((id) => ({
      id,
      version: 1,
    }));

    expect(
      Boolean(
        validateCommand("page", {
          access,
          projection: "full",
          ids,
          cursor: null,
          ascending: false,
        }),
      ),
    ).toBe(count <= 100);
    expect(
      Boolean(
        validateCommand("part", {
          ...operation,
          offset: 0,
          nextKey: null,
          records,
        }),
      ),
    ).toBe(count <= 100);
    expect(
      Boolean(
        validateCommand("delete", {
          ...operation,
          entries,
        }),
      ),
    ).toBe(count <= 100);
  });

  it("preserves whitespace, counts UTF-16 units and rejects extra secrets", () => {
    const fields = {
      login: "  ",
      password: " ok ",
      description: "🗝".repeat(5000),
    };
    const body = {
      ...operation,
      fields,
    };
    expect(validateCommand("create", body)?.body).toEqual(body);
    expect(
      validateCommand("create", {
        ...body,
        fields: {
          ...fields,
          description: `${fields.description}x`,
        },
      }),
    ).toBeNull();
    expect(
      validateCommand("create", {
        ...body,
        fields: {
          ...fields,
          password: "",
        },
      }),
    ).toBeNull();
    expect(
      validateCommand("create", {
        ...body,
        master: "private fixture",
      }),
    ).toBeNull();
  });
});
