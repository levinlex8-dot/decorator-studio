"use strict";

const families = [
  { id: "evergreen", name: "Хвоя", material: "Хвойная основа", rate: 135, colors: [["Хвоя и золото", "#536047"], ["Иней и серебро", "#c5c6bf"]] },
  { id: "floral", name: "Гортензии", material: "Цветочные модули", rate: 265, colors: [["Пудра и молочный", "#e7b5b4"], ["Роза и сирень", "#ad537a"]] },
  { id: "blossom", name: "Сакура", material: "Цветущие ветви", rate: 310, colors: [["Нежно-розовый", "#edbcce"], ["Коралл и фуксия", "#d95770"]] },
  { id: "lights", name: "Гирлянды", material: "Уличные LED-гирлянды", rate: 86, colors: [["Тёплый янтарь", "#dca64f"], ["Ледяной белый", "#aec6d9"]] },
  { id: "trees", name: "Ёлочки", material: "Ёлочки и хвойные модули", rate: 182, colors: [["Красный и хвоя", "#914347"], ["Снег и шампань", "#ded4b2"]] },
];

const accents = [
  { name: "Лаконично", line: "", count: 0, rate: 0 },
  { name: "Солнце и месяц", line: "Солнце и месяц", count: 1, rate: 210 },
  { name: "Звёзды", line: "Декоративные звёзды", count: 4, rate: 39 },
  { name: "Ленты и бант", line: "Ленты и бант", count: 1, rate: 150 },
  { name: "Двойная луна", line: "Два месяца и солнечные акценты", count: 1, rate: 360 },
];

const surfaces = {
  entry: { name: "Входная группа", length: (w, h) => w + 2 * h },
  window: { name: "Витрина", length: (w, h) => w + h },
  photo: { name: "Фотозона", length: (w, h) => w + 2 * h },
};

const presets = families.flatMap((family) => accents.flatMap((accent, index) =>
  family.colors.map(([palette, swatch], color) => ({
    id: family.id + "-" + index + "-" + color, family, accent, palette, swatch, color, index,
    title: index === 0 ? family.name + " · лаконично" : family.name + " · " + accent.name.toLowerCase(),
    image: "assets/" + family.id + "-" + index + "-" + color + ".jpg",
  }))
));

const $ = (id) => document.getElementById(id);
const form = $("config-form");
const price = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
const money = (n) => price.format(n) + " BYN";
const round10 = (n) => Math.round(n / 10) * 10;

const state = { family: "floral", accent: 0, color: 0, filter: "all", shown: 9, estimate: null };

function selected() {
  const id = state.family + "-" + state.accent + "-" + state.color;
  return presets.find((p) => p.id === id);
}

function option(label, value, pressed, swatch) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice";
  button.setAttribute("aria-pressed", String(pressed));
  button.dataset.value = value;
  if (swatch) {
    const dot = document.createElement("span");
    dot.className = "swatch";
    dot.style.backgroundColor = swatch;
    dot.setAttribute("aria-hidden", "true");
    button.append(dot);
  }
  button.append(document.createTextNode(label));
  return button;
}

function renderControls() {
  $("families").replaceChildren(...families.map(f => option(f.name, f.id, state.family === f.id)));
  $("palettes").replaceChildren(...selected().family.colors.map(([name, swatch], i) => option(name, i, state.color === i, swatch)));
  $("accents").replaceChildren(...accents.map((a, i) => option(a.name, i, state.accent === i)));
}

function renderPreview(preset) {
  $("preview-image").src = preset.image;
  $("preview-image").alt = preset.title + ", палитра «" + preset.palette + "»";
  $("preview-title").textContent = preset.title;
  $("preview-subtitle").textContent = preset.palette;
  $("preview-counter").textContent = "Эскиз " + (presets.indexOf(preset) + 1) + " / " + presets.length;
  $("sketch-download").href = preset.image;
  $("sketch-download").download = "Эскиз — " + preset.title + ".jpg";
}

function dirty() {
  state.estimate = null;
  $("estimate").hidden = true;
  $("config-status").textContent = "Параметры изменились. Соберите эскиз или смету.";
}

function watchChoices(container, update) {
  container.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-value]");
    if (!button) return;
    update(button.dataset.value);
    dirty();
    renderControls();
    const matching = [...container.children].find(child => child.dataset.value === button.dataset.value);
    matching?.focus({ preventScroll: true });
  });
}

watchChoices($("families"), value => { state.family = value; state.color = 0; });
watchChoices($("palettes"), value => { state.color = Number(value); });
watchChoices($("accents"), value => { state.accent = Number(value); });
form.addEventListener("input", dirty);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  renderPreview(selected());
  $("config-status").textContent = "Готовый эскиз выбран из каталога.";
});

function getConfiguration() {
  if (!form.reportValidity()) return null;
  return {
    preset: selected(),
    width: $("width").valueAsNumber,
    height: $("height").valueAsNumber,
    surface: surfaces[$("surface").value],
    installation: $("installation").checked,
    delivery: $("delivery").checked,
  };
}

function calculate(config) {
  const { preset, width, height, surface, installation, delivery } = config;
  const length = Math.round(surface.length(width, height) * 10) / 10;
  const paletteFactor = preset.color === 1 ? 1.08 : 1;
  const rows = [
    { name: preset.family.material, detail: decimal.format(length) + " пог. м по схеме", cost: round10(length * preset.family.rate * paletteFactor) },
    { name: "Сборка и крепёж", detail: "Подготовка композиции к установке", cost: round10(145 + length * 21) },
  ];
  if (preset.accent.count) rows.push({ name: preset.accent.line, detail: preset.accent.count > 1 ? preset.accent.count + " шт." : "Комплект", cost: preset.accent.count * preset.accent.rate });
  if (installation) rows.push({ name: "Монтаж", detail: "Одна установка на объекте", cost: round10(170 + length * 23) });
  if (delivery) rows.push({ name: "Доставка", detail: "Одна поездка по городу", cost: 90 });
  return { ...config, rows, total: rows.reduce((sum, item) => sum + item.cost, 0) };
}

function estimateLabel(data) {
  return data.surface.name + " · " + decimal.format(data.width) + " × " + decimal.format(data.height) + " м";
}

function showEstimate() {
  const config = getConfiguration();
  if (!config) return;
  const data = state.estimate = calculate(config);
  renderPreview(data.preset);
  $("estimate-total").textContent = money(data.total);
  $("estimate-context").textContent = data.preset.title + " · " + data.preset.palette + " · " + estimateLabel(data);
  const items = data.rows.map((item) => {
    const div = document.createElement("div");
    const title = document.createElement("dt");
    title.textContent = item.name;
    const note = document.createElement("small");
    note.textContent = item.detail;
    title.append(note);
    const value = document.createElement("dd");
    value.textContent = money(item.cost);
    div.append(title, value);
    return div;
  });
  $("estimate-lines").replaceChildren(...items);
  $("estimate").hidden = false;
  $("config-status").textContent = "Смета собрана.";
  $("estimate").scrollIntoView({ block: "nearest" });
}

$("estimate-button").addEventListener("click", showEstimate);

function renderCatalog() {
  const list = state.filter === "all" ? presets : presets.filter(p => p.family.id === state.filter);
  // Start with one composition per material and then show the remaining variants.
  const sorted = state.filter === "all" ? [...list].sort((a, b) => a.index - b.index || a.color - b.color) : list;
  const buttons = [["Все", "all"], ...families.map(f => [f.name, f.id])].map(([label, id]) => option(label, id, state.filter === id));
  $("catalog-filters").replaceChildren(...buttons);
  $("catalog-count").textContent = "Показано " + Math.min(state.shown, list.length) + " из " + list.length;
  $("gallery").replaceChildren(...sorted.slice(0, state.shown).map(p => {
    const button = document.createElement("button");
    button.className = "card";
    button.type = "button";
    button.dataset.id = p.id;

    const image = new Image(510, 310);
    image.src = p.image;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    const body = document.createElement("span");
    body.className = "card-body";
    const palette = document.createElement("small");
    palette.textContent = p.palette;
    const title = document.createElement("strong");
    title.textContent = p.title;
    const action = document.createElement("span");
    action.textContent = "Выбрать эскиз ↗";
    body.append(palette, title, action);
    button.append(image, body);
    return button;
  }));
  $("show-more").hidden = state.shown >= list.length;
}

$("catalog-filters").addEventListener("click", event => {
  const button = event.target.closest("button[data-value]");
  if (!button) return;
  state.filter = button.dataset.value;
  state.shown = 9;
  renderCatalog();
  [...$("catalog-filters").children].find(child => child.dataset.value === state.filter)?.focus({ preventScroll: true });
});
$("show-more").addEventListener("click", () => { state.shown += 9; renderCatalog(); });
$("gallery").addEventListener("click", event => {
  const button = event.target.closest("button[data-id]");
  if (!button) return;
  const preset = presets.find(p => p.id === button.dataset.id);
  if (!preset) return;
  Object.assign(state, { family: preset.family.id, accent: preset.index, color: preset.color });
  dirty();
  renderControls();
  renderPreview(preset);
  $("config-status").textContent = "Эскиз выбран. Вы можете изменить размеры и собрать смету.";
  location.hash = "builder";
});

function download(filename, contents, type) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function csvCell(value) { return '"' + String(value).replaceAll('"', '""') + '"'; }
$("csv").addEventListener("click", () => {
  const data = state.estimate;
  if (!data) return;
  const rows = [
    ["Декоратор", "Предварительная смета"], ["Эскиз", data.preset.title], ["Палитра", data.preset.palette],
    ["Размеры", estimateLabel(data)], ["Позиция", "Объём / пояснение", "Сумма, BYN"],
    ...data.rows.map(item => [item.name, item.detail, item.cost]), ["Итого", "", data.total],
    ["Примечание", "Демонстрационные ставки. Цена уточняется после обмера."],
  ];
  download("Декоратор — смета.csv", "\ufeff" + rows.map(row => row.map(csvCell).join(";")).join("\r\n"), "text/csv;charset=utf-8");
});
$("print").addEventListener("click", () => window.print());
$("order").addEventListener("click", () => {
  if (!state.estimate) return;
  $("order-status").textContent = "";
  $("order-dialog").showModal();
});
function orderText() {
  const data = state.estimate;
  if (!data) return "";
  const lines = [
    "Заявка на оформление",
    "Эскиз: " + data.preset.title + " / " + data.preset.palette,
    "Зона и размеры: " + estimateLabel(data),
    "Состав: " + data.rows.map(item => item.name).join(", "),
    "Предварительная смета: " + money(data.total),
  ];
  const note = $("order-note").value.trim();
  if (note) lines.push("Примечание: " + note);
  return lines.join("\n");
}
$("copy-order").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(orderText());
    $("order-status").textContent = "Заявка скопирована.";
  } catch {
    $("order-status").textContent = "Буфер недоступен. Используйте кнопку «Скачать TXT».";
  }
});
$("save-order").addEventListener("click", () => download("Декоратор — заявка.txt", orderText(), "text/plain;charset=utf-8"));

renderControls();
renderPreview(selected());
renderCatalog();
