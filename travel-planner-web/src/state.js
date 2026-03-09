import { clone, createId, toMoney } from "./utils.js";

export const APP_VERSION = 1;
export const BUDGET_CATEGORIES = ["交通", "住宿", "餐饮", "门票", "其他"];

function nowIso() {
  return new Date().toISOString();
}

export function createDefaultState() {
  return {
    trip: {
      title: "",
      startDate: "",
      endDate: "",
      totalBudget: 0,
      pace: "平衡",
      notes: "",
    },
    destinations: [],
    itineraryDays: [],
    expenses: [],
    checklist: [],
    meta: {
      version: APP_VERSION,
      updatedAt: nowIso(),
    },
  };
}

function normalizeTrip(raw = {}) {
  return {
    title: String(raw.title ?? "").trim(),
    startDate: String(raw.startDate ?? ""),
    endDate: String(raw.endDate ?? ""),
    totalBudget: toMoney(raw.totalBudget),
    pace: String(raw.pace ?? "平衡") || "平衡",
    notes: String(raw.notes ?? "").trim(),
  };
}

function normalizeDestination(raw = {}) {
  return {
    id: String(raw.id ?? createId("dest")),
    name: String(raw.name ?? "").trim(),
    country: String(raw.country ?? "").trim(),
    startDate: String(raw.startDate ?? ""),
    endDate: String(raw.endDate ?? ""),
    note: String(raw.note ?? "").trim(),
  };
}

function normalizeActivity(raw = {}) {
  return {
    id: String(raw.id ?? createId("act")),
    time: String(raw.time ?? ""),
    title: String(raw.title ?? "").trim(),
    location: String(raw.location ?? "").trim(),
    cost: toMoney(raw.cost),
    note: String(raw.note ?? "").trim(),
  };
}

function normalizeDay(raw = {}) {
  return {
    id: String(raw.id ?? createId("day")),
    date: String(raw.date ?? ""),
    destinationId: String(raw.destinationId ?? ""),
    activities: Array.isArray(raw.activities)
      ? raw.activities.map((activity) => normalizeActivity(activity))
      : [],
  };
}

function normalizeExpense(raw = {}) {
  const category = String(raw.category ?? "其他");
  return {
    id: String(raw.id ?? createId("exp")),
    date: String(raw.date ?? ""),
    category: BUDGET_CATEGORIES.includes(category) ? category : "其他",
    amount: toMoney(raw.amount),
    note: String(raw.note ?? "").trim(),
  };
}

function normalizeChecklist(raw = {}) {
  const type = String(raw.type ?? "packing");
  return {
    id: String(raw.id ?? createId("chk")),
    text: String(raw.text ?? "").trim(),
    done: Boolean(raw.done),
    type: type === "todo" ? "todo" : "packing",
  };
}

function withMeta(nextState) {
  return {
    ...nextState,
    meta: {
      version: APP_VERSION,
      updatedAt: nowIso(),
    },
  };
}

export function normalizeState(raw = {}) {
  const base = createDefaultState();
  const merged = {
    ...base,
    ...clone(raw ?? {}),
  };

  return {
    trip: normalizeTrip(merged.trip),
    destinations: Array.isArray(merged.destinations)
      ? merged.destinations.map((item) => normalizeDestination(item))
      : [],
    itineraryDays: Array.isArray(merged.itineraryDays)
      ? merged.itineraryDays.map((item) => normalizeDay(item))
      : [],
    expenses: Array.isArray(merged.expenses)
      ? merged.expenses.map((item) => normalizeExpense(item))
      : [],
    checklist: Array.isArray(merged.checklist)
      ? merged.checklist.map((item) => normalizeChecklist(item))
      : [],
    meta: {
      version: APP_VERSION,
      updatedAt: String(merged.meta?.updatedAt ?? nowIso()),
    },
  };
}

export function setTripInfo(state, patch) {
  return withMeta({
    ...state,
    trip: normalizeTrip({
      ...state.trip,
      ...patch,
    }),
  });
}

export function addDestination(state, destinationInput) {
  const destination = normalizeDestination(destinationInput);
  return withMeta({
    ...state,
    destinations: [...state.destinations, destination],
  });
}

export function updateDestination(state, destinationId, patch) {
  return withMeta({
    ...state,
    destinations: state.destinations.map((destination) =>
      destination.id === destinationId
        ? normalizeDestination({
            ...destination,
            ...patch,
            id: destination.id,
          })
        : destination,
    ),
  });
}

export function removeDestination(state, destinationId) {
  return withMeta({
    ...state,
    destinations: state.destinations.filter(
      (destination) => destination.id !== destinationId,
    ),
    itineraryDays: state.itineraryDays.map((day) =>
      day.destinationId === destinationId
        ? {
            ...day,
            destinationId: "",
          }
        : day,
    ),
  });
}

export function addItineraryDay(state, dayInput) {
  const day = normalizeDay(dayInput);
  return withMeta({
    ...state,
    itineraryDays: [...state.itineraryDays, day],
  });
}

export function updateItineraryDay(state, dayId, patch) {
  return withMeta({
    ...state,
    itineraryDays: state.itineraryDays.map((day) =>
      day.id === dayId
        ? normalizeDay({
            ...day,
            ...patch,
            id: day.id,
          })
        : day,
    ),
  });
}

export function removeItineraryDay(state, dayId) {
  return withMeta({
    ...state,
    itineraryDays: state.itineraryDays.filter((day) => day.id !== dayId),
  });
}

export function addActivity(state, dayId, activityInput) {
  return withMeta({
    ...state,
    itineraryDays: state.itineraryDays.map((day) =>
      day.id === dayId
        ? {
            ...day,
            activities: [...day.activities, normalizeActivity(activityInput)],
          }
        : day,
    ),
  });
}

export function updateActivity(state, dayId, activityId, patch) {
  return withMeta({
    ...state,
    itineraryDays: state.itineraryDays.map((day) =>
      day.id === dayId
        ? {
            ...day,
            activities: day.activities.map((activity) =>
              activity.id === activityId
                ? normalizeActivity({
                    ...activity,
                    ...patch,
                    id: activity.id,
                  })
                : activity,
            ),
          }
        : day,
    ),
  });
}

export function removeActivity(state, dayId, activityId) {
  return withMeta({
    ...state,
    itineraryDays: state.itineraryDays.map((day) =>
      day.id === dayId
        ? {
            ...day,
            activities: day.activities.filter(
              (activity) => activity.id !== activityId,
            ),
          }
        : day,
    ),
  });
}

export function moveActivity(state, dayId, activityId, direction) {
  return withMeta({
    ...state,
    itineraryDays: state.itineraryDays.map((day) => {
      if (day.id !== dayId) {
        return day;
      }

      const from = day.activities.findIndex(
        (activity) => activity.id === activityId,
      );
      if (from < 0) {
        return day;
      }
      const to = direction === "up" ? from - 1 : from + 1;
      if (to < 0 || to >= day.activities.length) {
        return day;
      }

      const activities = [...day.activities];
      [activities[from], activities[to]] = [activities[to], activities[from]];
      return {
        ...day,
        activities,
      };
    }),
  });
}

export function addExpense(state, expenseInput) {
  const expense = normalizeExpense(expenseInput);
  return withMeta({
    ...state,
    expenses: [...state.expenses, expense],
  });
}

export function updateExpense(state, expenseId, patch) {
  return withMeta({
    ...state,
    expenses: state.expenses.map((expense) =>
      expense.id === expenseId
        ? normalizeExpense({
            ...expense,
            ...patch,
            id: expense.id,
          })
        : expense,
    ),
  });
}

export function removeExpense(state, expenseId) {
  return withMeta({
    ...state,
    expenses: state.expenses.filter((expense) => expense.id !== expenseId),
  });
}

export function addChecklistItem(state, itemInput) {
  return withMeta({
    ...state,
    checklist: [...state.checklist, normalizeChecklist(itemInput)],
  });
}

export function updateChecklistItem(state, itemId, patch) {
  return withMeta({
    ...state,
    checklist: state.checklist.map((item) =>
      item.id === itemId
        ? normalizeChecklist({
            ...item,
            ...patch,
            id: item.id,
          })
        : item,
    ),
  });
}

export function toggleChecklistItem(state, itemId) {
  return withMeta({
    ...state,
    checklist: state.checklist.map((item) =>
      item.id === itemId
        ? {
            ...item,
            done: !item.done,
          }
        : item,
    ),
  });
}

export function removeChecklistItem(state, itemId) {
  return withMeta({
    ...state,
    checklist: state.checklist.filter((item) => item.id !== itemId),
  });
}

export function computeBudgetSummary(state) {
  const totalBudget = toMoney(state.trip.totalBudget);
  const totalSpent = toMoney(
    state.expenses.reduce((sum, expense) => sum + toMoney(expense.amount), 0),
  );
  const plannedActivityCost = toMoney(
    state.itineraryDays.reduce(
      (daySum, day) =>
        daySum +
        day.activities.reduce(
          (activitySum, activity) => activitySum + toMoney(activity.cost),
          0,
        ),
      0,
    ),
  );

  const byCategory = BUDGET_CATEGORIES.reduce((result, category) => {
    const value = toMoney(
      state.expenses
        .filter((expense) => expense.category === category)
        .reduce((sum, expense) => sum + toMoney(expense.amount), 0),
    );
    return {
      ...result,
      [category]: value,
    };
  }, {});

  return {
    totalBudget,
    totalSpent,
    remaining: Number((totalBudget - totalSpent).toFixed(2)),
    plannedActivityCost,
    byCategory,
  };
}
