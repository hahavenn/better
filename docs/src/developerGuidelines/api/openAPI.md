# OpenAPI

Every endpoint defines OpenAPI metadata with `defineRouteMeta({ openAPI: { ... } })`. The generated specification powers the Swagger UI at `/swagger` and must stay synchronized with the handler behavior.

## Required metadata

Describe each endpoint with:

- A concise `summary`.
- A more detailed `description`.
- One or more stable `tags`.
- Every path or query parameter, including its location, schema, required state, description, and example.
- A request body definition with content type and a realistic example when the endpoint accepts a body.
- Every response status the handler can produce, with a description and response example where a body is returned.

Include errors thrown by authentication and ownership guards, validation failures, not-found results, retryable database errors, and unhandled server failures when they are possible for the route.

## Examples

Examples are part of the API contract. Keep them valid according to the current schemas and use the exact entity shape returned by the endpoint, including nullable keys and millisecond-precision ISO timestamps.

For an empty response such as `204 No Content`, document the status and description without an example body.

## Maintenance

Update OpenAPI metadata in the same change whenever request data, response data, status codes, validation, or authorization behavior changes. Do not leave documentation updates for a later task.

Use `defineRouteMeta` and other Nuxt or Nitro helpers through the explicit `#imports` import because auto-imports are disabled in this project.
