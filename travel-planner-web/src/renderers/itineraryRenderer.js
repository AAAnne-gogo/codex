import { formatCurrency } from "../utils.js";
import { escapeHtml } from "../utils.js";

function activityLine(dayId, activity, isFirst, isLast) {
  return `
    <div class="list-item">
      <div>
        <strong>${escapeHtml(activity.time || "--:--")} · ${escapeHtml(activity.title)}</strong>
        <div class="item-meta">${escapeHtml(activity.location || "地点未设置")} · ${formatCurrency(activity.cost)}</div>
        <div class="item-meta">${escapeHtml(activity.note || "无备注")}</div>
      </div>
      <div class="item-actions">
        <button type="button" data-action="move-activity-up" data-day-id="${dayId}" data-id="${activity.id}" ${isFirst ? "disabled" : ""}>上移</button>
        <button type="button" data-action="move-activity-down" data-day-id="${dayId}" data-id="${activity.id}" ${isLast ? "disabled" : ""}>下移</button>
        <button type="button" data-action="edit-activity" data-day-id="${dayId}" data-id="${activity.id}">编辑</button>
        <button type="button" class="danger" data-action="delete-activity" data-day-id="${dayId}" data-id="${activity.id}">删除</button>
      </div>
    </div>
  `;
}

export function renderItineraryDaySelect(select, itineraryDays) {
  const selectedValue = select.value;
  select.innerHTML = itineraryDays
    .map((day) => `<option value="${day.id}">${escapeHtml(day.date || day.id)}</option>`)
    .join("");
  if (
    selectedValue &&
    [...select.options].some((option) => option.value === selectedValue)
  ) {
    select.value = selectedValue;
  }
}

export function renderItineraryDays(container, itineraryDays, destinationsById) {
  if (!itineraryDays.length) {
    container.innerHTML =
      '<div class="empty">暂无行程日。请先添加日期，再录入活动安排。</div>';
    return;
  }

  const sortedDays = [...itineraryDays].sort((left, right) =>
    left.date.localeCompare(right.date),
  );

  container.innerHTML = sortedDays
    .map((day) => {
      const destinationText = day.destinationId
        ? destinationsById.get(day.destinationId)?.name || "已删除目的地"
        : "未指定目的地";
      const activities = day.activities.length
        ? day.activities
            .map((activity, index) =>
              activityLine(
                day.id,
                activity,
                index === 0,
                index === day.activities.length - 1,
              ),
            )
            .join("")
        : '<div class="empty">当日暂无活动，使用上方活动表单添加。</div>';

      return `
        <article class="itinerary-day">
          <div class="list-item">
            <div>
              <strong>${escapeHtml(day.date || "未设置日期")}</strong>
              <div class="item-meta">${escapeHtml(destinationText)}</div>
            </div>
            <div class="item-actions">
              <button type="button" data-action="edit-day" data-id="${day.id}">编辑</button>
              <button type="button" class="danger" data-action="delete-day" data-id="${day.id}">删除</button>
            </div>
          </div>
          <div class="itinerary-activities">${activities}</div>
        </article>
      `;
    })
    .join("");
}
