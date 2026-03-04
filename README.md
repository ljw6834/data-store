# Data Store

An in-memory data store with timestamped records, field selection, and flexible querying, implemented in both JavaScript and TypeScript. Records are stored with auto-generated IDs and timestamps, and can be queried by ID or partial field match. Utility functions provide field picking/omitting with compile-time safety.

The project serves as a **JavaScript-to-TypeScript migration example**, pairing identical functionality in JS (CommonJS, untyped) and TS (ES modules, fully typed) to demonstrate 5 key migration patterns: `as const` assertions, intersection types, function overloads, `Pick`/`Omit` utility types, and `Record<K,V>` typed storage.

## Project Structure

```
data-store/
├── package.json
├── jest.config.js
├── .gitignore
├── README.md
├── js/
│   ├── dataStore.js          # JS version (CommonJS)
│   └── demo.js               # Runnable JS demo
├── ts/
│   ├── tsconfig.json
│   ├── src/
│   │   └── dataStore.ts      # TS version (ES modules)
│   ├── tests/
│   │   └── dataStore.test.ts # Jest tests (TS version, via ts-jest)
│   └── demo.ts               # Runnable TS demo
└── tests/
    └── dataStore.test.js     # Jest tests (JS version)
```

## Migration Patterns

### Pattern 1: `as const` Assertion + Derived Types

**JS** — mutable object, values are plain strings:

```js
const ROLES = {
  ADMIN: "admin",
  EDITOR: "editor",
  VIEWER: "viewer",
};

// Oops — nothing prevents this:
ROLES.SUPERADMIN = "superadmin";
```

**TS** — `as const` makes the object deeply readonly, and `typeof` derives a union type from its values:

```ts
export const ROLES = {
  ADMIN: "admin",
  EDITOR: "editor",
  VIEWER: "viewer",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
// Role = "admin" | "editor" | "viewer"

ROLES.SUPERADMIN = "superadmin";
// Error: Cannot assign to 'SUPERADMIN' because it is a read-only property
```

**Why it matters:** `as const` turns a runtime constants object into a single source of truth for both values and types. Adding a new role to `ROLES` automatically updates the `Role` type — no manual sync needed.

---

### Pattern 2: Intersection Types — `Timestamped<T> = T & Timestamps`

**JS** — `withTimestamps` spreads data with extra fields, returns an untyped merged object:

```js
function withTimestamps(data) {
  const now = new Date();
  return { ...data, createdAt: now, updatedAt: now };
}

// Silently accepts non-objects:
withTimestamps(42);  // { createdAt: ..., updatedAt: ... }
```

**TS** — intersection type tells the compiler the result has both `T`'s fields and timestamp fields:

```ts
interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}

type Timestamped<T> = T & Timestamps;

function withTimestamps<T extends object>(data: T): Timestamped<T> {
  const now = new Date();
  return { ...data, createdAt: now, updatedAt: now };
}

withTimestamps(42);
// Error: Argument of type 'number' is not assignable to parameter of type 'object'
```

**Why it matters:** The intersection type `T & Timestamps` preserves all fields from the input type while adding timestamp fields. Callers get full autocomplete for both original and timestamp properties.

---

### Pattern 3: Function Overloads

**JS** — `find` checks `typeof` at runtime, returns mixed types:

```js
find(idOrQuery) {
  if (typeof idOrQuery === "string") {
    return this.findById(idOrQuery);   // single item or null
  }
  return Object.values(this.items).filter(/* ... */);  // array
}

// Accepts invalid argument types:
store.find(123);  // no error, unexpected behavior
```

**TS** — function overloads give each call site a precise return type:

```ts
find(id: string): Timestamped<T> | null;
find(query: Partial<T>): Timestamped<T>[];
find(idOrQuery: string | Partial<T>): Timestamped<T> | Timestamped<T>[] | null {
  // implementation
}

store.find("abc");  // returns Timestamped<T> | null
store.find({ role: "admin" });  // returns Timestamped<T>[]
store.find(123);  // Error: No overload matches this call
```

**Why it matters:** Without overloads, the return type would be `T | T[] | null` — callers would need runtime checks on every call. Overloads let TypeScript pick the right return type based on the argument type.

---

### Pattern 4: `Pick<T, K>` and `Omit<T, K>` Utility Types

**JS** — `pickFields` and `omitFields` accept arbitrary field names:

```js
function pickFields(obj, fields) {
  const result = {};
  for (const field of fields) {
    if (field in obj) result[field] = obj[field];
  }
  return result;
}

// Silently ignores invalid field names:
pickFields(user, ["nonexistent"]);  // {}
```

**TS** — `K extends keyof T` ensures only valid field names compile:

```ts
function pickFields<T extends object, K extends keyof T>(
  obj: T,
  fields: K[]
): Pick<T, K> {
  // ...
}

pickFields(user, ["id", "name"]);       // Pick<User, "id" | "name">
pickFields(user, ["nonexistent"]);
// Error: Type '"nonexistent"' is not assignable to type 'keyof User'
```

**Why it matters:** The return type `Pick<T, K>` tells the compiler exactly which fields are present in the result. Invalid field names are caught at compile time instead of producing empty objects at runtime.

---

### Pattern 5: `Record<K, V>` Typed Storage

**JS** — plain object with string keys and any values:

```js
class DataStore {
  constructor() {
    this.items = {};  // { [key: string]: any }
  }
}

// Storage is public and corruptible:
store.items["x"] = "not an item";
```

**TS** — `Record<string, Timestamped<T>>` with `private readonly`:

```ts
class DataStore<T extends { id: string }> {
  private readonly items: Record<string, Timestamped<T>> = {};
}

store.items["x"] = {} as any;
// Error: Property 'items' is private and only accessible within class 'DataStore'
```

**Why it matters:** `Record<string, Timestamped<T>>` replaces the untyped `{}` with typed key-value storage. Combined with `private readonly`, external code cannot corrupt the store's internal state.

---

## Test Migration

The JS tests in `tests/dataStore.test.js` were converted to TypeScript in `ts/tests/dataStore.test.ts`. Key changes:

**1. Imports** — `require` becomes `import` with explicit type imports:

```js
// JS
const { withTimestamps, pickFields, omitFields, DataStore } = require("../js/dataStore");
```

```ts
// TS
import { withTimestamps, pickFields, omitFields, DataStore, User, ROLES } from "../src/dataStore";
```

**2. Generic type parameters** — all `DataStore` instances are parameterized:

```js
// JS — untyped
const store = new DataStore();
```

```ts
// TS — typed
const store = new DataStore<User>();
```

**3. Typed test data** — test helper returns properly typed objects:

```js
// JS — ad hoc objects
store.add({ name: "Alice", role: "admin" });
```

```ts
// TS — typed via User interface
const makeUser = (overrides: Partial<User> = {}): Omit<User, "id"> => ({
  name: "Alice",
  email: "alice@example.com",
  password: "secret123",
  role: ROLES.ADMIN,
  ...overrides,
});
```

**4. Jest config** — `jest.config.js` uses two projects (`js` and `ts`), with `ts-jest` to transform `.ts` test files.

`npm test` runs both suites (28 tests total: 13 JS + 13 TS + 2 utility tests).

## How to Run

```bash
npm install

# Run all tests (JS + TS, 28 tests)
npm test

# Run JS demo (shows accepted invalid values)
npm run demo:js

# Type-check TS version (zero errors)
npm run typecheck

# Run TS demo (shows typed results)
npm run demo:ts

# Compile TS to JS
npm run build
```

## Key Takeaways

| JS Weakness | TS Fix | Pattern |
|---|---|---|
| `ROLES.SUPERADMIN = "superadmin"` accepted | `as const` makes object deeply readonly | `as const` + derived types |
| `withTimestamps(42)` silently accepted | `T extends object` constraint rejects non-objects | Intersection types |
| `store.find(123)` accepted (wrong arg type) | Overloads restrict argument to `string \| Partial<T>` | Function overloads |
| `pickFields(user, ["nonexistent"])` silently ignored | `K extends keyof T` catches invalid field names | `Pick`/`Omit` utility types |
| `store.items["x"] = "bad"` corrupts state | `private readonly` prevents external access | `Record<K,V>` + access modifiers |
| All storage is `any` | `Record<string, Timestamped<T>>` enforces types | Typed collections |
