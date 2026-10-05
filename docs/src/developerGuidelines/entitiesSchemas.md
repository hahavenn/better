# Entities schemas

When writing schemas for entities - you need to follow some rules to make all entities' schemas similar to each other

[[toc]]

## 1. Create `_.ts` for exporting main/base schema

```typescript
import UserIdSchema from "./_id";

const UserSchema = z.object({
  id: UserIdSchema,

  username: z
    .string("Username must be string")
    .nonempty("Username can't be empty")
    .refine((l) => /^[\p{L}\d_-]+$/u.test(l), {
      error:
        "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    })
    .refine((l) => l.length <= MAX_USERNAME_LENGTH, {
      error: `Max username length is ${MAX_USERNAME_LENGTH}`,
    }),

  password: z
    .string("Password must be string")
    .nonempty("Password can't be empty")
    .refine((p) => p.length <= MAX_PASSWORD_LENGTH, {
      error: `Max password length is ${MAX_PASSWORD_LENGTH}`,
    }),

  createdAt: z.iso.datetime({ precision: 3 }),
  updatedAt: z.iso.datetime({ precision: 3 }),
});
export default UserSchema;
```

## 2. Multi-used properties must be placed in separate files

If you need some properties from schemas to be used in other schemas - place them in separate file with naming `_<property>.ts`. For example, schema for `id property`:

```typescript
const UserIdSchema = z.uuid({ version: "v4" });
export default UserIdSchema;
```

To use it in other schemas files - just import them and place where you need it:

```typescript
import UserIdSchema from "./_id";

const UserSchema = z.object({
  id: UserIdSchema,

  // ...
});
export default UserSchema;
```

> [!NOTE]
> Such placement removes issue with recursive importing in modules from each other

## 3. Composite schemas and getters must be named 'as is'

When you creating custom schema, based on default schema - it must be placed as is:

```bash
├── _.ts
├── _id.ts
├── credentials.ts
```
