/* Yanza — service worker
 * Keeps the on/off state, per-site pause rules, custom block list and the
 * per-tab counter. All blocking itself is done by declarativeNetRequest. */
"use strict";

const RULESETS = ["ads", "trackers", "paths"];
const DEFAULTS = {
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

const tabCounts = new Map();

/* The blocked counter used to write to storage once per blocked request. A page
 * with a few thousand ad requests then produced a few thousand storage writes,
 * and every one of them woke content scripts in every frame. Counting stays in
 * memory and is flushed in small batches. Per-tab counts live in session
 * storage so they survive the service worker being put to sleep. */
const BADGE_MS = 500;
const FLUSH_MS = 800;
const COUNT_SYNC_MS = 700;
let pendingTotal = 0;
let flushTimer = 0;
let totalCache = null;
let countsDirty = false;
let syncTimer = 0;
const badgeTimers = new Map();
const badgeShown = new Map();
const badgeColor = new Map();

/* Settings come from storage and can be imported from a file. One wrong type
 * used to throw inside the worker (a string where a list belongs) and silently
 * drop the pause rules, so every read is cleaned here. A single string is
 * accepted as a one-item list, which is what a hand-edited file usually means. */
const asList = (v) =>
  Array.isArray(v)
    ? v
    : typeof v === "string" && v.trim()
      ? [v.trim()]
      : [];
const strList = (v) =>
  asList(v).filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim());
const hostList = (v) =>
  [...new Set(strList(v).map(normHost).filter((h) => h.includes(".") && /^[a-z0-9._-]+$/.test(h)))];
const objMap = (v) =>
  v && typeof v === "object" && !Array.isArray(v) ? v : {};

function cleanSettings(o) {
  const s = o && typeof o === "object" ? o : {};
  const paused = hostList(s.paused).slice(0, 5000);
  const domains = hostList(s.customDomains).slice(0, 5000);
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
    paused,
    hidden,
    customDomains: domains,
    customSelectors: strList(s.customSelectors),
    total: Number.isFinite(s.total) && s.total >= 0 ? s.total : 0
  };
}

function syncCounts() {
  syncTimer = 0;
  if (!countsDirty) return;
  countsDirty = false;
  const obj = {};
  for (const [id, n] of tabCounts) obj[id] = n;
  try {
    chrome.storage.session.set({ tabCounts: obj });
  } catch (_) {}
}

function markCountsDirty() {
  countsDirty = true;
  if (syncTimer) return;
  syncTimer = setTimeout(syncCounts, COUNT_SYNC_MS);
}

/* Session storage holds the per-tab numbers across a worker restart. */
const countsReady = chrome.storage.session
  ? chrome.storage.session.get({ tabCounts: {} }).then((s) => {
      for (const [id, n] of Object.entries(objMap(s.tabCounts))) {
        const t = Number(id);
        if (Number.isFinite(t) && Number.isFinite(n)) tabCounts.set(t, n);
      }
    }).catch(() => {})
  : Promise.resolve();

function bumpTotal() {
  pendingTotal += 1;
  if (flushTimer) return;
  flushTimer = setTimeout(flushTotal, FLUSH_MS);
}

async function flushTotal() {
  flushTimer = 0;
  if (!pendingTotal) return;
  const add = pendingTotal;
  pendingTotal = 0;
  if (totalCache == null) {
    const s = await chrome.storage.local.get({ total: 0 });
    totalCache = s.total || 0;
  }
  totalCache += add;
  try {
    await chrome.storage.local.set({ total: totalCache });
  } catch (_) {}
}

function bumpBadge(tabId, count) {
  const last = badgeShown.get(tabId);
  if (last === count) return;
  if (badgeTimers.has(tabId)) return;
  badgeTimers.set(
    tabId,
    setTimeout(() => {
      badgeTimers.delete(tabId);
      const n = tabCounts.get(tabId) || 0;
      badgeShown.set(tabId, n);
      badge(tabId, n);
    }, BADGE_MS)
  );
}

async function state() {
  const s = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...cleanSettings({ ...DEFAULTS, ...s }) };
}

async function save(patch) {
  await chrome.storage.local.set(patch);
}

const normHost = (host) => {
  const h = String(host || "").toLowerCase().replace(/^\.+/, "");
  return h.startsWith("www.") ? h.slice(4) : h;
};

async function applyRulesets() {
  const s = await state();
  const enable = [];
  const disable = [];
  const map = { ads: s.useAds, trackers: s.useTrackers, paths: s.usePaths };
  for (const id of RULESETS) (map[id] ? enable : disable).push(id);
  if (!s.enabled) {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: [],
      disableRulesetIds: RULESETS
    });
  } else {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: enable,
      disableRulesetIds: disable
    });
  }
}

async function applyPaused() {
  const s = await state();
  const hosts = s.paused.map(normHost).filter(Boolean);
  /* A rule needs a valid host and a unique id. One bad entry used to make the
   * whole update throw, leaving every pause rule out of date. */
  const addRules = hosts
    .filter((host) => /^[a-z0-9._-]+$/.test(host) && host.includes("."))
    .slice(0, 4000)
    .map((host, i) => ({
      id: i + 1,
      priority: 1000,
      action: { type: "allowAllRequests" },
      condition: { requestDomains: [host], resourceTypes: ["main_frame", "sub_frame"] }
    }));
  const old = await chrome.declarativeNetRequest.getSessionRules();
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: old.map((r) => r.id),
    addRules
  });
}

async function applyCustomDomains() {
  const s = await state();
  const hosts = [...new Set(s.customDomains.map(normHost).filter(Boolean))];
  /* Blocking the user's own rules is part of "off everywhere": a switched-off
   * blocker that still blocks their domains looks broken. */
  const clean = s.enabled
    ? hosts.filter((host) => /^[a-z0-9._-]+$/.test(host) && host.includes(".")).slice(0, 4000)
    : [];
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map((r) => r.id),
    addRules: clean.map((host, i) => ({
      id: i + 1,
      priority: 3,
      action: { type: "block" },
      condition: {
        requestDomains: [host],
        resourceTypes: [
          "sub_frame", "stylesheet", "script", "image", "font", "object",
          "xmlhttprequest", "ping", "csp_report", "media", "other"
        ]
      }
    }))
  });
}

async function refreshAll() {
  await Promise.all([applyRulesets(), applyPaused(), applyCustomDomains()]);
}

async function badge(tabId, count) {
  if (tabId == null || tabId < 0) return;
  const color = count ? "#1a7f37" : "#8a8f98";
  if (badgeColor.get(tabId) !== color) {
    badgeColor.set(tabId, color);
    try { await chrome.action.setBadgeBackgroundColor({ tabId, color }); } catch (_) {}
  }
  try {
    await chrome.action.setBadgeText({ tabId, text: count ? String(count > 999 ? "999+" : count) : "" });
  } catch (_) {}
}

chrome.runtime.onInstalled.addListener(async () => {
  /* Rewriting the old values through the cleaner repairs settings that an
   * earlier bad import left in a broken shape. */
  const s = await chrome.storage.local.get(DEFAULTS);
  await chrome.storage.local.set(cleanSettings({ ...DEFAULTS, ...s }));
  await refreshAll();
});

chrome.runtime.onStartup.addListener(refreshAll);

chrome.webRequest.onErrorOccurred.addListener(
  (d) => {
    if (d.error !== "net::ERR_BLOCKED_BY_CLIENT") return;
    if (d.tabId == null || d.tabId < 0) return;
    const n = (tabCounts.get(d.tabId) || 0) + 1;
    tabCounts.set(d.tabId, n);
    /* The badge is not ours to set more than a few times a second; the counter
     * above stays exact, only the drawing is throttled. */
    bumpBadge(d.tabId, n);
    bumpTotal();
    markCountsDirty();
  },
  { urls: ["<all_urls>"] }
);

chrome.webRequest.onBeforeRequest.addListener(
  (d) => {
    if (d.type === "main_frame" && d.tabId >= 0) {
      tabCounts.delete(d.tabId);
      markCountsDirty();
      badgeShown.delete(d.tabId);
      badge(d.tabId, 0);
    }
  },
  { urls: ["<all_urls>"] }
);

chrome.tabs.onRemoved.addListener((id) => {
  tabCounts.delete(id);
  markCountsDirty();
  badgeShown.delete(id);
  badgeColor.delete(id);
  const t = badgeTimers.get(id);
  if (t) clearTimeout(t);
  badgeTimers.delete(id);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  const keys = Object.keys(changes);
  if (changes.total && totalCache != null) totalCache = changes.total.newValue || 0;
  if (keys.some((k) => ["enabled", "useAds", "useTrackers", "usePaths", "paused", "customDomains"].includes(k)))
    refreshAll();
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  (async () => {
    const s = await state();
    if (msg.type === "state") {
      const tabId = msg.tabId;
      await countsReady;
      reply({
        enabled: s.enabled,
        count: tabId != null ? tabCounts.get(tabId) || 0 : 0,
        total: s.total || 0,
        paused: s.paused,
        hidden: s.hidden,
        host: msg.host || ""
      });
    } else if (msg.type === "toggle") {
      await save({ enabled: !!msg.value });
      reply({ ok: true });
    } else if (msg.type === "pause") {
      const host = normHost(msg.host);
      if (host) await save({ paused: [...new Set([...s.paused, host])] });
      reply({ ok: true, paused: host });
    } else if (msg.type === "resume") {
      const host = normHost(msg.host);
      await save({ paused: s.paused.filter((h) => normHost(h) !== host) });
      reply({ ok: true });
    } else if (msg.type === "hidden-set") {
      const host = normHost(msg.host);
      const hidden = { ...(s.hidden || {}) };
      if (msg.selectors && msg.selectors.length) hidden[host] = msg.selectors;
      else delete hidden[host];
      await save({ hidden });
      reply({ ok: true });
    } else if (msg.type === "hidden-add") {
      const host = normHost(msg.host);
      const sel = typeof msg.selector === "string" ? msg.selector.trim() : "";
      if (!host || !sel) return reply({ ok: false });
      const hidden = { ...(s.hidden || {}) };
      const list = new Set(Array.isArray(hidden[host]) ? hidden[host] : []);
      list.add(sel);
      hidden[host] = [...list].slice(0, 500);
      await save({ hidden });
      reply({ ok: true });
    } else if (msg.type === "reset") {
      /* "Reset counters and switches" must leave the user's own block lists
       * alone, but it also has to turn the master switch back on. */
      const fresh = cleanSettings({ ...DEFAULTS, ...s, enabled: true });
      await save({
        enabled: true,
        useAds: true,
        useTrackers: true,
        usePaths: true,
        paused: [],
        total: 0,
        customDomains: fresh.customDomains,
        customSelectors: fresh.customSelectors,
        hidden: fresh.hidden
      });
      reply({ ok: true });
    } else if (msg.type === "export") {
      reply({ data: s });
    } else if (msg.type === "refresh") {
      await refreshAll();
      reply({ ok: true });
    } else {
      reply({ ok: false });
    }
  })();
  return true;
});
