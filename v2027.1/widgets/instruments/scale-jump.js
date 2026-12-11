/* 2.2 Scale jump [pub] - WIDGETS.md.
 * One honest axis: pre-training tokens only.
 *   300 B  - GPT-3, the base of InstructGPT. Brown et al. 2020, §2.1 / Table 2.1:
 *            "All models were trained for a total of 300 billion tokens."
 *   ~15 T  - Llama 3. Llama Team (Meta) 2024, "The Llama 3 Herd of Models", §1:
 *            "a corpus of about 15T multilingual tokens" (405B: 15.6T, §2).
 * Examples and comparisons (steps 2 and 3) are different units and stay on the
 * cards: putting them on this axis would assert something the data does not. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  const A = { tokens: 300e9, name: t("InstructGPT · 2022", "InstructGPT · 2022"), sub: t("base: GPT-3, 2020", "base: GPT-3, 2020"), shown: t("300 billion", "300 miliardi") };
  const B = { tokens: 15e12, name: t("Llama 3 · 2024", "Llama 3 · 2024"), sub: t("“about 15T”", "«circa 15T»"), shown: t("~15 trillion", "~15.000 miliardi") };

  const TICKS = {
    small: { max: 300e9, marks: [0, 100e9, 200e9, 300e9], fmt: (v) => (v ? `${v / 1e9}${t(" B", " mld")}` : "0") },
    large: { max: 15e12, marks: [0, 5e12, 10e12, 15e12], fmt: (v) => (v ? t(`${v / 1e12} T`, `${(v / 1e9).toLocaleString("it-IT")} mld`) : "0") }
  };

  I.register("scale-jump", (root) => {
    const host = root.querySelector("[data-sj]");
    host.innerHTML = `
      <p class="sj-axis-title">${esc(t("Tokens read in pre-training (step 1)", "Token letti nel pre-training (passo 1)"))}</p>
      <div class="sj-plot">
        <div class="sj-row" data-row="a">
          <div class="sj-name"><strong>${esc(A.name)}</strong><span>${esc(A.sub)}</span></div>
          <div class="sj-track"><div class="sj-bar is-a"></div><span class="sj-val">${esc(A.shown)}</span></div>
        </div>
        <div class="sj-row" data-row="b">
          <div class="sj-name"><strong>${esc(B.name)}</strong><span>${esc(B.sub)}</span></div>
          <div class="sj-track"><div class="sj-bar is-b"></div><span class="sj-val">${esc(B.shown)}</span></div>
        </div>
        <div class="sj-ticks"></div>
      </div>
      <p class="sj-ratio"><span>×50</span> ${esc(t("on the same axis", "sullo stesso asse"))}</p>
      <p class="instr-src">${esc(t("Brown et al. 2020, Table 2.1 · Llama Team (Meta) 2024, §1. Pre-training tokens only: examples and comparisons are other units.",
        "Brown et al. 2020, Tab. 2.1 · Llama Team (Meta) 2024, §1. Solo token di pre-training: esempi e confronti sono altre unità."))}</p>`;

    const barA = host.querySelector(".sj-bar.is-a");
    const barB = host.querySelector(".sj-bar.is-b");
    const rowB = host.querySelector('[data-row="b"]');
    const valA = host.querySelector('[data-row="a"] .sj-val');
    const ticks = host.querySelector(".sj-ticks");
    const ratio = host.querySelector(".sj-ratio");

    const scale = (key) => {
      const s = TICKS[key];
      ticks.innerHTML = s.marks.map((v) =>
        `<span style="left:${(v / s.max) * 100}%">${esc(s.fmt(v))}</span>`).join("");
      barA.style.width = `${(A.tokens / s.max) * 100}%`;
      barB.style.width = key === "large" ? "100%" : "0%";
      const frac = (A.tokens / s.max) * 100;
      // A full-width bar carries its label inside; a sliver carries it outside.
      valA.classList.toggle("is-inside", frac > 80);
      valA.style.left = frac > 80 ? `calc(${frac}% - 10px)` : `calc(${frac}% + 8px)`;
    };

    return {
      beats: 2,
      set(b) {
        scale(b >= 1 ? "large" : "small");
        rowB.classList.toggle("is-on", b >= 1);
        ratio.classList.toggle("is-on", b >= 2);
      }
    };
  });
})();
