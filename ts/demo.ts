import {
  ROLES,
  withTimestamps,
  pickFields,
  DataStore,
  User,
  PublicUser,
  UserSummary,
} from "./src/dataStore";

const store = new DataStore<User>();

const user = store.add({
  name: "Alice",
  email: "alice@example.com",
  password: "secret123",
  role: ROLES.ADMIN,
});
console.log("Added user:", user.name, "with role:", user.role);

// Overload 1: find(string) returns single item or null
const byId: ReturnType<typeof store.findById> = store.find(user.id);
console.log("Found by id:", byId?.name);

// Overload 2: find(query) returns array
const admins: Array<ReturnType<typeof store.findById>> = store.find({
  role: ROLES.ADMIN,
});
console.log("Found admins:", admins.length);

// Pick — compiler knows result has only id and name
const summary: UserSummary = pickFields(user, ["id", "name"]);
console.log("User summary:", summary);

// Omit — compiler knows result excludes password and email
const publicUser: PublicUser = pickFields(user, ["id", "name", "role"]);
console.log("Public user:", publicUser);

const timestamped = withTimestamps({ message: "hello" });
console.log("Timestamped:", timestamped.message, timestamped.createdAt);

console.log("\n--- TS Compile Errors (uncomment to see) ---");

// 1. ROLES is readonly — cannot add new properties
// ROLES.SUPERADMIN = "superadmin";
// Error: Cannot assign to 'SUPERADMIN' because it is a read-only property

// 2. withTimestamps requires an object argument
// withTimestamps(42);
// Error: Argument of type 'number' is not assignable to parameter of type 'object'

// 3. find overloads only accept string or Partial<T>
// store.find(123);
// Error: No overload matches this call

// 4. pickFields enforces valid field names
// pickFields(user, ["nonexistent"]);
// Error: Type '"nonexistent"' is not assignable to type 'keyof User'

// 5. items is private — cannot access from outside the class
// store.items["x"] = {} as any;
// Error: Property 'items' is private and only accessible within class 'DataStore'
