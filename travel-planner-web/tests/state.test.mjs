import test from "node:test";
import assert from "node:assert/strict";

import {
  addActivity,
  addChecklistItem,
  addDestination,
  addItineraryDay,
  createDefaultState,
  moveActivity,
  removeDestination,
  setTripInfo,
  toggleChecklistItem,
  updateActivity,
} from "../src/state.js";

test("setTripInfo updates trip fields safely", () => {
  const initial = createDefaultState();
  const updated = setTripInfo(initial, {
    title: "日本关西之旅",
    totalBudget: 8888.556,
    pace: "休闲",
  });

  assert.equal(updated.trip.title, "日本关西之旅");
  assert.equal(updated.trip.totalBudget, 8888.56);
  assert.equal(updated.trip.pace, "休闲");
  assert.equal(initial.trip.title, "");
});

test("removeDestination unbinds related itinerary day destination", () => {
  let state = createDefaultState();
  state = addDestination(state, {
    id: "dest_1",
    name: "东京",
    country: "日本",
  });
  state = addItineraryDay(state, {
    id: "day_1",
    date: "2026-04-01",
    destinationId: "dest_1",
  });

  const next = removeDestination(state, "dest_1");

  assert.equal(next.destinations.length, 0);
  assert.equal(next.itineraryDays[0].destinationId, "");
});

test("moveActivity swaps activity order and keeps data", () => {
  let state = createDefaultState();
  state = addItineraryDay(state, {
    id: "day_1",
    date: "2026-05-01",
  });
  state = addActivity(state, "day_1", {
    id: "a1",
    title: "早餐",
    cost: 20,
  });
  state = addActivity(state, "day_1", {
    id: "a2",
    title: "博物馆",
    cost: 80,
  });
  state = addActivity(state, "day_1", {
    id: "a3",
    title: "晚餐",
    cost: 120,
  });

  const moved = moveActivity(state, "day_1", "a3", "up");

  assert.deepEqual(
    moved.itineraryDays[0].activities.map((activity) => activity.id),
    ["a1", "a3", "a2"],
  );
});

test("updateActivity rewrites selected activity only", () => {
  let state = createDefaultState();
  state = addItineraryDay(state, { id: "day_1", date: "2026-05-01" });
  state = addActivity(state, "day_1", { id: "a1", title: "旧标题", cost: 100 });
  state = addActivity(state, "day_1", { id: "a2", title: "保留项", cost: 10 });

  const next = updateActivity(state, "day_1", "a1", {
    title: "新标题",
    cost: 150.555,
  });

  assert.equal(next.itineraryDays[0].activities[0].title, "新标题");
  assert.equal(next.itineraryDays[0].activities[0].cost, 150.56);
  assert.equal(next.itineraryDays[0].activities[1].title, "保留项");
});

test("checklist items can be toggled", () => {
  let state = createDefaultState();
  state = addChecklistItem(state, {
    id: "chk_1",
    type: "todo",
    text: "购买保险",
  });

  const toggled = toggleChecklistItem(state, "chk_1");
  assert.equal(toggled.checklist[0].done, true);
});
