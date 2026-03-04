import {
  withTimestamps,
  pickFields,
  omitFields,
  DataStore,
  User,
  ROLES,
} from "../src/dataStore";

describe("DataStore", () => {
  let store: DataStore<User>;

  const makeUser = (overrides: Partial<User> = {}): Omit<User, "id"> => ({
    name: "Alice",
    email: "alice@example.com",
    password: "secret123",
    role: ROLES.ADMIN,
    ...overrides,
  });

  beforeEach(() => {
    store = new DataStore<User>();
  });

  test("add generates id and timestamps", () => {
    const item = store.add(makeUser());
    expect(item.id).toBeDefined();
    expect(item.name).toBe("Alice");
    expect(item.createdAt).toBeInstanceOf(Date);
    expect(item.updatedAt).toBeInstanceOf(Date);
  });

  test("findById returns existing item", () => {
    const item = store.add(makeUser({ name: "Bob" }));
    const found = store.findById(item.id);
    expect(found!.name).toBe("Bob");
  });

  test("findById returns null for missing id", () => {
    expect(store.findById("nonexistent")).toBeNull();
  });

  test("find with string delegates to findById", () => {
    const item = store.add(makeUser({ name: "Charlie" }));
    const found = store.find(item.id);
    expect(found!.name).toBe("Charlie");
  });

  test("find with query returns matching items", () => {
    store.add(makeUser({ name: "Alice", role: ROLES.ADMIN }));
    store.add(makeUser({ name: "Bob", role: ROLES.VIEWER }));
    store.add(makeUser({ name: "Charlie", role: ROLES.ADMIN }));
    const admins = store.find({ role: ROLES.ADMIN });
    expect(admins).toHaveLength(2);
  });

  test("update merges changes and updates timestamp", () => {
    const item = store.add(makeUser());
    const originalUpdatedAt = item.updatedAt;
    const updated = store.update(item.id, { name: "Alicia" });
    expect(updated!.name).toBe("Alicia");
    expect(updated!.id).toBe(item.id);
    expect(updated!.updatedAt.getTime()).toBeGreaterThanOrEqual(
      originalUpdatedAt.getTime()
    );
  });

  test("update returns null for missing id", () => {
    expect(store.update("nonexistent", { name: "X" })).toBeNull();
  });

  test("remove returns true for existing item", () => {
    const item = store.add(makeUser());
    expect(store.remove(item.id)).toBe(true);
    expect(store.findById(item.id)).toBeNull();
  });

  test("remove returns false for missing id", () => {
    expect(store.remove("nonexistent")).toBe(false);
  });

  test("listAll returns all items", () => {
    store.add(makeUser({ name: "Alice" }));
    store.add(makeUser({ name: "Bob" }));
    expect(store.listAll()).toHaveLength(2);
  });

  test("count returns number of items", () => {
    expect(store.count()).toBe(0);
    store.add(makeUser({ name: "Alice" }));
    store.add(makeUser({ name: "Bob" }));
    expect(store.count()).toBe(2);
  });
});

describe("withTimestamps", () => {
  test("adds createdAt and updatedAt", () => {
    const result = withTimestamps({ name: "test" });
    expect(result.name).toBe("test");
    expect(result.createdAt).toBeInstanceOf(Date);
    expect(result.updatedAt).toBeInstanceOf(Date);
  });
});

describe("pickFields / omitFields", () => {
  const obj = { a: 1, b: 2, c: 3 };

  test("pickFields picks specified fields", () => {
    expect(pickFields(obj, ["a", "c"])).toEqual({ a: 1, c: 3 });
  });

  test("omitFields omits specified fields", () => {
    expect(omitFields(obj, ["b"])).toEqual({ a: 1, c: 3 });
  });
});
