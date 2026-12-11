/* Yanza — cosmetic filter, element picker and small site helpers.
 * Runs in every frame so ad slots inside iframes are hidden too. */
"use strict";

(() => {
  if (window.__admxxx) return;
  window.__admxxx = true;

  const GENERIC = [
    "ins.adsbygoogle",
    ".adsbygoogle",
    "[id^='google_ads_']",
    "[id^='div-gpt-ad']",
    "[id*='div-gpt-ad']",
    "[data-ad-slot]",
    "[data-ad-client]",
    "[class^='ad-slot']",
    "[class*=' ad-slot']",
    "[class*='ad-banner']",
    "[id*='ad-banner']",
    "[id^='ad_top']",
    "[id^='ad-top']",
    "[id^='adTop']",
    "[id^='top-ad']",
    "[id^='topAd']",
    "[id^='banner-ad']",
    "[id^='bannerAd']",
    "[id^='adunit']",
    "[id^='ad-unit']",
    "[aria-label='Advertisement']",
    "[aria-label='Advertisements']",
    "[data-testid='ad-slot']",
    "iframe[src*='doubleclick.net']",
    "iframe[src*='googlesyndication.com']",
    "iframe[src*='amazon-adsystem.com']",
    "iframe[src*='adnxs.com']",
    "img[src*='doubleclick.net']",
    "img[src*='googleadservices.com']"
  ].join(",");

  /* Rules that need :has() are kept separate from the plain selectors. A
   * stylesheet containing :has() makes the browser recheck the whole document
   * whenever an element changes, and on long feeds that is what froze pages.
   * Only YouTube has such rules, and they get their own small sheet. */
  const SITE_RULES = {
    "youtube.com": [
      "#player-ads",
      "#masthead-ad",
      "#panels ytd-ads-engagement-panel-content-renderer",
      "ytd-ad-slot-renderer",
      "ytd-display-ad-renderer",
      "ytd-in-feed-ad-layout-renderer",
      "ytd-promoted-sparkles-web-renderer",
      "ytd-compact-promoted-video-renderer",
      "ytd-banner-promo-renderer",
      "ytd-engagement-panel-section-list-renderer[target-id='engagement-panel-ads']",
      ".ytp-ad-overlay-container",
      ".ytp-ad-image-overlay",
      ".ytp-ad-text-overlay",
      ".ytp-ad-player-overlay",
      ".ytp-ad-player-overlay-instream-info",
      ".ytp-ad-player-overlay-layout",
      ".ytp-ad-module .ytp-ad-overlay-slot",
      "ytd-player-legacy-desktop-watch-ads-renderer",
      "ytd-merch-shelf-renderer",
      "ytd-statement-banner-renderer",
      "ytd-search-pyv-renderer",
      "ytd-movie-offer-module-renderer",
      "ytm-promoted-sparkles-web-renderer",
      "ad-slot-renderer",
      "ytm-companion-ad-renderer",
      "ytd-enforcement-message-view-model"
    ],
    "x.com": ["[data-testid='placementTracking']"],
    "twitter.com": ["[data-testid='placementTracking']"],
    "reddit.com": ["shreddit-ad-post", "[data-testid='ad-slot']"],
    "linkedin.com": [".ad-banner-container", ".feed-shared-update-v2[data-ad]"]
  };

  /* Feed rows that only become an ad because of a child element. Yanza hides
   * the ad itself; removing the empty row is optional and costs more, so it
   * runs on a much slower path. */
  const HAS_RULES = {
    "youtube.com": [
      "ytd-rich-item-renderer:has(ytd-display-ad-renderer)",
      "ytd-rich-item-renderer:has(ytd-ad-slot-renderer)",
      "ytd-rich-item-renderer:has(ytd-in-feed-ad-layout-renderer)",
      "ytd-rich-section-renderer:has(ytd-statement-banner-renderer)",
      "tp-yt-paper-dialog:has(ytd-enforcement-message-view-model)"
    ]
  };

  const host = location.hostname.replace(/^www\./, "");
  const siteKey = Object.keys(SITE_RULES).find((k) => host === k || host.endsWith("." + k));
  const siteCss = siteKey ? SITE_RULES[siteKey].join(",") : "";
  const hasCss = siteKey && HAS_RULES[siteKey] ? HAS_RULES[siteKey].join(",") : "";

  /* The on/off answer is mirrored to localStorage so the page-world YouTube
   * cleaner knows it synchronously at document_start, before storage answers.
   * Without it the player data is cleaned even when a site is paused. */
  const MIRROR = "yanza:off";
  const mirrored = () => {
    try {
      return localStorage.getItem(MIRROR);
    } catch (_) {
      return null;
    }
  };
  const mirror = (off) => {
    try {
      localStorage.setItem(MIRROR, off ? "1" : "0");
    } catch (_) {}
  };
  if (siteKey === "youtube.com" && mirrored() === "1" && document.documentElement)
    document.documentElement.setAttribute("data-yanza-off", "");

  let settings = { enabled: true, hidden: {}, customSelectors: [], paused: [] };

  const style = document.createElement("style");
  style.id = "__admxxx_style";
  const hasStyle = document.createElement("style");
  hasStyle.id = "__admxxx_has";

  /* A selector list in CSS is all-or-nothing: one invalid entry makes the
   * browser throw away the whole rule, which used to disable every filter on
   * the site. Each user entry is now checked on its own and dropped if broken,
   * so a typo in one hides nothing but itself. */
  const usable = (sel) => {
    if (typeof sel !== "string") return false;
    const s = sel.trim();
    if (!s) return false;
    try {
      document.querySelector(s);
      return true;
    } catch (_) {
      return false;
    }
  };

  const listOf = (v) => (Array.isArray(v) ? v : []);

  const css = (s) => {
    const hidden = s.hidden && typeof s.hidden === "object" ? s.hidden : {};
    const own = listOf(hidden[host]).filter(usable);
    const extra = listOf(s.customSelectors).filter(usable);
    const parts = [GENERIC, siteCss, ...extra, ...own].filter(Boolean);
    return parts.join(",") + "{display:none !important}";
  };

  /* The stylesheet is only rewritten when the resulting text changes. Writing
   * the same rules again still makes the browser recheck every element in the
   * frame, and on a long page with many ad iframes that stalls the main thread. */
  let appliedCss = null;
  let appliedHas = null;
  let renderTimer = 0;

  const mount = () => {
    const r = document.documentElement;
    if (!r) return;
    if (!style.isConnected) r.append(style);
    if (hasCss && !hasStyle.isConnected) r.append(hasStyle);
  };

  /* Settings may arrive malformed from an imported file: a string where a list
   * belongs, a number where a switch belongs. Everything is normalised once so
   * one bad field cannot throw inside the render and blank the stylesheet. */
  const normalize = (s) => {
    const o = s && typeof s === "object" ? s : {};
    return {
      enabled: o.enabled !== false,
      hidden: o.hidden && typeof o.hidden === "object" && !Array.isArray(o.hidden) ? o.hidden : {},
      customSelectors: listOf(o.customSelectors),
      paused: listOf(o.paused)
    };
  };

  const active = () =>
    settings.enabled && !settings.paused.some((h) => typeof h === "string" && (host === h || host.endsWith("." + h)));

  /* Tells the page-world YouTube cleaner (yt-main.js) whether to work. */
  const flag = () => {
    const r = document.documentElement;
    if (siteKey !== "youtube.com") return;
    const off = !active();
    mirror(off);
    if (r) r.toggleAttribute("data-yanza-off", off);
  };

  const render = () => {
    flag();
    if (!active()) {
      if (appliedCss !== "") {
        appliedCss = "";
        style.textContent = "";
        if (hasCss) {
          appliedHas = "";
          hasStyle.textContent = "";
        }
      }
      return;
    }
    mount();
    const next = css(settings);
    if (next !== appliedCss) {
      appliedCss = next;
      style.textContent = next;
    }
    if (hasCss) {
      const hn = hasCss + "{display:none !important}";
      if (hn !== appliedHas) {
        appliedHas = hn;
        hasStyle.textContent = hn;
      }
    }
  };

  /* Storage changes are coalesced: the blocked counter updates for every single
   * request, and rendering per write multiplied the work by the frame count. */
  const schedule = () => {
    if (renderTimer) return;
    renderTimer = setTimeout(() => {
      renderTimer = 0;
      render();
    }, 120);
  };

  chrome.storage.local.get({ enabled: true, hidden: {}, customSelectors: [], paused: [] }).then((s) => {
    settings = normalize(s);
    render();
  });

  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== "local") return;
    const next = { ...settings };
    let touched = false;
    if (ch.enabled) { next.enabled = ch.enabled.newValue; touched = true; }
    if (ch.hidden) { next.hidden = ch.hidden.newValue; touched = true; }
    if (ch.customSelectors) { next.customSelectors = ch.customSelectors.newValue; touched = true; }
    if (ch.paused) { next.paused = ch.paused.newValue; touched = true; }
    /* `total` and the per-tab counters change with every blocked request and
     * never affect the stylesheet. Ignoring them keeps blocking free. */
    if (touched) {
      settings = normalize(next);
      schedule();
    }
  });

  /* Ad items the YouTube cleaner removed from player and feed data. */
  let ytRemoved = 0;
  window.addEventListener("yanza:yt-removed", (e) => {
    ytRemoved += Number(e.detail) || 0;
  });
  document.addEventListener("yt-navigate-start", () => (ytRemoved = 0));

  /* ---------- element picker ---------- */
  let picking = false;
  let box = null;
  let label = null;
  let current = null;

  const selectorFor = (el) => {
    if (el.id && /^[A-Za-z][\w-]*$/.test(el.id) && document.querySelectorAll("#" + el.id).length === 1)
      return "#" + el.id;
    const bits = [];
    let node = el;
    while (node && node.nodeType === 1 && bits.length < 4 && node !== document.body) {
      let part = node.tagName.toLowerCase();
      const cls = [...node.classList].filter((c) => /^[A-Za-z][\w-]*$/.test(c)).slice(0, 2);
      if (cls.length) part += "." + cls.join(".");
      const parent = node.parentElement;
      if (parent) {
        const same = [...parent.children].filter((c) => c.tagName === node.tagName);
        if (same.length > 1) part += ":nth-of-type(" + (same.indexOf(node) + 1) + ")";
      }
      bits.unshift(part);
      if (document.querySelectorAll(bits.join(" > ")).length === 1) break;
      node = parent;
    }
    return bits.join(" > ");
  };

  const place = (target) => {
    if (!target || target === box) return;
    const r = target.getBoundingClientRect();
    box.style.cssText =
      "position:fixed;pointer-events:none;z-index:2147483646;border:2px solid #2563eb;" +
      "background:rgba(37,99,235,.12);border-radius:6px;left:" + r.left + "px;top:" + r.top +
      "px;width:" + r.width + "px;height:" + r.height + "px;";
    label.textContent = selectorFor(target);
    label.style.top = Math.max(4, r.top - 26) + "px";
    label.style.left = Math.max(4, r.left) + "px";
    current = target;
  };

  const move = (e) => {
    const t = document.elementFromPoint(e.clientX, e.clientY);
    if (!t) return;
    place(t === box || t === label ? current : t);
  };

  const finish = async (e) => {
    /* Ignore programmatic clicks, e.g. the YouTube Skip button being pressed
     * every few hundred ms while an ad plays. */
    if (e && e.isTrusted === false) return;
    e.preventDefault();
    e.stopPropagation();
    const target = current;
    const selector = target ? selectorFor(target) : "";
    stop();
    if (!selector || !target) return;
    target.style.setProperty("display", "none", "important");
    chrome.runtime.sendMessage({ type: "hidden-add", host, selector });
    toast("Blocked: " + selector);
  };

  const key = (e) => {
    if (e.key === "Escape") {
      stop();
      toast("Picker closed");
    }
  };

  const toast = (text) => {
    const t = document.createElement("div");
    t.style.cssText =
      "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;" +
      "background:#111;color:#fff;font:600 13px/1.4 system-ui,sans-serif;padding:10px 16px;" +
      "border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.3);pointer-events:none;" +
      "max-width:80vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    t.textContent = text;
    document.documentElement.append(t);
    setTimeout(() => t.remove(), 1800);
  };

  const start = () => {
    if (picking) return;
    picking = true;
    box = document.createElement("div");
    label = document.createElement("div");
    label.style.cssText =
      "position:fixed;z-index:2147483647;pointer-events:none;background:#2563eb;color:#fff;" +
      "font:600 11px/1 ui-monospace,monospace;padding:5px 8px;border-radius:5px;max-width:70vw;" +
      "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    document.documentElement.append(box, label);
    document.documentElement.style.cursor = "crosshair";
    document.addEventListener("mousemove", move, true);
    document.addEventListener("click", finish, true);
    document.addEventListener("keydown", key, true);
  };

  const stop = () => {
    picking = false;
    document.documentElement.style.cursor = "";
    box?.remove();
    label?.remove();
    box = label = current = null;
    document.removeEventListener("mousemove", move, true);
    document.removeEventListener("click", finish, true);
    document.removeEventListener("keydown", key, true);
  };

  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg.type === "pick") {
      start();
      reply({ ok: true });
    } else if (msg.type === "count") {
      if (!active()) return reply({ count: 0 });
      reply({ count: document.querySelectorAll(GENERIC + (siteCss ? "," + siteCss : "")).length + ytRemoved });
    } else if (msg.type === "state") {
      reply({ enabled: settings.enabled, host, paused: (settings.paused || []).includes(host) });
    } else if (msg.type === "prep") {
      /* Called right before a reload so this origin's mirror is already right. */
      flag();
      reply({ ok: true });
    }
    return false;
  });

  /* ---------- YouTube: end video ads as fast as possible ----------
   * Ads are served from youtube.com itself, so they cannot be blocked at the
   * network layer. Instead the ad state on the player is watched: the clip is
   * sent near its end, played at 16x and the Skip button is pressed. */
  if (siteKey === "youtube.com") {
    const SKIP = [
      ".ytp-skip-ad-button",
      ".ytp-ad-skip-button",
      ".ytp-ad-skip-button-modern",
      ".ytp-ad-skip-button-container button",
      ".ytp-skip-ad button",
      "[id^='skip-button'] button",
      "button[class*='skip-ad']",
      "button[class*='ad-skip']"
    ];
    let userMuted = false;
    let adActive = false;
    let userRate = 1;
    let lastSeek = 0;
    let lastSkip = 0;
    let lastAd = 0;
    let lastResume = 0;
    let lastUnlock = 0;

    /* YouTube locks the page in several different ways and changes which one
     * it uses: a class (`iron-overlay-open`) its own stylesheet turns into
     * overflow:hidden, an inline overflow:hidden (sometimes !important), a
     * <style> tag it injects, <body> switched to position:fixed, and a
     * transparent full-page layer whose wheel listener swallows scrolling.
     * Undoing only the class and the plain inline style is not enough: the
     * other three left a page that looked fine and refused to scroll.
     * A dialog the person opened themselves (share, settings) is left alone. */
    const ENF_TEXT = /ad ?block(er|ers|ing)? (is|are) not allowed|adblock detected|turn off your ad ?blocker/i;

    /* Matched by element first, then by its words: YouTube renames the element
     * from time to time but keeps the sentence. */
    const enfNotice = () => {
      /* A notice whose dialog Yanza already closed (marked data-yanza-enf by
       * the page-world script, no longer opened) is no lock any more. */
      for (const el of document.querySelectorAll("ytd-enforcement-message-view-model")) {
        const d = el.closest("[data-yanza-enf]");
        if (!d || d.hasAttribute("opened")) return el;
      }
      const dlg = document.querySelector("tp-yt-paper-dialog[opened]:not([data-yanza-enf]), ytd-popup-modal[opened]:not([data-yanza-enf])");
      if (dlg && ENF_TEXT.test((dlg.textContent || "").slice(0, 400))) return dlg;
      return null;
    };

    const userDialogOpen = () => {
      const enf = enfNotice();
      return [...document.querySelectorAll("tp-yt-paper-dialog[opened], ytd-popup-modal[opened]")].some(
        (d) => d !== enf && !(enf && d.contains(enf)) && d.getClientRects().length
      );
    };

    /* Yanza's own stylesheet, switched on only while the page is locked. It
     * outranks YouTube's `html,body{overflow:hidden !important}` because
     * `html.yanza-free body` is more specific, which no amount of !important
     * on the other side can beat. */
    let unlockCss = null;
    let cssOn = false;
    const setUnlockCss = (on) => {
      const h = document.documentElement;
      if (!h) return;
      if (!unlockCss) {
        unlockCss = document.createElement("style");
        unlockCss.id = "__yanza_unlock";
        unlockCss.textContent =
          "html.yanza-free,html.yanza-free body{overflow-y:auto !important}" +
          "html.yanza-free body{position:static !important;top:auto !important}" +
          "html.yanza-free ytd-app{overflow:visible !important}";
      }
      if (on) {
        if (!unlockCss.isConnected) (document.head || h).append(unlockCss);
        h.classList.add("yanza-free");
      } else if (cssOn || h.classList.contains("yanza-free")) {
        h.classList.remove("yanza-free");
        if (unlockCss.isConnected) unlockCss.remove();
      }
      cssOn = !!on;
    };

    /* A lock YouTube keeps in place without any class or inline style: it
     * injects a rule, or it fixes the body. Detected from what the page
     * actually computes, so the next wheel event can heal it. */
    const pageFrozen = () => {
      const h = document.documentElement;
      const b = document.body;
      if (!h || !b) return false;
      if (b.style.position === "fixed") return true;
      const sh = getComputedStyle(h).overflowY;
      const sb = getComputedStyle(b).overflowY;
      return sh === "hidden" || sb === "hidden";
    };

    const unlockPage = () => {
      try {
        if (userDialogOpen()) {
          setUnlockCss(false);
          return;
        }
        const h = document.documentElement;
        const b = document.body;
        const app = document.querySelector("ytd-app");
        for (const el of [h, b, app]) {
          if (!el) continue;
          el.classList.remove("iron-overlay-open", "no-scroll");
          if (el.style.overflow === "hidden") el.style.removeProperty("overflow");
          if (el.style.overflowY === "hidden") el.style.removeProperty("overflow-y");
        }
        setUnlockCss(true);
        if (b) {
          if (b.style.position === "fixed") {
            b.style.removeProperty("position");
            b.style.removeProperty("top");
            b.style.removeProperty("width");
          }
          /* Keep the page where the person was when the lock was applied. */
          if (b.dataset.yanzaLockTop) {
            const top = Math.abs(Number(b.dataset.yanzaLockTop) || 0);
            delete b.dataset.yanzaLockTop;
            if (top) window.scrollTo(0, top);
          }
        }
        /* The invisible backdrop is what eats the wheel: it is a Polymer
         * element that cancels every wheel and touch event over it. */
        document
          .querySelectorAll("tp-yt-iron-overlay-backdrop")
          .forEach((el) => el.remove());
        const notice = enfNotice();
        if (notice) {
          const dlg = notice.closest("tp-yt-paper-dialog") || notice;
          dlg.removeAttribute("opened");
          dlg.style.setProperty("display", "none", "important");
        }
      } catch (_) {}
    };

    /* The lock lives on a class, so it is checked directly. YouTube often
     * removes its notice from the page but forgets to drop the class, which is
     * exactly the "page looks fine and will not scroll" state. */
    const isLocked = () => {
      const h = document.documentElement;
      const b = document.body;
      const app = document.querySelector("ytd-app");
      const hasClass = (el) =>
        !!el && (el.classList.contains("iron-overlay-open") || el.classList.contains("no-scroll"));
      const hiddenInline = (el) =>
        !!el && (el.style.overflow === "hidden" || el.style.overflowY === "hidden");
      return (
        hasClass(b) || hasClass(app) || hasClass(h) ||
        hiddenInline(b) || hiddenInline(h) || hiddenInline(app)
      );
    };

    /* Last line of defence, for the layer that swallows the wheel and for a
     * lock Yanza cannot see in the DOM. A capture listener on window runs
     * before the layer's own listener, so the event is stopped there and the
     * layer never gets the chance to cancel it. Nested scroll areas (comment
     * list, dropdowns, the player itself) are left to scroll themselves. */
    const scrollBoxAt = (node) => {
      for (let n = node; n && n.nodeType === 1; n = n.parentElement) {
        if (n === document.body || n === document.documentElement) return null;
        const s = getComputedStyle(n);
        if ((s.overflowY === "auto" || s.overflowY === "scroll") && n.scrollHeight > n.clientHeight + 2)
          return n;
      }
      return null;
    };

    let rescueUntil = 0;
    const rescueStart = () => {
      rescueUntil = performance.now() + 20000;
      setUnlockCss(true);
    };
    const lockedNow = () => !!enfNotice() || pageFrozen() || isLocked();

    /* The invisible layer gives itself away only by swallowing the wheel: the
     * page does not move, yet nothing in the DOM looks locked. So the wheel is
     * watched instead: if the page did not move a moment after a vertical
     * wheel, the event was eaten, and Yanza scrolls the page itself. */
    let wheelWatch = null;
    let wheelEatenUntil = 0;
    const watchWheel = (e) => {
      if (!active() || userDialogOpen() || wheelWatch || !e.deltaY) return;
      if (scrollBoxAt(e.target)) return;
      const root = document.scrollingElement || document.documentElement;
      if (!root || root.scrollHeight <= root.clientHeight + 4) return;
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
      wheelWatch = { y0: window.scrollY, dy: e.deltaY * unit };
      setTimeout(() => {
        const w = wheelWatch;
        wheelWatch = null;
        if (!w || !active() || userDialogOpen()) return;
        if (Math.abs(window.scrollY - w.y0) > 2) return;
        /* The page may simply be at its end; that is not a lock and needs no
         * stylesheet, only the same nudge the browser would have made. */
        const locked = lockedNow();
        if (locked) rescueStart();
        else wheelEatenUntil = performance.now() + 8000;
        window.scrollBy(0, w.dy);
      }, 240);
    };

    const onWheel = (e) => {
      try {
        if (!active() || userDialogOpen()) return;
        if (!lockedNow() && performance.now() > wheelEatenUntil) return;
        if (scrollBoxAt(e.target)) return;
        e.stopPropagation();
        e.preventDefault();
        if (lockedNow()) rescueStart();
        const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
        window.scrollBy(0, e.deltaY * unit);
      } catch (_) {}
    };

    const KEY_STEP = { PageDown: 1, PageUp: -1, ArrowDown: 1, ArrowUp: -1, " ": 1 };
    const onKey = (e) => {
      try {
        if (!active() || userDialogOpen() || !lockedNow()) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        const k = e.key;
        if (k !== "Home" && k !== "End" && !(k in KEY_STEP)) return;
        e.stopPropagation();
        e.preventDefault();
        rescueStart();
        if (k === "Home") window.scrollTo(0, 0);
        else if (k === "End") window.scrollTo(0, document.documentElement.scrollHeight);
        else if (k === " " || k === "PageDown" || k === "PageUp")
          window.scrollBy(0, (k === "PageUp" ? -1 : 1) * Math.round(innerHeight * 0.85));
        else window.scrollBy(0, KEY_STEP[k] * 90);
      } catch (_) {}
    };

    window.addEventListener("wheel", onWheel, { capture: true, passive: false });
    window.addEventListener("wheel", watchWheel, { capture: true, passive: true });
    window.addEventListener("keydown", onKey, { capture: true, passive: false });

    const adOn = () => {
      const p = document.querySelector("#movie_player");
      return !!p && (p.classList.contains("ad-showing") || p.classList.contains("ad-interrupting"));
    };

    const tick = () => {
      if (!active()) return;
      const on = adOn();
      const now = performance.now();
      if (on && now - lastSkip > 350) {
        lastSkip = now;
        for (const sel of SKIP) {
          const b = [...document.querySelectorAll(sel)].find((el) => el.getClientRects().length);
          if (b) { b.click(); break; }
        }
      }
      const v = document.querySelector("video");
      if (!v) return;
      if (on) {
        lastAd = now;
        if (!adActive) {
          adActive = true;
          userRate = v.playbackRate && v.playbackRate < 16 ? v.playbackRate : 1;
          userMuted = v.muted;
        }
        if (!v.muted) v.muted = true;
        if (v.playbackRate !== 16) {
          try { v.playbackRate = 16; } catch (_) {}
        }
        if (isFinite(v.duration) && v.duration > 0 && v.currentTime < v.duration - 1.5 && now - lastSeek > 900) {
          lastSeek = now;
          try { v.currentTime = v.duration - 0.4; } catch (_) {}
        }
      } else if (adActive && now - lastAd > 700) {
        adActive = false;
        try {
          v.playbackRate = userRate;
          v.muted = userMuted;
        } catch (_) {}
      }
      /* YouTube answers a blocked ad with a full-screen "ad blockers are not
       * allowed" notice and locks scrolling. The notice is hidden by CSS, but
       * its scroll lock lives on a class and often outlives the notice, so the
       * page looks normal and refuses to scroll. The lock is checked on its own
       * and released; a dialog the person opened keeps its own lock. */
      if (now - lastUnlock > 800) {
        const notice = enfNotice();
        if (isLocked() || pageFrozen() || notice) {
          lastUnlock = now;
          unlockPage();
        } else if (now > rescueUntil) {
          /* No lock and no notice: give the page its own scrolling back. */
          setUnlockCss(false);
        }
        /* The notice also pauses the video. Only then is it safe to resume: a
         * pause the person made themselves must be left alone. */
        if (notice && v.paused && !v.ended && now - lastResume > 1500) {
          lastResume = now;
          v.play().catch(() => {});
        }
      }
    };

    /* The observer used to run the full scan on every single DOM change, which
     * on a busy YouTube page is thousands of times per minute. Work is now
     * queued at most once per animation frame. */
    let ticking = false;
    const queueTick = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        tick();
      });
    };

    const watch = new MutationObserver(queueTick);
    document.addEventListener("DOMContentLoaded", () => {
      if (document.body) watch.observe(document.body, { attributes: true, attributeFilter: ["class"], childList: true, subtree: true });
      tick();
    });
    document.addEventListener("yt-navigate-finish", () => {
      userRate = 1;
      adActive = false;
      rescueUntil = 0;
      tick();
    });
    setInterval(tick, 400);
  }
})();
