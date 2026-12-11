/* Yanza — YouTube player data cleaner.
 * Runs in the page's own JavaScript world at document_start. YouTube serves
 * video ads from its own servers, so instead of blocking requests this removes
 * the ad schedule (adPlacements, adSlots, playerAds) and feed ad items from the
 * player data before the player reads it. With no schedule, no ad is played.
 * The isolated content script sets data-yanza-off on <html> when Yanza is
 * off or YouTube is paused; then nothing is touched. */
(() => {
  "use strict";
  if (window.__yanzaYt) return;
  try {
    Object.defineProperty(window, "__yanzaYt", { value: true });
  } catch (_) {
    return;
  }

  const off = () => {
    const r = document.documentElement;
    return !!r && r.hasAttribute("data-yanza-off");
  };

  const AD_KEYS = ["adPlacements", "adSlots", "playerAds", "adBreakHeartbeatParams", "adBreakParams", "enforcementMessageViewModel"];
  const NEEDLE = /"(enforcementMessageViewModel|adPlacements|adSlots|playerAds|adSlotRenderer|adBreakHeartbeatParams|promotedSparklesWebRenderer|displayAdRenderer|compactPromotedVideoRenderer)"/;

  const isAdItem = (x) =>
    !!x && typeof x === "object" && !Array.isArray(x) && (
      x.adSlotRenderer ||
      x.displayAdRenderer ||
      x.promotedSparklesWebRenderer ||
      x.compactPromotedVideoRenderer ||
      x.promotedVideoRenderer ||
      (x.richItemRenderer && x.richItemRenderer.content && x.richItemRenderer.content.adSlotRenderer) ||
      (x.richSectionRenderer && x.richSectionRenderer.content && x.richSectionRenderer.content.statementBannerRenderer)
    );

  let removed = 0;
  const walk = (o, depth, seen) => {
    if (!o || typeof o !== "object" || depth > 48 || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) {
      for (let i = o.length - 1; i >= 0; i--) {
        if (isAdItem(o[i])) {
          o.splice(i, 1);
          removed++;
        } else {
          walk(o[i], depth + 1, seen);
        }
      }
      return;
    }
    for (const k of AD_KEYS) {
      if (Object.prototype.hasOwnProperty.call(o, k)) {
        try {
          delete o[k];
          removed++;
        } catch (_) {}
      }
    }
    for (const k in o) {
      const v = o[k];
      if (v && typeof v === "object") walk(v, depth + 1, seen);
    }
  };

  const report = () => {
    if (!removed) return;
    const n = removed;
    removed = 0;
    try {
      window.dispatchEvent(new CustomEvent("yanza:yt-removed", { detail: n }));
    } catch (_) {}
  };

  const clean = (o) => {
    if (off() || !o || typeof o !== "object") return o;
    try {
      walk(o, 0, new WeakSet());
    } catch (_) {}
    report();
    return o;
  };

  /* 1. First page load: the data arrives as inline globals. */
  for (const name of ["ytInitialPlayerResponse", "ytInitialData", "ytInitialReelWatchSequenceResponse"]) {
    let value;
    try {
      Object.defineProperty(window, name, {
        configurable: true,
        enumerable: true,
        get: () => value,
        set: (v) => {
          value = clean(v);
        }
      });
    } catch (_) {}
  }

  /* 2. Later navigation: the data arrives as JSON text, parsed by JSON.parse. */
  const nativeParse = JSON.parse;
  JSON.parse = new Proxy(nativeParse, {
    apply(target, self, args) {
      const result = Reflect.apply(target, self, args);
      const text = args[0];
      if (typeof text === "string" && text.length > 300 && result && typeof result === "object" && !off() && NEEDLE.test(text)) {
        clean(result);
      }
      return result;
    }
  });

  /* 3. ...or through fetch() + response.json(), which skips JSON.parse. */
  const API = /\/youtubei\/v1\/(player|next|browse|search|reel|guide)/;
  const nativeJson = Response.prototype.json;
  Response.prototype.json = new Proxy(nativeJson, {
    apply(target, self, args) {
      const p = Reflect.apply(target, self, args);
      let url = "";
      try {
        url = self.url || "";
      } catch (_) {}
      if (!API.test(url)) return p;
      return p.then((data) => clean(data));
    }
  });

  /* 4. The "ad blockers are not allowed" dialog. Hiding it with CSS is not
   * enough: while YouTube still thinks the dialog is open it keeps a scroll
   * lock that cancels every wheel, touch and arrow key on the page. Closing
   * it through its own API is what releases that lock (and its dim backdrop). */
  /* The dialog also pauses the video. A pause in the few seconds around it is
   * the dialog's doing and is undone; any other pause is the person's own. */
  let enfUntil = 0;
  document.addEventListener(
    "pause",
    (e) => {
      const v = e.target;
      if (off() || performance.now() > enfUntil || !v || v.localName !== "video" || v.ended) return;
      setTimeout(() => v.paused && v.play().catch(() => {}), 50);
    },
    true
  );
  /* The dialog is marked, never emptied: YouTube may fill the dialog first
   * and open it a moment later, and an emptied dialog could no longer be
   * recognised when that open arrives. */
  const ENF_TEXT = /ad ?block(er|ers|ing)? (is|are) not allowed|adblock detected|turn off your ad ?blocker/i;
  const DLG = "tp-yt-paper-dialog, ytd-popup-modal, yt-dialog-view-model, ytd-popup-container [opened]";
  /* Checked afresh every time: YouTube reuses the same dialog element for
   * Share and other menus, which must come back once the notice is gone. */
  const isEnf = (d) => {
    const enf = !!d.querySelector("ytd-enforcement-message-view-model") || ENF_TEXT.test((d.textContent || "").slice(0, 600));
    if (enf) d.setAttribute("data-yanza-enf", "");
    else if (d.hasAttribute("data-yanza-enf")) {
      d.removeAttribute("data-yanza-enf");
      if (d.style.getPropertyValue("display") === "none") d.style.removeProperty("display");
    }
    return enf;
  };
  const isOpen = (d) => d.hasAttribute("opened") || d.opened === true;
  const shown = (d) => {
    try {
      const cs = getComputedStyle(d);
      return cs.display !== "none" && cs.visibility !== "hidden" && d.getClientRects().length > 0;
    } catch (_) {
      return false;
    }
  };
  const shut = (d) => {
    try {
      if (typeof d.close === "function") d.close();
    } catch (_) {}
    try {
      if ("opened" in d) d.opened = false;
    } catch (_) {}
    d.removeAttribute("opened");
    d.style.setProperty("display", "none", "important");
  };
  const closeEnforcement = () => {
    if (off()) return;
    let hit = false;
    for (const d of document.querySelectorAll(DLG)) {
      if (isEnf(d) && isOpen(d)) {
        shut(d);
        hit = true;
      }
    }
    if (hit) {
      enfUntil = performance.now() + 3000;
      const v = document.querySelector("video.html5-main-video") || document.querySelector("video");
      if (v && v.paused && !v.ended) v.play().catch(() => {});
    }
    /* The dim layer belongs to whichever dialog is open. If no dialog the
     * person can actually see is open, the layer is a leftover: close it. */
    const visibleDialog = [...document.querySelectorAll(DLG)].some(
      (d) => isOpen(d) && !d.hasAttribute("data-yanza-enf") && shown(d)
    );
    const bds = document.querySelectorAll("tp-yt-iron-overlay-backdrop");
    if (visibleDialog) {
      for (const bd of bds) if (bd.style.getPropertyValue("display") === "none") bd.style.removeProperty("display");
      return;
    }
    for (const bd of bds) {
      if (!bd.hasAttribute("opened") && !bd.classList.contains("opened") && !shown(bd)) continue;
      try {
        if (typeof bd.close === "function") bd.close();
      } catch (_) {}
      bd.removeAttribute("opened");
      bd.classList.remove("opened");
      bd.style.setProperty("display", "none", "important");
      if (hit || performance.now() < enfUntil) enfUntil = performance.now() + 3000;
    }
  };
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      closeEnforcement();
    });
  };
  const WATCHED = "ytd-popup-container, tp-yt-paper-dialog, ytd-popup-modal, yt-dialog-view-model, tp-yt-iron-overlay-backdrop, ytd-enforcement-message-view-model";
  const relevant = (n) => n && n.nodeType === 1 && (!!n.closest(WATCHED) || (n.querySelector && !!n.querySelector(WATCHED)));
  const start = () => {
    new MutationObserver((list) => {
      for (const r of list) {
        if (r.type === "attributes" ? relevant(r.target) : [...r.addedNodes].some(relevant)) {
          queue();
          return;
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["opened", "class"] });
    /* Safety net for anything the observer misses; the check is a few cheap
     * queries. */
    setInterval(queue, 1000);
    queue();
  };
  if (document.documentElement) start();
  else document.addEventListener("readystatechange", start, { once: true });
})();
