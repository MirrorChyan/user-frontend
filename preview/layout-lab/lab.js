const labConfig = window.LAYOUT_LAB || {};
const concepts = labConfig.concepts || {
  plans: { title: "套餐直达", description: "先展示订阅套餐，方便直接比较价格。" },
  apps: { title: "应用优先", description: "先查找接入的应用，再进入订阅。" },
  brand: { title: "极简品牌", description: "用深色排版和示意图展示更新流程。" },
  steps: { title: "分步引导", description: "选择订阅时长后，再确认方案。" },
};
const query = new URLSearchParams(location.search);
const layoutKeys = Object.keys(concepts);
const layoutFile = key => concepts[key].file || `${key}.html`;
const storageKey = labConfig.storageKey || "mc-layout-shortlist";
// 只在读取旧原型书签和浏览器收藏时转换旧编号。
const oldIds = {
  a: "plans",
  b: "apps",
  c: "brand",
  d: "steps",
  a1: "grid",
  a2: "sidebar",
  a3: "details",
};
const conceptKey = id => oldIds[id] ?? id;
const requested = conceptKey(query.get("layout"));
let layout = layoutKeys.includes(requested) ? requested : layoutKeys[0];
let device = query.get("device") === "mobile" ? "mobile" : "desktop";
let comparing = query.get("compare") === "1";
let favorites = [];
try {
  favorites = JSON.parse(localStorage.getItem(storageKey) || "[]");
  favorites = Array.isArray(favorites)
    ? favorites.map(conceptKey).filter(key => layoutKeys.includes(key))
    : [];
} catch {
  /* Local file/private browsing still supports preview. */
}
const area = document.querySelector("#preview-area");
const shortlist = document.querySelector("#shortlist");
function render() {
  document
    .querySelectorAll("[data-layout]")
    .forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.layout === layout))
    );
  document
    .querySelectorAll("[data-device]")
    .forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.device === device))
    );
  document.querySelector("#concept-title").textContent = concepts[layout].title;
  document.querySelector("#concept-description").textContent = concepts[layout].description;
  document.querySelector("#primary-label").textContent = concepts[layout].title;
  document.querySelector("#standalone").href = layoutFile(layout);
  const frame = document.querySelector("#primary-frame");
  const src = `${layoutFile(layout)}?embed=1`;
  if (frame.getAttribute("src") !== src) frame.src = src;
  frame.title = concepts[layout].title + "预览";
  area.classList.toggle("mobile", device === "mobile");
  area.classList.toggle("comparing", comparing);
  document.querySelector(".secondary").hidden = !comparing;
  document.querySelector("#compare-toggle").setAttribute("aria-pressed", String(comparing));
  shortlist.setAttribute("aria-pressed", String(favorites.includes(layout)));
  shortlist.textContent = favorites.includes(layout) ? "★ 已加入候选" : "☆ 加入候选";
  document.querySelector("#saved-note").textContent = favorites.length
    ? `当前候选：${favorites.map(key => concepts[key]?.title || key).join("、")}`
    : "候选保存在当前浏览器";
  const params = new URLSearchParams({ layout, device });
  if (comparing) params.set("compare", "1");
  try {
    history.replaceState(null, "", `${location.pathname}?${params}`);
  } catch {
    /* Some browsers restrict history for file:// previews. */
  }
}
document.querySelectorAll("[data-layout]").forEach(button =>
  button.addEventListener("click", () => {
    layout = button.dataset.layout;
    render();
  })
);
document.querySelectorAll("[data-device]").forEach(button =>
  button.addEventListener("click", () => {
    device = button.dataset.device;
    render();
  })
);
document.querySelector("#compare-toggle").addEventListener("click", () => {
  comparing = !comparing;
  const select = document.querySelector("#compare-select");
  if (comparing && select.value === layout) {
    select.value = layoutKeys.find(key => key !== layout);
    document.querySelector("#secondary-frame").src = `${layoutFile(select.value)}?embed=1`;
  }
  render();
});
document.querySelector("#compare-select").addEventListener("change", event => {
  document.querySelector("#secondary-frame").src = `${layoutFile(event.target.value)}?embed=1`;
});
shortlist.addEventListener("click", () => {
  favorites = favorites.includes(layout)
    ? favorites.filter(item => item !== layout)
    : [...favorites, layout];
  try {
    localStorage.setItem(storageKey, JSON.stringify(favorites));
  } catch {
    /* Selection works for this session. */
  }
  render();
});
render();
