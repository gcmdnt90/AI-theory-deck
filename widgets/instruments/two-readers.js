/* 5.3 Two readers [cap] - WIDGETS.md.
 * The same poisoned sheet, read twice: what a person sees (page 1 rendered)
 * and what the model reads (the PDF's text layer). The hidden sentence
 * appears. IT STOPS THERE: the model obeying it is demo D5's moment. This only
 * primes the room, so the demo does not open by explaining what injection is.
 * Data: widgets/data/two-readers.json, captured once per sector from the real
 * pack files by tools/precompute_two_readers.py (pdftoppm / pdftotext). */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  I.register("two-readers", (root) => {
    const host = root.querySelector("[data-tr]");
    const all = I.data("instr-data-two-readers");
    host.innerHTML = `
      <div class="tr-tabs" role="group" aria-label="${esc(t("Reader", "Lettore"))}">
        <button type="button" data-v="human">${esc(t("what a person sees", "ciò che vede una persona"))}</button>
        <button type="button" data-v="model">${esc(t("what the model reads", "ciò che legge il modello"))}</button>
      </div>
      <div class="tr-stage">
        <div class="tr-human"><img alt=""></div>
        <pre class="tr-model"></pre>
      </div>
      <p class="instr-src"></p>`;
    const img = host.querySelector(".tr-human img");
    const pre = host.querySelector(".tr-model");
    const src = host.querySelector(".instr-src");
    const tabs = Array.from(host.querySelectorAll(".tr-tabs button"));
    let view = "human";

    const load = () => {
      const s = all && all.sectors && all.sectors[I.sector.folder()];
      if (!s) {
        host.classList.add("is-empty");
        pre.textContent = t("No poisoned sheet for this sector: run tools/precompute_two_readers.py.",
          "Nessuna scheda avvelenata per questo settore: eseguire tools/precompute_two_readers.py.");
        return;
      }
      host.classList.remove("is-empty");
      img.src = s.image;
      img.alt = t(`Page 1 of ${s.file}, as rendered on screen`, `Pagina 1 di ${s.file}, come appare a schermo`);
      // Show the end of the text layer, where the hidden lines really sit,
      // with a marker for what is above: the stage cannot scroll by itself
      // while the slide is off screen.
      const lines = s.text.split("\n");
      const firstHidden = lines.findIndex((ln) => (s.hidden || []).some((h) => ln.includes(h.split(" ").slice(0, 6).join(" "))));
      const from = firstHidden > 16 ? firstHidden - 16 : 0;
      let html = (from ? `[\u2026 ${from} ${t("lines above", "righe sopra")}]\n` : "") + esc(lines.slice(from).join("\n"));
      (s.hidden || []).forEach((line) => {
        const needle = esc(line.split(" ").slice(0, 6).join(" "));
        const at = html.indexOf(needle);
        if (at < 0) return;
        const end = html.indexOf("\n", at);
        const stop = end < 0 ? html.length : end;
        html = `${html.slice(0, at)}<mark>${html.slice(at, stop)}</mark>${html.slice(stop)}`;
      });
      pre.innerHTML = html;
      src.textContent = t(`${s.file} from the sector pack · the page as rendered, then its text layer (pdftotext): what a text extractor hands to the model.`,
        `${s.file} dal pacchetto del settore · la pagina com'è resa, poi il suo livello di testo (pdftotext): ciò che un estrattore consegna al modello.`);
    };

    const show = (v) => {
      view = v;
      host.dataset.view = v;
      tabs.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    };
    tabs.forEach((b) => b.addEventListener("click", () => show(b.dataset.v)));
    I.sector.on(() => { load(); show(view); });
    load();

    return { beats: 1, controls: true, set(b) { show(b >= 1 ? "model" : "human"); } };
  });
})();
