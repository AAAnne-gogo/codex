import { escapeHtml } from "../utils.js";

function checklistLine(item) {
  return `
    <div class="list-item">
      <div class="check-row">
        <input type="checkbox" data-action="toggle-checklist" data-id="${item.id}" ${item.done ? "checked" : ""} />
        <span class="${item.done ? "done" : ""}">${escapeHtml(item.text)}</span>
      </div>
      <div class="item-actions">
        <button type="button" data-action="edit-checklist" data-id="${item.id}">编辑</button>
        <button type="button" class="danger" data-action="delete-checklist" data-id="${item.id}">删除</button>
      </div>
    </div>
  `;
}

function renderSingleList(container, items, emptyText) {
  if (!items.length) {
    container.innerHTML = `<div class="empty">${emptyText}</div>`;
    return;
  }
  container.innerHTML = items.map((item) => checklistLine(item)).join("");
}

export function renderChecklistLists(packingContainer, todoContainer, checklist) {
  const packing = checklist.filter((item) => item.type === "packing");
  const todo = checklist.filter((item) => item.type === "todo");
  renderSingleList(packingContainer, packing, "暂无打包物品。");
  renderSingleList(todoContainer, todo, "暂无待办任务。");
}
