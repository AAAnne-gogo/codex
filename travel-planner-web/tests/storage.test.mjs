import test from "node:test";
import assert from "node:assert/strict";

import { createDefaultState, setTripInfo } from "../src/state.js";
import {
  STORAGE_KEY,
  exportState,
  importStateFromJson,
  loadState,
  saveState,
} from "../src/storage.js";

function createStorageMock() {
  const data = new Map();
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

test("saveState + loadState roundtrip", () => {
  const storage = createStorageMock();
  let state = createDefaultState();
  state = setTripInfo(state, {
    title: "台湾环岛",
    totalBudget: 7000,
  });

  const saved = saveState(state, storage);
  const loaded = loadState(storage);

  assert.equal(saved, true);
  assert.equal(loaded.trip.title, "台湾环岛");
  assert.equal(loaded.trip.totalBudget, 7000);
});

test("loadState falls back to default when malformed JSON", () => {
  const storage = createStorageMock();
  storage.setItem(STORAGE_KEY, "{broken-json");

  const loaded = loadState(storage);
  assert.equal(loaded.trip.title, "");
  assert.equal(loaded.destinations.length, 0);
});

test("importStateFromJson throws for invalid payload", () => {
  assert.throws(() => importStateFromJson(""), /文件为空/);
  assert.throws(() => importStateFromJson("not-json"), /有效的 JSON/);
  assert.throws(() => importStateFromJson("123"), /结构不正确/);
});

test("exportState produces parseable JSON", () => {
  const exported = exportState(
    setTripInfo(createDefaultState(), {
      title: "测试导出",
      totalBudget: 3000,
    }),
  );
  const parsed = JSON.parse(exported);
  assert.equal(parsed.trip.title, "测试导出");
  assert.equal(parsed.trip.totalBudget, 3000);
});
