import {
  addActivity,
  addChecklistItem,
  addDestination,
  addExpense,
  addItineraryDay,
  computeBudgetSummary,
  createDefaultState,
  moveActivity,
  removeActivity,
  removeChecklistItem,
  removeDestination,
  removeExpense,
  removeItineraryDay,
  setTripInfo,
  toggleChecklistItem,
  updateActivity,
  updateChecklistItem,
  updateDestination,
  updateExpense,
  updateItineraryDay,
} from "./state.js";
import {
  clearState,
  exportState,
  importStateFromJson,
  loadState,
  saveState,
} from "./storage.js";
import { toMoney, today } from "./utils.js";
import {
  renderBudgetSummary,
  renderChecklistLists,
  renderDestinationSelect,
  renderDestinations,
  renderExpenses,
  renderItineraryDaySelect,
  renderItineraryDays,
  syncTripForm,
} from "./renderers/index.js";
import { clearEditField, fillForm, formToObject, resetForm } from "./handlers/index.js";

const elements = {
  tripForm: document.querySelector("#trip-form"),
  destinationForm: document.querySelector("#destination-form"),
  dayForm: document.querySelector("#itinerary-day-form"),
  activityForm: document.querySelector("#activity-form"),
  expenseForm: document.querySelector("#expense-form"),
  checklistForm: document.querySelector("#checklist-form"),
  destinationsList: document.querySelector("#destinations-list"),
  itineraryDaysList: document.querySelector("#itinerary-days-list"),
  budgetSummary: document.querySelector("#budget-summary"),
  expenseList: document.querySelector("#expense-list"),
  packingList: document.querySelector("#packing-list"),
  todoList: document.querySelector("#todo-list"),
  statusMessage: document.querySelector("#status-message"),
  exportButton: document.querySelector("#export-button"),
  importButton: document.querySelector("#import-button"),
  importInput: document.querySelector("#import-file-input"),
  resetButton: document.querySelector("#reset-button"),
  cancelDestinationEdit: document.querySelector("#cancel-destination-edit"),
  cancelDayEdit: document.querySelector("#cancel-day-edit"),
  cancelActivityEdit: document.querySelector("#cancel-activity-edit"),
  cancelExpenseEdit: document.querySelector("#cancel-expense-edit"),
  cancelChecklistEdit: document.querySelector("#cancel-checklist-edit"),
};

let state = loadState();

function notify(message, level = "success") {
  elements.statusMessage.textContent = message;
  elements.statusMessage.className = `status-message ${level}`;
}

function updateState(updater, successMessage) {
  const next =
    typeof updater === "function"
      ? updater(state)
      : updater;
  state = next;
  saveState(state);
  render();
  if (successMessage) {
    notify(successMessage, "success");
  }
}

function findDay(dayId) {
  return state.itineraryDays.find((day) => day.id === dayId);
}

function findActivity(dayId, activityId) {
  return findDay(dayId)?.activities.find((activity) => activity.id === activityId);
}

function render() {
  syncTripForm(elements.tripForm, state.trip);
  renderDestinations(elements.destinationsList, state.destinations);
  renderDestinationSelect(
    elements.dayForm.elements.destinationId,
    state.destinations,
    true,
  );
  renderItineraryDaySelect(elements.activityForm.elements.dayId, state.itineraryDays);

  const destinationsById = new Map(
    state.destinations.map((destination) => [destination.id, destination]),
  );
  renderItineraryDays(
    elements.itineraryDaysList,
    state.itineraryDays,
    destinationsById,
  );

  renderBudgetSummary(elements.budgetSummary, computeBudgetSummary(state));
  renderExpenses(elements.expenseList, state.expenses);
  renderChecklistLists(elements.packingList, elements.todoList, state.checklist);
}

function bindTripForm() {
  elements.tripForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = formToObject(elements.tripForm);
    updateState(
      (current) =>
        setTripInfo(current, {
          ...formData,
          totalBudget: toMoney(formData.totalBudget),
        }),
      "旅行基本信息已保存。",
    );
  });
}

function bindDestinationForm() {
  elements.destinationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = formToObject(elements.destinationForm);
    if (!formData.name || !formData.country) {
      notify("城市和国家不能为空。", "error");
      return;
    }

    const destinationId = formData.destinationId;
    updateState(
      (current) =>
        destinationId
          ? updateDestination(current, destinationId, formData)
          : addDestination(current, formData),
      destinationId ? "目的地已更新。" : "目的地已添加。",
    );
    resetForm(elements.destinationForm, "destinationId");
  });

  elements.cancelDestinationEdit.addEventListener("click", () => {
    resetForm(elements.destinationForm, "destinationId");
  });
}

function bindDayAndActivityForms() {
  elements.dayForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = formToObject(elements.dayForm);
    if (!formData.date) {
      notify("行程日日期不能为空。", "error");
      return;
    }
    const dayId = formData.dayId;
    updateState(
      (current) =>
        dayId
          ? updateItineraryDay(current, dayId, formData)
          : addItineraryDay(current, formData),
      dayId ? "行程日已更新。" : "行程日已添加。",
    );
    resetForm(elements.dayForm, "dayId");
  });

  elements.cancelDayEdit.addEventListener("click", () => {
    resetForm(elements.dayForm, "dayId");
  });

  elements.activityForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = formToObject(elements.activityForm);
    if (!formData.dayId) {
      notify("请先创建行程日，再添加活动。", "error");
      return;
    }
    if (!formData.title) {
      notify("活动名称不能为空。", "error");
      return;
    }

    const activityId = formData.activityId;
    updateState(
      (current) =>
        activityId
          ? updateActivity(current, formData.dayId, activityId, formData)
          : addActivity(current, formData.dayId, formData),
      activityId ? "活动已更新。" : "活动已添加。",
    );
    resetForm(elements.activityForm, "activityId");
  });

  elements.cancelActivityEdit.addEventListener("click", () => {
    resetForm(elements.activityForm, "activityId");
  });
}

function bindExpenseForm() {
  elements.expenseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = formToObject(elements.expenseForm);
    if (!formData.date || !formData.category) {
      notify("支出日期和分类不能为空。", "error");
      return;
    }

    const expenseId = formData.expenseId;
    updateState(
      (current) =>
        expenseId
          ? updateExpense(current, expenseId, formData)
          : addExpense(current, formData),
      expenseId ? "支出记录已更新。" : "支出记录已添加。",
    );
    resetForm(elements.expenseForm, "expenseId");
    elements.expenseForm.elements.date.value = today();
  });

  elements.cancelExpenseEdit.addEventListener("click", () => {
    resetForm(elements.expenseForm, "expenseId");
    elements.expenseForm.elements.date.value = today();
  });
}

function bindChecklistForm() {
  elements.checklistForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = formToObject(elements.checklistForm);
    if (!formData.text) {
      notify("清单内容不能为空。", "error");
      return;
    }
    const itemId = formData.itemId;
    updateState(
      (current) =>
        itemId
          ? updateChecklistItem(current, itemId, formData)
          : addChecklistItem(current, formData),
      itemId ? "清单项已更新。" : "清单项已添加。",
    );
    resetForm(elements.checklistForm, "itemId");
  });

  elements.cancelChecklistEdit.addEventListener("click", () => {
    resetForm(elements.checklistForm, "itemId");
  });
}

function bindActionLists() {
  document.body.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) {
      return;
    }

    const { action, id, dayId } = actionButton.dataset;

    if (action === "edit-destination") {
      const destination = state.destinations.find((item) => item.id === id);
      if (!destination) {
        return;
      }
      fillForm(elements.destinationForm, {
        destinationId: destination.id,
        name: destination.name,
        country: destination.country,
        startDate: destination.startDate,
        endDate: destination.endDate,
        note: destination.note,
      });
      notify("已载入目的地编辑内容。");
      return;
    }

    if (action === "delete-destination") {
      if (!confirm("确认删除该目的地？关联行程日将变为“未指定目的地”。")) {
        return;
      }
      updateState(
        (current) => removeDestination(current, id),
        "目的地已删除。",
      );
      return;
    }

    if (action === "edit-day") {
      const day = findDay(id);
      if (!day) {
        return;
      }
      fillForm(elements.dayForm, {
        dayId: day.id,
        date: day.date,
        destinationId: day.destinationId,
      });
      notify("已载入行程日编辑内容。");
      return;
    }

    if (action === "delete-day") {
      if (!confirm("确认删除该行程日及其全部活动？")) {
        return;
      }
      updateState((current) => removeItineraryDay(current, id), "行程日已删除。");
      return;
    }

    if (action === "edit-activity") {
      const activity = findActivity(dayId, id);
      if (!activity) {
        return;
      }
      fillForm(elements.activityForm, {
        activityId: activity.id,
        dayId,
        time: activity.time,
        title: activity.title,
        location: activity.location,
        cost: activity.cost,
        note: activity.note,
      });
      notify("已载入活动编辑内容。");
      return;
    }

    if (action === "delete-activity") {
      updateState(
        (current) => removeActivity(current, dayId, id),
        "活动已删除。",
      );
      return;
    }

    if (action === "move-activity-up" || action === "move-activity-down") {
      updateState(
        (current) =>
          moveActivity(
            current,
            dayId,
            id,
            action.endsWith("up") ? "up" : "down",
          ),
        "活动顺序已更新。",
      );
      return;
    }

    if (action === "edit-expense") {
      const expense = state.expenses.find((item) => item.id === id);
      if (!expense) {
        return;
      }
      fillForm(elements.expenseForm, {
        expenseId: expense.id,
        date: expense.date,
        category: expense.category,
        amount: expense.amount,
        note: expense.note,
      });
      notify("已载入支出编辑内容。");
      return;
    }

    if (action === "delete-expense") {
      updateState((current) => removeExpense(current, id), "支出记录已删除。");
      return;
    }

    if (action === "toggle-checklist") {
      updateState(
        (current) => toggleChecklistItem(current, id),
        "清单状态已切换。",
      );
      return;
    }

    if (action === "edit-checklist") {
      const item = state.checklist.find((entry) => entry.id === id);
      if (!item) {
        return;
      }
      fillForm(elements.checklistForm, {
        itemId: item.id,
        type: item.type,
        text: item.text,
      });
      notify("已载入清单编辑内容。");
      return;
    }

    if (action === "delete-checklist") {
      updateState((current) => removeChecklistItem(current, id), "清单项已删除。");
    }
  });
}

function bindImportExport() {
  elements.exportButton.addEventListener("click", () => {
    const blob = new Blob([exportState(state)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "travel-plan-backup.json";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify("数据导出成功。");
  });

  elements.importButton.addEventListener("click", () => {
    elements.importInput.click();
  });

  elements.importInput.addEventListener("change", async (event) => {
    const [file] = event.target.files ?? [];
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      updateState(importStateFromJson(text), "导入成功，数据已恢复。");
    } catch (error) {
      notify(error.message || "导入失败。", "error");
    } finally {
      event.target.value = "";
    }
  });

  elements.resetButton.addEventListener("click", () => {
    if (!confirm("确认清空所有旅行数据？此操作不可撤销。")) {
      return;
    }
    clearState();
    updateState(createDefaultState(), "已重置为默认状态。");
    clearEditField(elements.destinationForm, "destinationId");
    clearEditField(elements.dayForm, "dayId");
    clearEditField(elements.activityForm, "activityId");
    clearEditField(elements.expenseForm, "expenseId");
    clearEditField(elements.checklistForm, "itemId");
    elements.expenseForm.elements.date.value = today();
  });
}

function applyInitialDefaults() {
  if (!elements.expenseForm.elements.date.value) {
    elements.expenseForm.elements.date.value = today();
  }
}

function boot() {
  render();
  bindTripForm();
  bindDestinationForm();
  bindDayAndActivityForms();
  bindExpenseForm();
  bindChecklistForm();
  bindActionLists();
  bindImportExport();
  applyInitialDefaults();
}

boot();
