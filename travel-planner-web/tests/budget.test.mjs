import test from "node:test";
import assert from "node:assert/strict";

import {
  addActivity,
  addExpense,
  addItineraryDay,
  computeBudgetSummary,
  createDefaultState,
  setTripInfo,
} from "../src/state.js";

test("computeBudgetSummary returns expected totals and categories", () => {
  let state = createDefaultState();
  state = setTripInfo(state, { totalBudget: 5000 });

  state = addExpense(state, {
    date: "2026-06-01",
    category: "交通",
    amount: 300,
  });
  state = addExpense(state, {
    date: "2026-06-02",
    category: "餐饮",
    amount: 120.5,
  });
  state = addExpense(state, {
    date: "2026-06-02",
    category: "其他",
    amount: 49.499,
  });

  state = addItineraryDay(state, { id: "day_1", date: "2026-06-01" });
  state = addActivity(state, "day_1", {
    title: "夜游",
    cost: 99.129,
  });

  const summary = computeBudgetSummary(state);

  assert.equal(summary.totalBudget, 5000);
  assert.equal(summary.totalSpent, 470);
  assert.equal(summary.remaining, 4530);
  assert.equal(summary.plannedActivityCost, 99.13);
  assert.equal(summary.byCategory["交通"], 300);
  assert.equal(summary.byCategory["餐饮"], 120.5);
  assert.equal(summary.byCategory["其他"], 49.5);
  assert.equal(summary.byCategory["住宿"], 0);
});
