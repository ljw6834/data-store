export const ROLES = {
  ADMIN: "admin",
  EDITOR: "editor",
  VIEWER: "viewer",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}

export type Timestamped<T> = T & Timestamps;

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
}

export type PublicUser = Omit<User, "password" | "email">;
export type UserSummary = Pick<User, "id" | "name">;

function createId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function withTimestamps<T extends object>(data: T): Timestamped<T> {
  const now = new Date();
  return { ...data, createdAt: now, updatedAt: now };
}

export function pickFields<T extends object, K extends keyof T>(
  obj: T,
  fields: K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const field of fields) {
    if (field in obj) {
      result[field] = obj[field];
    }
  }
  return result;
}

export function omitFields<T extends object, K extends keyof T>(
  obj: T,
  fields: K[]
): Omit<T, K> {
  const result = {} as Omit<T, K>;
  for (const key of Object.keys(obj) as Array<keyof T>) {
    if (!fields.includes(key as K)) {
      (result as Record<string, unknown>)[key as string] = obj[key];
    }
  }
  return result;
}

export class DataStore<T extends { id: string }> {
  private readonly items: Record<string, Timestamped<T>> = {};

  add(data: T | Omit<T, "id">): Timestamped<T> {
    const id = ("id" in data && (data as T).id) || createId();
    const item = withTimestamps({ ...data, id } as T);
    this.items[id] = item;
    return item;
  }

  findById(id: string): Timestamped<T> | null {
    return this.items[id] || null;
  }

  find(id: string): Timestamped<T> | null;
  find(query: Partial<T>): Timestamped<T>[];
  find(idOrQuery: string | Partial<T>): Timestamped<T> | Timestamped<T>[] | null {
    if (typeof idOrQuery === "string") {
      return this.findById(idOrQuery);
    }
    return Object.values(this.items).filter((item) => {
      return Object.entries(idOrQuery).every(
        ([key, value]) => item[key as keyof Timestamped<T>] === value
      );
    });
  }

  update(id: string, changes: Partial<T>): Timestamped<T> | null {
    const item = this.items[id];
    if (!item) return null;
    const updated = { ...item, ...changes, id, updatedAt: new Date() };
    this.items[id] = updated;
    return updated;
  }

  remove(id: string): boolean {
    if (!this.items[id]) return false;
    delete this.items[id];
    return true;
  }

  listAll(): Timestamped<T>[] {
    return Object.values(this.items);
  }

  count(): number {
    return Object.keys(this.items).length;
  }
}
