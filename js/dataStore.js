const ROLES = {
  ADMIN: "admin",
  EDITOR: "editor",
  VIEWER: "viewer",
};

function createId() {
  return Math.random().toString(36).slice(2, 10);
}

function withTimestamps(data) {
  const now = new Date();
  return { ...data, createdAt: now, updatedAt: now };
}

function pickFields(obj, fields) {
  const result = {};
  for (const field of fields) {
    if (field in obj) {
      result[field] = obj[field];
    }
  }
  return result;
}

function omitFields(obj, fields) {
  const result = {};
  for (const key of Object.keys(obj)) {
    if (!fields.includes(key)) {
      result[key] = obj[key];
    }
  }
  return result;
}

class DataStore {
  constructor() {
    this.items = {};
  }

  add(data) {
    const id = data.id || createId();
    const item = withTimestamps({ ...data, id });
    this.items[id] = item;
    return item;
  }

  findById(id) {
    return this.items[id] || null;
  }

  find(idOrQuery) {
    if (typeof idOrQuery === "string") {
      return this.findById(idOrQuery);
    }
    return Object.values(this.items).filter((item) => {
      return Object.entries(idOrQuery).every(
        ([key, value]) => item[key] === value
      );
    });
  }

  update(id, changes) {
    const item = this.items[id];
    if (!item) return null;
    const updated = { ...item, ...changes, id, updatedAt: new Date() };
    this.items[id] = updated;
    return updated;
  }

  remove(id) {
    if (!this.items[id]) return false;
    delete this.items[id];
    return true;
  }

  listAll() {
    return Object.values(this.items);
  }

  count() {
    return Object.keys(this.items).length;
  }
}

module.exports = { ROLES, createId, withTimestamps, pickFields, omitFields, DataStore };
