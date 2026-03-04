const { ROLES, withTimestamps, pickFields, DataStore } = require("./dataStore");

const store = new DataStore();

const user = store.add({
  name: "Alice",
  email: "alice@example.com",
  password: "secret123",
  role: ROLES.ADMIN,
});
console.log("Added user:", user.name, "with role:", user.role);

const found = store.find({ role: ROLES.ADMIN });
console.log("Found admins:", found.length);

const summary = pickFields(user, ["id", "name"]);
console.log("User summary:", summary);

console.log("\n--- JS Weaknesses ---");

// 1. Roles object is mutable
ROLES.SUPERADMIN = "superadmin";
console.log("1. Added SUPERADMIN role:", ROLES.SUPERADMIN);

// 2. withTimestamps accepts non-object arguments
const bad = withTimestamps(42);
console.log("2. withTimestamps(42):", bad);

// 3. find accepts numeric argument (neither string nor object)
const result = store.find(123);
console.log("3. store.find(123):", result);

// 4. pickFields silently ignores invalid field names
const picked = pickFields(user, ["nonexistent"]);
console.log("4. pickFields with bad key:", picked);

// 5. Storage is public and corruptible
store.items["x"] = "not an item";
console.log("5. Corrupted store, count:", store.count());
