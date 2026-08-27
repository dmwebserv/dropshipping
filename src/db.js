import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "data");
const DB_FILE = join(DATA_DIR, "db.json");

const EMPTY = { products: [], variants: [], orders: [], adSpend: [] };

function load() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(DB_FILE)) {
    writeFileSync(DB_FILE, JSON.stringify(EMPTY, null, 2));
    return structuredClone(EMPTY);
  }
  return JSON.parse(readFileSync(DB_FILE, "utf8"));
}

let state = load();

function save() {
  writeFileSync(DB_FILE, JSON.stringify(state, null, 2));
}

export function getAll(collection) {
  return state[collection];
}

export function getById(collection, id) {
  return state[collection].find((row) => row.id === id);
}

export function insert(collection, row) {
  const record = { id: randomUUID(), createdAt: new Date().toISOString(), ...row };
  state[collection].push(record);
  save();
  return record;
}

export function update(collection, id, patch) {
  const row = getById(collection, id);
  if (!row) return null;
  Object.assign(row, patch);
  save();
  return row;
}

export function remove(collection, id) {
  const before = state[collection].length;
  state[collection] = state[collection].filter((row) => row.id !== id);
  save();
  return state[collection].length < before;
}

export function query(collection, predicate) {
  return state[collection].filter(predicate);
}

// Full snapshot for the admin backup/export route — this JSON file is the
// only copy of your data, so make it easy to pull a copy out regularly.
export function dumpAll() {
  return structuredClone(state);
}
