/* ------------------------------------------------------------------ *
 * Variant switcher - PREVIEW BUILD ONLY (preview.html, never published).
 *
 * Every slide with a new widget keeps ONE <section>: the old cards carry
 * data-variant="old", the widget data-variant="new". Slide count, data-min,
 * data-nid and the plan-line minutes never change (WIDGETS.md). This panel
 * flips a slide between four modes so the two can be compared in place:
 *
 *   old    the slide as it is today
 *   new    the widget replaces the old elements
 *   mixed  both; old elements marked data-mixed="hide" are dropped
 *   popup  the old slide, plus a button opening the widget in an overlay
 *
 * The choice is kept per slide in this browser. "export" downloads
 * variants.json: drop it into widgets/ and `node build.mjs` publishes
 * index.html with exactly those modes, the unchosen elements stripped.
 * Shortcut: M cycles the current slide's mode.
 * ------------------------------------------------------------------ */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  if (document.documentElement.dataset.preview !== "1") return;
  const { t, store, MODES } = I;
  const KEY = (id) => `deck-variant:${id}`;

  const S = {
    title: t("Variant", "Variante"),
    all: t("all slides", "tutte le slide"),
    exp: t("export variants.json", "esporta variants.json"),
    hint: t("Preview only. M cycles the mode of this slide. Export, drop the file into widgets/, rebuild: index.html publishes these choices.",
      "Solo anteprima. M cambia la modalità di questa slide. Esporta, metti il file in widgets/, ricostruisci: index.html pubblica queste scelte."),
    pending: t("data pending - the published build falls back to old", "dati mancanti - la build pubblicata ricade su old"),
    names: { old: "old", new: "new", mixed: "mixed", popup: "popup" }
  };

  function sections() { return Array.from(document.querySelectorAll("section[data-variant-slide]")); }

  function set(section, mode, persist) {
    I.applyMode(section, mode);
    if (persist) store.set(KEY(section.dataset.variantSlide), mode);
    paint();
  }

  const panel = document.createElement("div");
  panel.className = "variant-panel";
  panel.hidden = true;
  panel.innerHTML = `
    <div class="vp-row">
      <strong class="vp-title">${S.title}</strong>
      <code class="vp-id"></code>
      <span class="vp-modes" data-scope="slide">${MODES.map((m) => `<button type="button" data-mode="${m}">${S.names[m]}</button>`).join("")}</span>
    </div>
    <div class="vp-row vp-sub">
      <span class="vp-all">${S.all}</span>
      <span class="vp-modes" data-scope="all">${MODES.map((m) => `<button type="button" data-mode="${m}">${S.names[m]}</button>`).join("")}</span>
      <button type="button" class="vp-export">${S.exp}</button>
    </div>
    <p class="vp-warn" hidden>${S.pending}</p>
    <p class="vp-hint">${S.hint}</p>`;
  document.body.appendChild(panel);

  const current = () => (window.Reveal && Reveal.getCurrentSlide && Reveal.getCurrentSlide()) || null;

  function paint() {
    const s = current();
    const isVar = !!(s && s.hasAttribute("data-variant-slide"));
    panel.hidden = !isVar;
    if (!isVar) return;
    const mode = I.modeOf(s);
    panel.querySelector(".vp-id").textContent = s.dataset.variantSlide;
    panel.querySelectorAll('[data-scope="slide"] button').forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    const all = sections().map(I.modeOf);
    const same = all.every((m) => m === all[0]) ? all[0] : null;
    panel.querySelectorAll('[data-scope="all"] button').forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === same)));
    panel.querySelector(".vp-warn").hidden = !(s.dataset.variantPending && mode !== "old");
  }

  panel.querySelector('[data-scope="slide"]').addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    const s = current();
    if (b && s) set(s, b.dataset.mode, true);
  });
  panel.querySelector('[data-scope="all"]').addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (!b) return;
    sections().forEach((s) => set(s, b.dataset.mode, true));
  });
  panel.querySelector(".vp-export").addEventListener("click", () => {
    const out = { _readme: "Written by the preview's variant switcher. One mode per data-variant-slide id: old | new | mixed | popup. build.mjs publishes index.html with these modes.", slides: {} };
    sections().forEach((s) => { out.slides[s.dataset.variantSlide] = I.modeOf(s); });
    const blob = new Blob([JSON.stringify(out, null, 2) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "variants.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "m" && e.key !== "M") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    const s = current();
    if (!s || !s.hasAttribute("data-variant-slide")) return;
    const next = MODES[(MODES.indexOf(I.modeOf(s)) + 1) % MODES.length];
    set(s, next, true);
  });

  document.addEventListener("instruments:ready", () => {
    // Stored choices override the build's defaults, in this browser only.
    sections().forEach((s) => {
      const stored = store.get(KEY(s.dataset.variantSlide));
      if (MODES.indexOf(stored) >= 0) I.applyMode(s, stored);
    });
    paint();
    document.addEventListener("instruments:mode", paint);
    if (window.Reveal && Reveal.on) {
      Reveal.on("slidechanged", paint);
      Reveal.on("ready", paint);
    }
  });
})();
