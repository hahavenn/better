# Common rules

This page contains common rules and standards those are guide the development

[[toc]]

## Success response types must be inside shared/types/apiResponse/

It's very handy when you can access response type on server/client/test environment. So success response types must be placed inside [`shared/types/apiResponse/`](https://github.com/hahavenn/better/tree/main/shared/types/apiResponse/) directory

## Throw errors with createError

For all endpoints we use `createError` utils, that Nuxt provides. For more info please see [Nuxt's docs about createError](https://nuxt.com/docs/4.x/api/utils/create-error)

## Define OpenAPI specification

It is very useful for development and also very useful for developers to see all endpoints with documentation those exist in project

For add OpenAPI specification -> use `defineRouteMeta` util. For more info about `defineRouteMeta` please see [Nitro's docs about defineRouteMeta](https://nitro.build/guide/routing#route-meta)

## Return correct HTTP status code for all cases

Read [MDN docs for HTTP status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status)

## Log all unhandled errors

To make project fresh and working - it need to be constantly improved. So for this reason - logger exists. For more info please see [docs about logger in this project](/logs.html)

## Validate incoming data

Always validate incoming data. For validation - use Zod. For more info please see [Zod's docs](https://zod.dev/)

### Place validating schemas in `shared/schemas/`

Same reason as for response types. It is very handy and useful to validate data before sending to server and validate incoming data on the server

### Export schema and raw properties

```typescript
const id = z.uuid({ version: "v4" });

const raw = {
  id,

  // other properties
};

const SomeSchema = {
  // Actual full schema
  _: z.object(raw),
  // Raw object(not schema!) with validation for fields
  raw,

  // Custom schema
  other: z.object({
    id: raw.id,
  }),
};
export default SomeSchema;
```

By doing this - we keep single source of truth. In our case - single definition.

For using in other schemas you can simply go with:

```typescript
const otherRaw = {
  parentSomeId: SomeSchema.id,
};
```

## Write tests

Good API - working API. So to be always sure about good API - write tests for all possible cases. Tests are written with [Vitest](https://vitest.dev/guide/) and placed in [`tests/api/`](https://github.com/hahavenn/better/tree/main/tests/api)

Also see [docs about testing in project](/testing/api.html)
