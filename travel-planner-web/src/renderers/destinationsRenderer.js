import { escapeHtml } from "../utils.js";

function destinationLine(destination) {
  const dateRange = [destination.startDate, destination.endDate]
    .filter(Boolean)
    .join(" → ");
  const note = destination.note ? ` · ${escapeHtml(destination.note)}` : "";

  return `
    <div class="list-item">
      <div>
        <strong>${escapeHtml(destination.name)}</strong>
        <div class="item-meta">${escapeHtml(destination.country)}</div>
        <div class="item-meta">${escapeHtml(dateRange || "未设置日期")}${note}</div>
      </div>
      <div class="item-actions">
        <button type="button" data-action="edit-destination" data-id="${destination.id}">编辑</button>
        <button type="button" class="danger" data-action="delete-destination" data-id="${destination.id}">删除</button>
      </div>
    </div>
  `;
}

export function renderDestinations(container, destinations) {
  if (!destinations.length) {
    container.innerHTML =
      '<div class="empty">暂无目的地，请先新增一条城市计划。</div>';
    return;
  }

  container.innerHTML = destinations.map((item) => destinationLine(item)).join("");
}

export function renderDestinationSelect(select, destinations, includeBlank = true) {
  const selectedValue = select.value;
  const options = destinations
    .map(
      (destination) =>
        `<option value="${destination.id}">${escapeHtml(destination.name)} · ${escapeHtml(destination.country)}</option>`,
    )
    .join("");

  select.innerHTML = `${includeBlank ? '<option value="">未指定</option>' : ""}${options}`;

  if (
    selectedValue &&
    [...select.options].some((option) => option.value === selectedValue)
  ) {
    select.value = selectedValue;
  }
}
