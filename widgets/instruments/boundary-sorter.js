/* 2.1 Boundary sorter [struct] - WIDGETS.md.
 * The levels test applied to seven real changes, shown as a carousel. Each card
 * snaps to the level it touches:
 *   micro (cyan)   - changes the model (its weights);
 *   meso  (violet) - changes what the model is given, or how its output is drawn;
 *   macro (green)  - touches neither: the judgement of the person using it,
 *                    before the prompt (what goes around the model) or after
 *                    it (the check on the output).
 * Structural claim: nothing here is measured, it is the definition of the
 * three levels applied six times. The order is shuffled on purpose (three
 * meso, two macro, two micro) so the room cannot guess by position.
 * Beat k sorts card k and centres it; the next card already peeks on the
 * right, unsorted, so the speaker can ask the room before clicking. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  const ITEMS = [
    { level: "meso",
      label: t("Add a file to a Project", "Aggiungere un file a un Progetto"),
      why: t("it enters the context when the project opens", "entra nel contesto quando il progetto si apre") },
    { level: "macro",
      label: t("Decide which documents to give the model, and which not", "Decidere quali documenti dare al modello, e quali no"),
      why: t("a judgement made before the prompt, on what surrounds the model", "un giudizio prima del prompt, su ciò che sta intorno al modello") },
    { level: "micro",
      label: t("Switch to another model", "Cambiare modello"),
      why: t("other weights, other training: everything else stays the same", "altri pesi, altro addestramento: tutto il resto resta uguale") },
    { level: "meso",
      label: t("Raise the temperature", "Alzare la temperatura"),
      why: t("changes how the next token is drawn; the weights are the same (module 1)", "cambia come si pesca il token successivo; i pesi sono gli stessi (modulo 1)") },
    { level: "micro",
      label: t("Fine-tune on the company's examples", "Fare fine-tuning sugli esempi dell'azienda"),
      why: t("the weights are updated: it is a different model afterwards", "i pesi vengono aggiornati: dopo, è un altro modello") },
    { level: "macro",
      label: t("Check the figures against the price list before sending", "Controllare le cifre contro il listino prima dell'invio"),
      why: t("model and context stay the same: a person does it, afterwards", "modello e contesto restano uguali: lo fa una persona, dopo") },
    { level: "meso",
      label: t("Add a tool", "Aggiungere uno strumento"),
      why: t("a description in the context, and a function outside the model", "una descrizione nel contesto e una funzione fuori dal modello") }
  ];
  const LEVELS = ["micro", "meso", "macro"];
  const VERDICT = {
    micro: t("changes the model", "cambia il modello"),
    meso: t("changes what it is given", "cambia ciò che riceve"),
    macro: t("changes the user's judgement", "cambia il giudizio di chi lo usa")
  };

  I.register("boundary-sorter", (root) => {
    const row = root.querySelector("[data-bs-row]");
    row.classList.add("bs-carousel");
    row.innerHTML = `
      <div class="bs-track">${ITEMS.map((it, i) => `
        <button type="button" class="bs-chip" data-i="${i}" aria-pressed="false">
          <span class="bs-verdict is-${it.level}"><b>${it.level}</b> ${esc(VERDICT[it.level])}</span>
          <span class="bs-label">${esc(it.label)}</span>
          <span class="bs-why">${esc(it.why)}</span>
        </button>`).join("")}
      </div>`;
    // Tally under the test, one pill per level: fills as the cards are sorted.
    const q = root.querySelector(".instr-q");
    const tally = document.createElement("p");
    tally.className = "bs-tally";
    tally.innerHTML = LEVELS.map((l) => `<span class="is-${l}">${l} <b data-n="${l}">0</b></span>`).join("");
    if (q) q.insertAdjacentElement("afterend", tally);

    const chips = Array.from(row.querySelectorAll(".bs-chip"));
    const sorted = new Set();
    let centre = 0;

    const paint = () => {
      chips.forEach((c, i) => {
        const off = i - centre;
        const on = sorted.has(i);
        c.style.setProperty("--off", String(off));
        c.classList.toggle("is-centre", off === 0);
        c.classList.toggle("is-side", Math.abs(off) === 1);
        c.classList.toggle("is-away", Math.abs(off) > 1);
        c.classList.toggle("is-sorted", on);
        LEVELS.forEach((l) => c.classList.toggle(`to-${l}`, on && ITEMS[i].level === l));
        c.setAttribute("aria-pressed", String(on));
        c.tabIndex = Math.abs(off) > 1 ? -1 : 0;
      });
      LEVELS.forEach((l) => {
        const n = ITEMS.filter((it, i) => sorted.has(i) && it.level === l).length;
        tally.querySelector(`[data-n="${l}"]`).textContent = String(n);
      });
    };

    // Explored on the site: a side card comes to the centre, the centre card
    // flips between sorted and not.
    chips.forEach((c, i) => c.addEventListener("click", () => {
      if (i !== centre) centre = i;
      else if (sorted.has(i)) sorted.delete(i);
      else sorted.add(i);
      paint();
    }));

    return {
      beats: ITEMS.length,
      set(b) {
        sorted.clear();
        for (let i = 0; i < b; i += 1) sorted.add(i);
        centre = b === 0 ? 0 : b - 1;
        paint();
      }
    };
  });
})();
