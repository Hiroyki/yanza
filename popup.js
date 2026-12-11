"use strict";

const $ = (id) => document.getElementById(id);
let tab = null;
let host = "";
let enabled = true;
let paused = false;
let canWork = false;
const shown = { count: 0, hidden: 0, total: 0 };

const restricted = (url) =>
  !url || /^(chrome|edge|brave|about|view-source|devtools|chrome-extension|moz-extension|file):/i.test(url) ||
  /^https:\/\/chromewebstore\.google\.com/.test(url) ||
  /^https:\/\/chrome\.google\.com\/webstore/.test(url);

let toastTimer = 0;
function toast(text) {
  const foot = document.querySelector(".foot");
  $("toast").textContent = text;
  foot.classList.add("busy");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => foot.classList.remove("busy"), 2400);
}

/* One-shot mascot reactions: hop, poke, cheer, droop. */
const mascot = $("mascot");
const playing = {};
function play(name, ms) {
  if (playing[name]) return;
  mascot.classList.add(name);
  playing[name] = setTimeout(() => {
    mascot.classList.remove(name);
    playing[name] = 0;
  }, ms);
}
let lastCheer = 0;

/* Counts tween to their new value; the big one also bumps. */
function setNumber(key, value, animate = true) {
  const el = $(key);
  const from = shown[key];
  value = Math.max(0, Number(value) || 0);
  if (from === value) return;
  shown[key] = value;
  if (key === "count" && value > from && animate) {
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
    if (from > 0 || shown.count > 0) {
      const now = Date.now();
      if (now - lastCheer > 1600) {
        lastCheer = now;
        play("cheer", 850);
      }
    }
  }
  if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = value.toLocaleString();
    return;
  }
  const start = performance.now();
  const dur = 450;
  const step = (now) => {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (value - from) * eased).toLocaleString();
    if (p < 1 && shown[key] === value) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function paint() {
  const mode = !canWork ? (enabled ? "na" : "off") : !enabled ? "off" : paused ? "paused" : "on";
  document.body.className = "is-" + mode;

  const on = enabled && !paused;
  $("switch").setAttribute("aria-checked", String(enabled));
  $("switch").title = enabled ? "Turn off everywhere" : "Turn on everywhere";
  $("pwLabel").textContent = "Ad blocking";
  $("pwSub").textContent = !enabled
    ? "Off on every site"
    : paused ? "On, except this site" : "On for every site";

  $("status").textContent = {
    on: "Protected",
    paused: "Paused",
    off: "Off",
    na: "Idle"
  }[mode];
  $("countLabel").textContent = {
    on: "ads blocked here",
    paused: "Ads allowed on this site",
    off: "Yanza is off",
    na: "Nothing to block here"
  }[mode];

  $("siteToggle").checked = !paused;
  $("siteToggle").disabled = !canWork || !enabled;
  $("siteRow").classList.toggle("disabled", !canWork || !enabled);
  $("siteTitle").textContent = canWork ? "Block on " + host : "This site";
  $("siteSub").textContent = !enabled
    ? "Turn Yanza on first"
    : paused ? "Paused. Flip on to block again" : "Turn off to allow ads here only";

  $("pick").disabled = !on || !canWork;
  $("pick").classList.toggle("disabled", !on || !canWork);

  if (!on) setNumber("hidden", 0, false);
  $("tip").textContent = mode === "off"
    ? "Turn on Ad blocking to start again."
    : mode === "na" ? "Open a website to start blocking." : "Site broken? Turn off blocking for it.";
}

async function refresh(animate = true) {
  const s = await chrome.runtime.sendMessage({ type: "state", tabId: tab?.id, host });
  enabled = s.enabled;
  paused = canWork && (s.paused || []).includes(host);
  setNumber("total", s.total || 0, animate);
  setNumber("count", s.count || 0, animate);
  paint();
}

async function countHidden() {
  if (!canWork || !enabled || paused || !tab) return;
  try {
    const r = await chrome.tabs.sendMessage(tab.id, { type: "count" }, { frameId: 0 });
    if (r) setNumber("hidden", r.count);
  } catch (_) {}
}

async function init() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  canWork = !!tab && !restricted(tab.url);
  if (canWork) {
    try {
      host = new URL(tab.url).hostname.replace(/^www\./, "");
    } catch (_) {
      canWork = false;
    }
  }
  $("host").textContent = canWork ? host : "Browser page";
  if (canWork && tab.favIconUrl && /^https?:|^data:/.test(tab.favIconUrl)) {
    const fav = $("fav");
    fav.onload = () => (fav.hidden = false);
    fav.onerror = () => (fav.hidden = true);
    fav.src = tab.favIconUrl;
  }
  await refresh(true);
  if (document.body.classList.contains("is-on")) play("hop", 780);
  countHidden();
  setInterval(() => {
    refresh(true).catch(() => {});
    countHidden();
  }, 1500);
}

async function reloadTab(msg) {
  if (!tab || !canWork) return;
  toast(msg);
  /* Let the page save the new state before it reloads, so the fresh page
   * starts with the right answer instead of the old one. */
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "prep" }, { frameId: 0 });
  } catch (_) {}
  chrome.tabs.reload(tab.id).catch(() => {});
}

$("switch").addEventListener("click", async () => {
  enabled = !enabled;
  await chrome.runtime.sendMessage({ type: "toggle", value: enabled });
  if (enabled) play("hop", 780);
  else play("droop", 650);
  setNumber("count", 0, false);
  paint();
  reloadTab(enabled ? "Yanza is on. Reloading tab…" : "Yanza is off. Reloading tab…");
  if (!canWork) toast(enabled ? "Yanza is on." : "Yanza is off.");
});

$("siteToggle").addEventListener("change", async () => {
  if (!tab || !canWork) return;
  const block = $("siteToggle").checked;
  await chrome.runtime.sendMessage({ type: block ? "resume" : "pause", host });
  paused = !block;
  setNumber("count", 0, false);
  paint();
  reloadTab(block ? "Blocking on " + host + " again" : "Paused on " + host);
});

$("pick").addEventListener("click", async () => {
  if (!tab) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "pick" }, { frameId: 0 });
    window.close();
  } catch (_) {
    toast("Reload this tab once, then try again.");
  }
});

mascot.addEventListener("click", () => play("poke", 1150));
mascot.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    play("poke", 1150);
  }
});

$("options").addEventListener("click", () => chrome.runtime.openOptionsPage());

init();
