import test from "node:test";
import assert from "node:assert/strict";

import {
  addActivity,
  addDestination,
  addExpense,
  addItineraryDay,
  createDefaultState,
  setTripInfo,
} from "../src/state.js";
import { exportState, importStateFromJson } from "../src/storage.js";

test("core workflow: trip -> destination -> itinerary -> expense -> export/import", () => {
  let state = createDefaultState();
  state = setTripInfo(state, {
    title: "冲绳夏日旅行",
    startDate: "2026-08-01",
    endDate: "2026-08-05",
    totalBudget: 10000,
    pace: "休闲",
  });

  state = addDestination(state, {
    id: "dest_okinawa",
    name: "那霸",
    country: "日本",
    startDate: "2026-08-01",
    endDate: "2026-08-05",
  });

  state = addItineraryDay(state, {
    id: "day_1",
    date: "2026-08-01",
    destinationId: "dest_okinawa",
  });
  state = addActivity(state, "day_1", {
    title: "国际通逛街",
    time: "18:00",
    cost: 200,
  });
  state = addExpense(state, {
    date: "2026-08-01",
    category: "餐饮",
    amount: 180,
  });

  const exported = exportState(state);
  const restored = importStateFromJson(exported);

  assert.equal(restored.trip.title, "冲绳夏日旅行");
  assert.equal(restored.destinations.length, 1);
  assert.equal(restored.itineraryDays.length, 1);
  assert.equal(restored.itineraryDays[0].activities.length, 1);
  assert.equal(restored.expenses.length, 1);
  assert.equal(restored.expenses[0].amount, 180);
});
