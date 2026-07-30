# User

This article relates to user in project as entity with types, schemas and etc.

## Authentication

For working with authentication [nuxt-auth-utils](https://github.com/atinux/nuxt-auth-utils) used. Please see documentation for more details

## Type definition

Location -> [`shared/types/auth.d.ts`](https://github.com/hahavenn/better/tree/main/shared/types/auth.d.ts)

## Zod schema

Zod validation schema for request bodies

Location -> [`shared/schemas/users/credentials.ts`](https://github.com/hahavenn/better/tree/main/shared/schemas/users/credentials.ts)

## Database schema

Database schema for SQLite database

Location -> [`server/db/schemas/users.ts`](https://github.com/hahavenn/better/tree/main/server/db/schemas/users.ts)

## Service

Service for working with user

Location -> [`server/services/users.ts`](https://github.com/hahavenn/better/tree/main/server/services/users.ts)

## Repository

Repository for working with user and database

Location -> [`server/repositories/users.ts`](https://github.com/hahavenn/better/tree/main/server/repositories/users.ts)
