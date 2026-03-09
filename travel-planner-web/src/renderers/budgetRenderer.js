import { formatCurrency, escapeHtml } from "../utils.js";

function expenseLine(expense) {
  return `
    <div class="list-item">
      <div>
        <strong>${escapeHtml(expense.date || "未设置日期")} · ${escapeHtml(expense.category)}</strong>
        <div class="item-meta">${formatCurrency(expense.amount)}</div>
        <div class="item-meta">${escapeHtml(expense.note || "无备注")}</div>
      </div>
      <div class="item-actions">
        <button type="button" data-action="edit-expense" data-id="${expense.id}">编辑</button>
        <button type="button" class="danger" data-action="delete-expense" data-id="${expense.id}">删除</button>
      </div>
    </div>
  `;
}

export function renderBudgetSummary(container, summary) {
  const categoryCards = Object.entries(summary.byCategory)
    .map(
      ([category, amount]) => `
      <div class="budget-card">
        <div class="item-meta">${escapeHtml(category)}</div>
        <div class="budget-value">${formatCurrency(amount)}</div>
      </div>
    `,
    )
    .join("");

  container.innerHTML = `
    <div class="budget-grid">
      <div class="budget-card">
        <div class="item-meta">总预算</div>
        <div class="budget-value">${formatCurrency(summary.totalBudget)}</div>
      </div>
      <div class="budget-card">
        <div class="item-meta">已记录支出</div>
        <div class="budget-value">${formatCurrency(summary.totalSpent)}</div>
      </div>
      <div class="budget-card">
        <div class="item-meta">活动预估成本</div>
        <div class="budget-value">${formatCurrency(summary.plannedActivityCost)}</div>
      </div>
      <div class="budget-card">
        <div class="item-meta">预算剩余</div>
        <div class="budget-value ${summary.remaining >= 0 ? "budget-positive" : "budget-negative"}">${formatCurrency(summary.remaining)}</div>
      </div>
    </div>
    <div class="budget-grid">${categoryCards}</div>
  `;
}

export function renderExpenses(container, expenses) {
  if (!expenses.length) {
    container.innerHTML =
      '<div class="empty">暂无支出记录。添加一条消费，系统将自动汇总预算。</div>';
    return;
  }
  const sorted = [...expenses].sort((left, right) => left.date.localeCompare(right.date));
  container.innerHTML = sorted.map((expense) => expenseLine(expense)).join("");
}
