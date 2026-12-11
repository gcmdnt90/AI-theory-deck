/* 5.4 Open questions [struct] - WIDGETS.md.
 * Pick an option; the widget does NOT say where the data goes - it shows which
 * questions to the supplier stay open under that option. Only the local model
 * closes them all: no supplier receives the data. That is the handoff to
 * opening Ollama. The four options remain questions, not guarantees (the M5
 * rule), and the AI Act / GDPR line stays constant under all four (it lives in
 * the slide's footnote, outside the widget). Serves the frozen Q5.9. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  const QUESTIONS = [
    { id: "train", q: t("Is the data used for training?", "I dati vengono usati per l'addestramento?") },
    { id: "keep", q: t("Who keeps the logs, and for how long?", "Chi conserva i log, e per quanto tempo?") },
    { id: "where", q: t("In which country is it processed?", "In quale paese vengono trattati?") },
    { id: "written", q: t("Is it in the contract, or on a help page - and since when?", "È scritto nel contratto o in una pagina di aiuto, e da quando?") }
  ];

  const OPTIONS = [
    { id: "free", name: t("Free app", "App gratuita"),
      lead: t("The answers depend on the supplier's terms of use, and they change.", "Le risposte dipendono dalle condizioni d'uso del fornitore, e cambiano.") },
    { id: "sub", name: t("Subscription", "Abbonamento"),
      lead: t("Work plans may exclude training: it has to be found in writing.", "I piani per il lavoro possono escludere l'addestramento: va trovato per iscritto.") },
    { id: "api", name: t("Paid API", "API a pagamento"),
      lead: t("A contract exists: retention and location are clauses to read.", "Esiste un contratto: conservazione e luogo sono clausole da leggere.") },
    { id: "local", name: t("Local model", "Modello locale"), local: true,
      lead: t("Nothing leaves the laptop: there is no supplier to ask. What remains is how much quality it costs.", "Non esce nulla dal portatile: non c'è un fornitore a cui chiedere. Resta quanta qualità costa.") }
  ];

  I.register("open-questions", (root) => {
    const host = root.querySelector("[data-oq]");
    host.innerHTML = `
      <div class="oq-opts" role="group" aria-label="${esc(t("Option", "Opzione"))}">${OPTIONS.map((o) => `<button type="button" data-o="${o.id}">${esc(o.name)}</button>`).join("")}</div>
      <p class="oq-lead"></p>
      <ul class="oq-list">${QUESTIONS.map((q) => `<li data-q="${q.id}"><span class="oq-mark" aria-hidden="true"></span><span class="oq-q">${esc(q.q)}</span><span class="oq-state"></span></li>`).join("")}</ul>`;

    const btns = Array.from(host.querySelectorAll(".oq-opts button"));
    const items = Array.from(host.querySelectorAll(".oq-list li"));
    const lead = host.querySelector(".oq-lead");
    const OPEN = t("open: ask the supplier", "aperta: da chiedere al fornitore");
    const CLOSED = t("closed: no supplier receives the data", "chiusa: nessun fornitore riceve i dati");

    const show = (i) => {
      const o = OPTIONS[i];
      host.classList.toggle("is-idle", !o);
      btns.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      lead.textContent = o ? o.lead : t("Pick an option.", "Scegliere un'opzione.");
      items.forEach((li) => {
        li.classList.toggle("is-open", !!o && !o.local);
        li.classList.toggle("is-closed", !!o && !!o.local);
        li.querySelector(".oq-state").textContent = o ? (o.local ? CLOSED : OPEN) : "";
      });
    };
    btns.forEach((b, k) => b.addEventListener("click", () => show(k)));
    return { beats: OPTIONS.length, controls: true, set(b) { show(b - 1); } };
  });
})();
