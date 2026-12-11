/* 2.3 Prompted half [cap] - WIDGETS.md.
 * Two screen recordings side by side, each above the card it illustrates:
 *   trained  - the "thinking" switch turned on: deliberation from training;
 *   prompted - a model with no reasoning mode, asked in the prompt to list
 *              the criteria first and then decide: deliberation bought with words.
 * The media are illustrative animations (generated, provenance class "ill",
 * not recordings of a real product), dropped in assets/ (paths in each
 * <figure data-src>). Video, GIF, WebM or a still image all work. A
 * missing file shows its expected path instead of a broken frame, and the
 * published build keeps the old slide while any is missing (data-requires).
 * It deliberately does NOT compare two models on the same question: that is
 * demo D2, in this module.
 * Replaces initReasoningWidget (PNG swap), whose "we supply an external
 * scaffold" copy broke the no-first-person-plural rule ratified in M5. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;
  const VIDEO = /\.(mp4|webm|mov)(\?.*)?$/i;

  I.register("prompted-half", (root) => {
    const slots = Array.from(root.querySelectorAll("[data-ph-slot]"));
    const cards = Array.from(root.querySelectorAll("[data-ph-card]"));
    const players = {};

    slots.forEach((fig) => {
      const key = fig.dataset.phSlot;
      const src = fig.dataset.src || "";
      const missing = () => {
        fig.classList.add("is-missing");
        fig.innerHTML = `<span class="ph-missing">${esc(t("animation to add:", "animazione da aggiungere:"))}<code>${esc(src || "?")}</code></span>`;
      };
      if (!src) { missing(); return; }
      if (VIDEO.test(src)) {
        const v = document.createElement("video");
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
        v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
        v.addEventListener("error", missing, { once: true });
        v.src = src;
        fig.appendChild(v);
        players[key] = v;
      } else {
        const img = document.createElement("img");
        img.alt = key;
        img.addEventListener("error", missing, { once: true });
        img.src = src;
        fig.appendChild(img);
        players[key] = img;
      }
    });

    // A GIF restarts when its src is re-assigned; a video when rewound.
    const restart = (key) => {
      const p = players[key];
      if (!p || p.closest(".is-missing")) return;
      if (p.tagName === "VIDEO") { try { p.currentTime = 0; p.play().catch(() => {}); } catch (e) { /* not loaded */ } }
      else if (/\.gif(\?.*)?$/i.test(p.src)) { const s = p.src; p.src = ""; p.src = s; }
    };
    const pause = (key) => { const p = players[key]; if (p && p.tagName === "VIDEO") p.pause(); };

    const ORDER = ["trained", "prompted"];
    let shown = -1;
    return {
      beats: 2,
      set(b) {
        ORDER.forEach((key, i) => {
          const on = b >= i + 1;
          root.querySelectorAll(`[data-ph-slot="${key}"], [data-ph-card="${key}"]`).forEach((el) => el.classList.toggle("is-on", on));
          if (!on) pause(key);
        });
        // Only the side that has just been switched on restarts.
        if (b >= 1 && b !== shown) restart(ORDER[b - 1]);
        shown = b;
      }
    };
  });
})();
