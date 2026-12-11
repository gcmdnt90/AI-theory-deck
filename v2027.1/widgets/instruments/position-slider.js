/* 3.2 Position slider [pub] - WIDGETS.md.
 * Liu et al., "Lost in the Middle: How Language Models Use Long Contexts",
 * TACL 12 (2024); arXiv:2307.03172v3, Table 6: multi-document QA with 20
 * retrieved documents, gpt-3.5-turbo-0613, accuracy by position of the one
 * document that holds the answer. Closed-book (no documents at all): 56.1,
 * Table 1. Only the five measured positions exist: the slider snaps to them
 * and nothing is interpolated.
 * NoLiMa measures degradation with LENGTH, not position - it must not be
 * merged in here (WIDGETS.md). */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc, num } = I;

  const POINTS = [
    { pos: 1, acc: 75.8 },
    { pos: 5, acc: 57.2 },
    { pos: 10, acc: 53.8 },
    { pos: 15, acc: 55.4 },
    { pos: 20, acc: 63.2 }
  ];
  const CLOSED_BOOK = 56.1;
  const N_DOCS = 20;

  // Chart geometry (SVG user units).
  const W = 560, H = 230, PL = 46, PR = 16, PT = 14, PB = 34;
  const YMIN = 50, YMAX = 80;
  const x = (pos) => PL + ((pos - 1) / (N_DOCS - 1)) * (W - PL - PR);
  const y = (acc) => PT + (1 - (acc - YMIN) / (YMAX - YMIN)) * (H - PT - PB);

  I.register("position-slider", (root) => {
    const host = root.querySelector("[data-ps]");
    const pathD = POINTS.map((p, i) => `${i ? "L" : "M"} ${x(p.pos)} ${y(p.acc)}`).join(" ");
    host.innerHTML = `
      <p class="ps-frame">gpt-3.5-turbo-0613 · 2023 · ${esc(t("20 documents", "20 documenti"))}</p>
      <div class="ps-docs" aria-hidden="true">${Array.from({ length: N_DOCS }, (_, i) => `<span data-d="${i + 1}"></span>`).join("")}</div>
      <label class="ps-slider">
        <span>${esc(t("position of the document with the answer", "posizione del documento con la risposta"))}</span>
        <input type="range" min="0" max="${POINTS.length - 1}" step="1" value="0" aria-label="${esc(t("Position", "Posizione"))}">
      </label>
      <svg class="ps-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("Accuracy by position", "Accuratezza per posizione"))}">
        ${[50, 60, 70, 80].map((v) => `<line class="ps-grid" x1="${PL}" x2="${W - PR}" y1="${y(v)}" y2="${y(v)}"/><text class="ps-tick" x="${PL - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join("")}
        ${POINTS.map((p) => `<text class="ps-tick" x="${x(p.pos)}" y="${H - 12}" text-anchor="middle">${p.pos}</text>`).join("")}
        <line class="ps-closed" x1="${PL}" x2="${W - PR}" y1="${y(CLOSED_BOOK)}" y2="${y(CLOSED_BOOK)}"/>
        <text class="ps-closed-label" x="${W - PR}" y="${y(CLOSED_BOOK) - 6}" text-anchor="end">${esc(t("no documents at all", "nessun documento"))} ${num(CLOSED_BOOK)}%</text>
        <path class="ps-line" d="${pathD}"/>
        ${POINTS.map((p, i) => `<circle class="ps-pt" data-i="${i}" cx="${x(p.pos)}" cy="${y(p.acc)}" r="5"/>`).join("")}
        <circle class="ps-cursor" r="9"/>
      </svg>
      <p class="ps-read"><span class="ps-big"></span> <span class="ps-note"></span></p>
      <p class="instr-src">${esc(t("Liu et al., TACL 2024, Table 6 (arXiv:2307.03172v3). Only the five measured positions are shown.",
        "Liu et al., TACL 2024, Tab. 6 (arXiv:2307.03172v3). Solo le cinque posizioni misurate."))}</p>`;

    const input = host.querySelector("input");
    const docs = Array.from(host.querySelectorAll(".ps-docs span"));
    const cursor = host.querySelector(".ps-cursor");
    const big = host.querySelector(".ps-big");
    const note = host.querySelector(".ps-note");
    const pts = Array.from(host.querySelectorAll(".ps-pt"));

    const show = (i) => {
      const p = POINTS[i];
      input.value = String(i);
      docs.forEach((d) => d.classList.toggle("is-gold", Number(d.dataset.d) === p.pos));
      cursor.setAttribute("cx", x(p.pos));
      cursor.setAttribute("cy", y(p.acc));
      pts.forEach((c, k) => c.classList.toggle("is-on", k === i));
      big.textContent = `${t("position", "posizione")} ${p.pos}: ${num(p.acc)}%`;
      const below = p.acc < CLOSED_BOOK;
      note.textContent = below
        ? t("below the score with no documents at all", "sotto il risultato senza alcun documento")
        : (i === 0 ? t("first", "in testa") : i === POINTS.length - 1 ? t("last", "in coda") : "");
      note.classList.toggle("is-risk", below);
    };
    input.addEventListener("input", () => show(Number(input.value)));

    // Beats: first -> middle (under closed-book) -> last.
    const STOPS = [0, 0, 2, 4];
    return { beats: 3, controls: true, set(b) { show(STOPS[b]); } };
  });
})();
