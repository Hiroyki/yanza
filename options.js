"use strict";

const $ = (id) => document.getElementById(id);
const DEFAULT = {
  enabled: true,
  useAds: true,
  useTrackers: true,
  usePaths: true,
  paused: [],
  hidden: {},
  customDomains: [],
  customSelectors: [],
  total: 0
};

let toastTimer = 0;
function toast(text, bad) {
  const t = $("toast");
  t.textContent = text;
  t.classList.toggle("bad", !!bad);
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

function shake(input) {
  input.classList.remove("shake");
  void input.offsetWidth;
  input.classList.add("shake");
  input.addEventListener("animationend", () => input.classList.remove("shake"), { once: true });
  input.addEventListener("input", () => input.classList.remove("shake"), { once: true });
  input.focus();
}

/* Imported files are a common source of wrong types (a string where a list
 * belongs). The page normalises before drawing, so a bad file shows sane counts
 * instead of one row per letter. */
const asList = (v) =>
  Array.isArray(v)
    ? v
    : typeof v === "string" && v.trim()
      ? [v.trim()]
      : [];
const strList = (v) =>
  asList(v).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim());
/* Only real hostnames are worth keeping; "oops" in a hand-edited file is not a
 * site and would show up as a phantom paused entry. */
const hostList = (v) =>
  [...new Set(strList(v).filter((h) => h.includes(".") && /^[a-z0-9._-]+$/i.test(h)))];
const objMap = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

function sanitize(raw) {
  const s = raw && typeof raw === "object" ? raw : {};
  const hidden = {};
  for (const [k, v] of Object.entries(objMap(s.hidden))) {
    const list = strList(v);
    if (list.length) hidden[k] = list;
  }
  return {
    enabled: s.enabled !== false,
    useAds: s.useAds !== false,
    useTrackers: s.useTrackers !== false,
    usePaths: s.usePaths !== false,
    paused: hostList(s.paused),
    hidden,
    customDomains: hostList(s.customDomains),
    customSelectors: strList(s.customSelectors),
    total: Number.isFinite(s.total) && s.total >= 0 ? s.total : 0
  };
}

async function load() {
  const s = sanitize(await chrome.storage.local.get(DEFAULT));
  for (const id of ["enabled", "useAds", "useTrackers", "usePaths"]) $(id).checked = !!s[id];
  document.body.classList.toggle("is-off", !s.enabled);
  $("masterSub").textContent = s.enabled
    ? "On for every site except the ones you pause."
    : "Off everywhere. Ads and trackers load normally.";
  $("total").textContent = (s.total || 0).toLocaleString();
  $("pausedCount").textContent = s.paused.length;
  const siteRules = Object.values(s.hidden || {}).reduce((n, l) => n + (l?.length || 0), 0);
  $("ruleCount").textContent = s.customDomains.length + s.customSelectors.length + siteRules;
  renderList("pausedList", s.paused, "paused");
  renderList("domainList", s.customDomains, "customDomains");
  renderList("selectorList", s.customSelectors, "customSelectors");
  $("pausedEmpty").hidden = s.paused.length > 0;
}

const X_ICON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function renderList(id, items, key) {
  const ul = $(id);
  ul.textContent = "";
  for (const item of items) {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = item;
    span.title = item;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "remove";
    b.innerHTML = X_ICON;
    b.title = "Remove";
    b.setAttribute("aria-label", "Remove " + item);
    b.addEventListener("click", async () => {
      const s = await chrome.storage.local.get({ [key]: [] });
      await chrome.storage.local.set({ [key]: s[key].filter((x) => x !== item) });
      await load();
      toast("Removed " + item);
    });
    li.append(span, b);
    ul.append(li);
  }
}

for (const id of ["enabled", "useAds", "useTrackers", "usePaths"]) {
  $(id).addEventListener("change", async () => {
    await chrome.storage.local.set({ [id]: $(id).checked });
    await load();
    toast("Saved. Reload open tabs to apply.");
  });
}

async function addTo(key, value, input) {
  const v = value.trim();
  if (!v) return shake(input);
  const s = await chrome.storage.local.get({ [key]: [] });
  if (s[key].includes(v)) {
    shake(input);
    return toast("Already on the list.", true);
  }
  await chrome.storage.local.set({ [key]: [...s[key], v] });
  input.value = "";
  await load();
  toast("Added " + v);
}

$("domainForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("domain");
  const v = input.value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
  if (v && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v)) {
    shake(input);
    return toast("Enter a domain like ads.example.com", true);
  }
  addTo("customDomains", v, input);
});

$("selectorForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("selector");
  const sel = input.value.trim();
  if (sel) {
    try {
      document.querySelector(sel);
    } catch (_) {
      shake(input);
      return toast("That isn't a valid CSS selector.", true);
    }
  }
  addTo("customSelectors", sel, input);
});

$("export").addEventListener("click", async () => {
  const data = await chrome.storage.local.get(DEFAULT);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "yanza-settings.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Settings exported.");
});

$("importBtn").addEventListener("click", () => $("file").click());

/* Import filters each field before saving: a good file must not be able to
 * store shapes that break the worker, and a partly bad file saves what works. */
$("file").addEventListener("change", async () => {
  const f = $("file").files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("not an object");
    const clean = {};
    for (const k of Object.keys(DEFAULT)) if (k in data) clean[k] = data[k];
    const fixed = sanitize({ ...DEFAULT, ...clean });
    await chrome.storage.local.set(fixed);
    await load();
    toast("Settings imported.");
  } catch (_) {
    toast("That file isn't valid JSON.", true);
  }
  $("file").value = "";
});

/* Reset asks once: first click arms the button, second click within 3s resets. */
let armed = 0;
$("reset").addEventListener("click", async () => {
  const b = $("reset");
  if (!armed) {
    b.classList.add("confirm");
    b.textContent = "Click again to reset";
    armed = setTimeout(() => {
      armed = 0;
      b.classList.remove("confirm");
      b.textContent = "Reset counters and switches";
    }, 3000);
    return;
  }
  clearTimeout(armed);
  armed = 0;
  b.classList.remove("confirm");
  b.textContent = "Reset counters and switches";
  await chrome.runtime.sendMessage({ type: "reset" });
  await load();
  toast("Counters and switches reset. Your lists stay.");
});

chrome.storage.onChanged.addListener((changes) => {
  const keys = Object.keys(changes);
  if (keys.length === 1 && keys[0] === "total") {
    $("total").textContent = (changes.total.newValue || 0).toLocaleString();
  } else {
    load();
  }
});
load();
