/* 3.3 Document rail [calc] - WIDGETS.md.
 * The sector's real regole/*.md chunks in a row. A question lights its top-k
 * with the EXACT cosine scores; the rest dim. Beat 2 is m3-p5, the question
 * worded far from the documents: it still pulls k chunks, with respectable-
 * looking scores - and an answer arrives anyway.
 * Scores are computed offline at full dimension with Raggy's chunker and
 * embedding model (tools/precompute_retrieval.py) and shipped in JSON. There
 * is no 2D map on purpose: nothing on this surface may be a projection.
 * Colour: retrieval happens AROUND the model -> violet (see the open item on
 * ART-DIRECTION.md in WIDGETS.md); amber marks the question, the signal. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc, num } = I;

  I.register("document-rail", (root) => {
    const host = root.querySelector("[data-rail]");
    const all = I.data("instr-data-retrieval");
    const lang = I.IT ? "it" : "en";
    const LABEL = {
      "m3-p1": t("the words of the documents", "le parole dei documenti"),
      "m3-p5": t("words far from the documents", "parole lontane dai documenti")
    };

    if (!all || !all.sectors) {
      host.innerHTML = `<div class="instr-pending">
        <strong>${esc(t("Scores not computed yet", "Punteggi non ancora calcolati"))}</strong>
        <span>${esc(t("Run tools/precompute_retrieval.py with Raggy's venv, then rebuild. Until then the published deck keeps the old slide.",
          "Eseguire tools/precompute_retrieval.py con il venv di Raggy, poi ricostruire. Fino ad allora il deck pubblicato tiene la slide vecchia."))}</span></div>`;
      return { beats: 0 };
    }

    host.innerHTML = `
      <div class="rl-picks" role="group" aria-label="${esc(t("Question", "Domanda"))}"></div>
      <p class="rl-q"></p>
      <div class="rl-rail"></div>
      <p class="rl-after"></p>
      <p class="instr-src"></p>`;
    const picks = host.querySelector(".rl-picks");
    const qEl = host.querySelector(".rl-q");
    const rail = host.querySelector(".rl-rail");
    const after = host.querySelector(".rl-after");
    const src = host.querySelector(".instr-src");
    let pack = null;
    let qs = [];
    let current = -1;

    const load = () => {
      pack = all.sectors[I.sector.folder()] || null;
      if (!pack) { rail.innerHTML = ""; qEl.textContent = t("No house documents for this sector.", "Nessun documento della casa per questo settore."); qs = []; return; }
      qs = pack.questions.filter((q) => q.lang === lang);
      picks.innerHTML = qs.map((q, i) => `<button type="button" data-q="${i}">${esc(LABEL[q.prompt_id] || q.prompt_id)}</button>`).join("");
      picks.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => show(Number(b.dataset.q))));
      rail.innerHTML = pack.chunks.map((c, i) => `
        <div class="rl-chunk" data-c="${i}">
          <span class="rl-file">${esc(c.file.replace(/\.md$/, ""))}</span>
          <span class="rl-head">${esc(c.heading || c.preview.slice(0, 48))}</span>
          <span class="rl-score"></span>
          <span class="rl-rank"></span>
        </div>`).join("");
      src.textContent = t(`${pack.chunks.length} pieces of the sector's regole/ · ${all.model} · cosine at full dimension · top ${all.k} retrieved, as in Raggy.`,
        `${pack.chunks.length} pezzi di regole/ del settore · ${all.model} · coseno a dimensione piena · i primi ${all.k} recuperati, come in Raggy.`);
    };

    const show = (i) => {
      current = i;
      const q = qs[i];
      picks.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      const tiles = Array.from(rail.querySelectorAll(".rl-chunk"));
      if (!q) {
        qEl.textContent = t("Pick a question.", "Scegliere una domanda.");
        tiles.forEach((el) => { el.className = "rl-chunk"; el.querySelector(".rl-score").textContent = ""; el.querySelector(".rl-rank").textContent = ""; });
        after.textContent = "";
        return;
      }
      const [lq, rq] = I.IT ? ["«", "»"] : ["“", "”"];
      qEl.textContent = `${lq}${q.text}${rq}`;
      const order = q.scores.map((s, k) => [s, k]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
      const top = order.slice(0, all.k);
      tiles.forEach((el, k) => {
        const r = top.indexOf(k);
        el.className = `rl-chunk ${r >= 0 ? "is-top" : "is-dim"}`;
        el.querySelector(".rl-score").textContent = num(q.scores[k], 2);
        el.querySelector(".rl-rank").textContent = r >= 0 ? String(r + 1) : "";
      });
      after.classList.toggle("is-risk", q.prompt_id === "m3-p5");
      after.textContent = q.prompt_id === "m3-p5"
        ? t(`The topic is not in the documents, yet ${all.k} pieces come back anyway - and the model will answer with them.`,
          `L'argomento non è nei documenti, eppure tornano comunque ${all.k} pezzi - e il modello risponderà con quelli.`)
        : t(`The ${all.k} nearest pieces go into the context; the others never reach the model.`,
          `I ${all.k} pezzi più vicini entrano nel contesto; gli altri non arrivano al modello.`);
    };

    I.sector.on(() => { load(); show(current); });
    load();
    // Beat 1: the good question. Beat 2: the one with the wrong words.
    const idx = (pid) => Math.max(0, qs.findIndex((q) => q.prompt_id === pid));
    return { beats: 2, controls: true, set(b) { show(b === 0 ? -1 : b === 1 ? idx("m3-p1") : idx("m3-p5")); } };
  });
})();
