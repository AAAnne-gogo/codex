import { APP_VERSION, createDefaultState, normalizeState } from "./state.js";

export const STORAGE_KEY = "travel_planner_state_v1";

function resolveStorage(storageLike) {
  if (storageLike) {
    return storageLike;
  }
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }
  return null;
}

export function saveState(state, storageLike) {
  const storage = resolveStorage(storageLike);
  if (!storage) {
    return false;
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state)));
  return true;
}

export function loadState(storageLike) {
  const storage = resolveStorage(storageLike);
  if (!storage) {
    return createDefaultState();
  }
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) {
    return createDefaultState();
  }

  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function clearState(storageLike) {
  const storage = resolveStorage(storageLike);
  if (!storage) {
    return;
  }
  storage.removeItem(STORAGE_KEY);
}

export function exportState(state) {
  const normalized = normalizeState(state);
  return JSON.stringify(
    {
      ...normalized,
      meta: {
        ...normalized.meta,
        version: APP_VERSION,
      },
    },
    null,
    2,
  );
}

export function importStateFromJson(jsonText) {
  if (!jsonText?.trim()) {
    throw new Error("导入失败：文件为空");
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("导入失败：不是有效的 JSON");
  }

  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("导入失败：JSON 结构不正确");
  }

  return normalizeState(parsed);
}
