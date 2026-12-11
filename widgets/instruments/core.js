/* ------------------------------------------------------------------ *
 * Instruments core - the runtime shared by the M2-M5 widgets.
 *
 * A widget ("instrument", see WIDGETS.md) is a canned, deterministic piece
 * of real data with a scripted beat sequence. This file owns what every
 * instrument needs and none should re-implement:
 *
 *   - the registry: instruments/<name>.js calls AITInstruments.register();
 *   - beats: each instrument declares N beats. Since 2026-10-28 they are
 *     driven ONLY by the widget's own controls (or the stepper, for widgets
 *     that have none): the arrow keys / clicker move between slides and never
 *     step a widget, like the M1 temperature slider. BEATS_ON_NAV = true
 *     restores the old behaviour (beats as Reveal fragments);
 *   - variant modes (old / new / mixed / popup) on slides that carry
 *     data-variant-slide. build.mjs fixes the mode for the published deck;
 *     variants.js lets the preview build change it live;
 *   - the sector: the one selector on the schedule slide (deck-sector);
 *   - inlined JSON data (captures, retrieval scores, ...).
 *
 * Loaded after theory-widgets.js, so window.AITSector already exists.
 * ------------------------------------------------------------------ */
(() => {
  const IT = (document.documentElement.lang || "en").toLowerCase().startsWith("it");
  const store = window.deckStore || {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // Arrow keys / clicker step widget beats (old) or only change slide (new).
  const BEATS_ON_NAV = false;

  const registry = new Map();
  const mounted = [];          // { root, section, api, name }
  const dataCache = new Map();

  const t = (en, it) => (IT ? it : en);
  const esc = (s) => String(s == null ? "" : s)
    .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (x, digits = 1) => {
    const s = Number(x).toFixed(digits);
    return IT ? s.replace(".", ",") : s;
  };
  const int = (x) => Math.round(x).toLocaleString(IT ? "it-IT" : "en-GB");

  /* Inlined JSON: <script type="application/json" id="..."> written by build.mjs. */
  function data(id) {
    if (dataCache.has(id)) return dataCache.get(id);
    const el = document.getElementById(id);
    let out = null;
    if (el) { try { out = JSON.parse(el.textContent); } catch (e) { console.warn(`[instruments] ${id} is not valid JSON`, e); } }
    dataCache.set(id, out);
    return out;
  }

  /* Sector - read through theory-widgets.js's sectorState when present. */
  const sector = {
    id: () => (window.AITSector && window.AITSector.id) || null,
    folder: () => {
      const cur = window.AITSector && window.AITSector.current();
      return (cur && cur.data && cur.data.folder) || null;
    },
    label: () => {
      const cur = window.AITSector && window.AITSector.current();
      if (!cur) return "";
      return (IT && cur.label_it) || cur.label || cur.id;
    },
    on: (fn) => { if (window.AITSector && window.AITSector.on) window.AITSector.on(fn); }
  };

  /* ---------------- variant modes ---------------- */

  const MODES = ["old", "new", "mixed", "popup"];

  function modeOf(section) {
    if (!section || !section.hasAttribute("data-variant-slide")) return null;
    const m = section.dataset.vmode;
    return MODES.indexOf(m) >= 0 ? m : "old";
  }

  /* Is an instrument root actually on screen as part of the slide (not hidden
     by its variant, not parked in a closed popup)? */
  function isStaged(entry) {
    const mode = modeOf(entry.section);
    if (mode === null) return true;
    if (mode === "old" || mode === "popup") return false;
    return true;
  }

  const PROV = {
    calc: t("computed in the browser", "calcolato nel browser"),
    pub: t("published figure", "dato pubblicato"),
    cap: t("real capture", "registrazione reale"),
    struct: t("diagram", "schema"),
    ill: t("generated illustration", "illustrazione generata")
  };

  const L = {
    open: t("open the widget", "apri il widget"),
    close: t("close", "chiudi"),
    prev: t("previous step", "passo precedente"),
    next: t("next step", "passo successivo"),
    reset: t("back to the start", "torna all'inizio")
  };

  /* popup mode: the old slide stays as it is, the new elements move into an
     overlay opened by a small button. A comment node marks where each element
     came from so switching back restores the original order exactly. */
  function parkInPopup(section) {
    let pop = section.querySelector(":scope > .instr-pop");
    if (!pop) {
      pop = document.createElement("div");
      pop.className = "instr-pop";
      pop.hidden = true;
      pop.innerHTML = `<div class="instr-pop-card" role="dialog" aria-modal="false">
          <button type="button" class="instr-pop-close" aria-label="${L.close}">×</button>
          <div class="instr-pop-body"></div>
        </div>`;
      section.appendChild(pop);
      pop.querySelector(".instr-pop-close").addEventListener("click", () => { pop.hidden = true; });
      pop.addEventListener("click", (e) => { if (e.target === pop) pop.hidden = true; });
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "instr-pop-btn";
      btn.innerHTML = `<span aria-hidden="true">▣</span> ${L.open}`;
      btn.addEventListener("click", () => {
        pop.hidden = false;
        // Opened by hand: start from the first beat and step with the stepper.
        mounted.filter((e) => e.section === section).forEach((e) => go(e, 0, true));
      });
      section.appendChild(btn);
    }
    const body = pop.querySelector(".instr-pop-body");
    section.querySelectorAll('[data-variant="new"]').forEach((el) => {
      if (el.closest(".instr-pop") || el.closest("aside.notes")) return;
      const mark = document.createComment("instr-pop-anchor");
      el.parentNode.insertBefore(mark, el);
      el.__popAnchor = mark;
      el.classList.add("in-pop");
      body.appendChild(el);
    });
  }

  function unparkFromPopup(section) {
    const pop = section.querySelector(":scope > .instr-pop");
    if (!pop) return;
    pop.querySelectorAll('[data-variant="new"]').forEach((el) => {
      const mark = el.__popAnchor;
      el.classList.remove("in-pop");
      if (mark && mark.parentNode) { mark.parentNode.insertBefore(el, mark); mark.remove(); }
    });
    pop.remove();
    const btn = section.querySelector(":scope > .instr-pop-btn");
    if (btn) btn.remove();
  }

  function applyMode(section, mode) {
    if (!section) return;
    if (mode) section.dataset.vmode = mode;
    const m = modeOf(section);
    if (m === "popup") parkInPopup(section); else unparkFromPopup(section);
    syncFragments();
    document.dispatchEvent(new CustomEvent("instruments:mode", { detail: { section, mode: m } }));
  }

  /* ---------------- beats ---------------- */

  function beatMarkers(entry) {
    return Array.from(entry.root.querySelectorAll(":scope > .instr-beat"));
  }

  /* Fragments exist only while the instrument is staged; a hidden widget must
     not swallow arrow-key presses, and the old slide must step exactly as it
     always did. */
  function syncFragments() {
    mounted.forEach((entry) => {
      const staged = isStaged(entry);
      beatMarkers(entry).forEach((m) => m.classList.toggle("fragment", BEATS_ON_NAV && staged));
    });
    if (window.Reveal && Reveal.isReady && Reveal.isReady()) {
      try { Reveal.sync(); } catch (e) { /* not ready */ }
      mounted.forEach(fromFragments);
    }
  }

  function fromFragments(entry) {
    if (!BEATS_ON_NAV || !isStaged(entry)) return;
    const shown = beatMarkers(entry).filter((m) => m.classList.contains("visible")).length;
    go(entry, shown, true);
  }

  function go(entry, beat, silent) {
    const n = entry.api.beats || 0;
    const b = Math.max(0, Math.min(n, beat));
    entry.beat = b;
    try { entry.api.set(b); } catch (e) { console.warn(`[instruments] ${entry.name}`, e); }
    const bar = entry.stepper;
    if (bar) {
      bar.querySelectorAll(".instr-dot").forEach((d, i) => d.classList.toggle("is-on", i < b));
      bar.querySelector("[data-prev]").disabled = b === 0;
      bar.querySelector("[data-next]").disabled = b === n;
    }
    // Clicking the stepper keeps Reveal's fragment state honest, so the next
    // arrow press continues from where the mouse left it.
    if (BEATS_ON_NAV && !silent && isStaged(entry) && window.Reveal) {
      beatMarkers(entry).forEach((m, i) => {
        m.classList.toggle("visible", i < b);
        m.classList.toggle("current-fragment", i === b - 1);
      });
    }
  }

  function buildStepper(entry) {
    const n = entry.api.beats || 0;
    // A widget whose own controls reach every beat (tabs, slider, picks)
    // declares controls: true and gets no stepper: one way to drive it.
    if (!n || entry.api.controls || entry.root.hasAttribute("data-no-stepper")) return;
    const bar = document.createElement("div");
    bar.className = "instr-stepper";
    bar.innerHTML = `
      <button type="button" data-prev aria-label="${L.prev}" title="${L.prev}">‹</button>
      <span class="instr-dots">${Array.from({ length: n }, () => '<span class="instr-dot"></span>').join("")}</span>
      <button type="button" data-next aria-label="${L.next}" title="${L.next}">›</button>`;
    bar.querySelectorAll(".instr-dot").forEach((d, i) => d.addEventListener("click", () => go(entry, i + 1)));
    bar.querySelector("[data-prev]").addEventListener("click", () => go(entry, entry.beat - 1));
    bar.querySelector("[data-next]").addEventListener("click", () => go(entry, entry.beat + 1));
    const chrome = entry.root.querySelector(":scope > .instr-chrome");
    (chrome || entry.root).insertBefore(bar, chrome ? chrome.firstChild : null);
    entry.stepper = bar;
  }

  function mountAll() {
    document.querySelectorAll("[data-instrument]").forEach((root) => {
      if (root.__instrument) return;
      const name = root.dataset.instrument;
      const factory = registry.get(name);
      if (!factory) { console.warn(`[instruments] no instrument registered as "${name}"`); return; }
      const section = root.closest("section");
      let api;
      try {
        api = factory(root, ctx) || {};
      } catch (e) {
        console.warn(`[instruments] ${name} failed to mount`, e);
        root.classList.add("instr-failed");
        return;
      }
      if (typeof api.set !== "function") api.set = () => {};
      // Provenance class (WIDGETS.md): every instrument says what it animates over.
      // Chrome, top-right: the beat stepper and the provenance class
      // (WIDGETS.md: every instrument says what it animates over).
      const chrome = document.createElement("div");
      chrome.className = "instr-chrome";
      root.insertBefore(chrome, root.firstChild);
      const prov = root.dataset.provenance || "";
      const provKeys = prov.split(/[+ ]/).filter((p) => PROV[p]);
      if (provKeys.length) {
        const tag = document.createElement("span");
        tag.className = `instr-prov is-${provKeys[0]}`;
        tag.textContent = provKeys.map((p) => PROV[p]).join(" + ");
        chrome.appendChild(tag);
      }
      const entry = { root, section, api, name, beat: 0 };
      if (!BEATS_ON_NAV) root.classList.add("instr-manual");
      root.__instrument = entry;
      mounted.push(entry);
      for (let i = 0; i < (api.beats || 0); i += 1) {
        const m = document.createElement("span");
        m.className = "instr-beat";
        m.setAttribute("aria-hidden", "true");
        root.appendChild(m);
      }
      buildStepper(entry);
      go(entry, 0, true);
    });
    // Mode fixed by the build (or by variants.js in the preview).
    document.querySelectorAll("section[data-variant-slide]").forEach((s) => applyMode(s));
    syncFragments();
  }

  function wireReveal() {
    if (!window.Reveal || !Reveal.on) return;
    const onFragment = (e) => {
      const frags = e.fragments || (e.fragment ? [e.fragment] : []);
      const hit = new Set();
      frags.forEach((f) => {
        if (!f.classList.contains("instr-beat")) return;
        const root = f.parentNode;
        if (root && root.__instrument) hit.add(root.__instrument);
      });
      hit.forEach(fromFragments);
    };
    Reveal.on("fragmentshown", onFragment);
    Reveal.on("fragmenthidden", onFragment);
    Reveal.on("slidechanged", (e) => {
      mounted.forEach((entry) => { if (entry.section === e.currentSlide) fromFragments(entry); });
      // A popup left open on the previous slide should not reappear on return.
      if (e.previousSlide) {
        const pop = e.previousSlide.querySelector(":scope > .instr-pop");
        if (pop) pop.hidden = true;
      }
    });
    if (Reveal.isReady && Reveal.isReady()) syncFragments();
    else Reveal.on("ready", syncFragments);
  }

  /* [cap] transcripts (widgets/captures.json). The deck language must match;
     an exact sector match beats the '*' capture. */
  function capture(widget, role) {
    const all = ((data("instr-captures") || {}).captures) || [];
    const lang = IT ? "it" : "en";
    const pool = all.filter((c) => c.widget === widget && c.lang === lang && (!role || c.role === role));
    return pool.find((c) => c.sector === sector.id()) || pool.find((c) => c.sector === "*") || null;
  }

  /* The visible stamp every [cap] widget carries. */
  function stamp(c) {
    if (!c) return "";
    const date = c.date ? new Date(`${c.date}T12:00:00`).toLocaleDateString(IT ? "it-IT" : "en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
    return `${c.model} \u00b7 ${date} \u00b7 ${c.prompt_id}`;
  }

  const ctx = { IT, t, esc, num, int, data, sector, store, capture, stamp };

  window.AITInstruments = {
    IT, t, esc, num, int, data, sector, store, MODES, capture, stamp,
    register(name, factory) { registry.set(name, factory); },
    applyMode,
    modeOf,
    mounted: () => mounted.slice()
  };

  window.addEventListener("DOMContentLoaded", () => {
    mountAll();
    wireReveal();
    document.dispatchEvent(new CustomEvent("instruments:ready"));
  });
})();
