const idCounter = {
  value: 0,
};

export function createId(prefix = "id") {
  idCounter.value += 1;
  return `${prefix}_${Date.now()}_${idCounter.value}`;
}

export function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function toMoney(value) {
  const amount = toNumber(value, 0);
  return Math.max(0, Number(amount.toFixed(2)));
}

export function formatCurrency(value) {
  return `¥${toMoney(value).toFixed(2)}`;
}

export function clone(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}
