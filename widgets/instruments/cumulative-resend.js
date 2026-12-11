/* 3.1 Cumulative re-send [calc] - WIDGETS.md.
 * What a model receives on every request, turn by turn, as a stacked bar -
 * the same breakdown a context meter shows (system prompt, tools, standing
 * rules, earlier conversation, the new message, the reply). Every count is
 * computed in the browser with the cl100k engine the deck already ships.
 * The window is fixed at 4,096 tokens - gpt-3.5-turbo in 2023, where the
 * window holds the question AND the reply - and drawn as a red line at that
 * value of the axis. The axis grows step by step with the bars, so the line
 * moves down as the chart grows but never moves relative to the bars.
 * Turn 1 pastes the selected sector's real files (demo-data/<sector>/), turn 4
 * one more file; plan() picks which per sector so that request 3 fits and
 * request 4 does not. From there the oldest turns are cut: the system prompt,
 * the tools and the standing rules are re-sent every time and never cut.
 * The system prompt and the two tool definitions are illustrative text
 * written for this widget; the standing rules are the sector's m4-p2 text. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc, int } = I;

  const TURNS = I.IT ? [
    ["Ti incollo qui sotto le regole interne e alcuni documenti di lavoro. Riassumi le regole in cinque punti.",
     "Ecco i cinque punti principali delle regole interne.\n1. Stabilisce l'ambito: a quali schede si applica e chi le compila.\n2. Definisce una scala interna, con i livelli descritti uno per uno.\n3. Elenca i campi che ogni scheda deve contenere e il formato di ciascuno.\n4. Indica come trattare un dato mancante o incerto, con una dicitura fissa.\n5. Stabilisce chi valida la scheda prima che venga usata."],
    ["Quali campi sono obbligatori?",
     "Sono obbligatori tutti i campi elencati nella sezione sulla struttura della scheda: il riferimento interno, la data, la classe secondo la scala, la descrizione e la validazione. Il documento precisa che nessun campo resta vuoto: quando il dato manca si scrive la dicitura prevista per i casi non determinati, così chi legge distingue un dato assente da una dimenticanza."],
    ["Fammi un esempio di scheda compilata correttamente.",
     "Riferimento interno: 2026-014\nData: 12 settembre 2026\nClasse: livello 2 della scala interna\nDescrizione: oggetto conforme alla specifica, con due osservazioni minori annotate nel campo note; nessuna delle due modifica la classe.\nNote: osservazione 1 sul formato dei dati di ingresso; osservazione 2 sulla documentazione allegata, incompleta nella seconda pagina.\nValidazione: in attesa della funzione responsabile.\nL'esempio segue l'ordine dei campi indicato dal documento e usa soltanto i livelli della scala interna."],
    ["Ti incollo anche questo file. Che cosa succede se un dato manca?",
     "Il campo non si lascia vuoto e non si stima: si scrive la dicitura prevista per i dati non determinati. Se il dato mancante è necessario per assegnare la classe, la scheda resta in bozza e non passa alla validazione finché il dato non viene recuperato o la mancanza non viene motivata nel campo note."],
    ["Riscrivi l'esempio con un dato mancante.",
     "Riferimento interno: 2026-014\nData: 12 settembre 2026\nClasse: NON DETERMINATO\nDescrizione: oggetto verificato solo in parte; il dato necessario per la classe non è disponibile.\nNote: il documento di origine non riporta la misura richiesta; richiesta inoltrata al fornitore il 12 settembre.\nValidazione: sospesa, la scheda resta in bozza.\nLa classe non è stimata: è dichiarata non determinata, come chiede il documento."],
    ["Chi deve validare la scheda?",
     "Il documento affida la validazione alla funzione responsabile indicata nella sezione finale, non a chi ha compilato la scheda. Chi compila può proporre la classe; chi valida la conferma o la corregge e firma. Una scheda senza validazione resta una bozza e non va usata verso l'esterno."],
    ["Prepara una checklist per chi compila le schede.",
     "Checklist per la compilazione.\n1. Il riferimento interno segue il formato previsto.\n2. La data è quella della verifica, non della trascrizione.\n3. La classe usa solo i livelli della scala interna.\n4. Ogni livello assegnato ha una motivazione nella descrizione.\n5. Nessun campo è vuoto: i dati assenti hanno la dicitura prevista.\n6. Le note spiegano ogni dato mancante e chi lo sta recuperando.\n7. Le osservazioni minori non cambiano la classe se il documento non lo prevede.\n8. La scheda è salvata in bozza finché non è validata.\n9. La validazione è della funzione responsabile, non di chi compila.\n10. La versione del documento di riferimento è indicata in fondo."],
    ["Accorciala a sei voci.",
     "1. Riferimento e data nel formato previsto.\n2. Classe solo dalla scala interna, motivata.\n3. Nessun campo vuoto: dicitura per i dati assenti.\n4. Ogni mancanza spiegata nelle note.\n5. Bozza fino alla validazione.\n6. Valida la funzione responsabile, non chi compila."],
    ["Traducila in inglese.",
     "1. Reference and date in the required format.\n2. Class from the internal scale only, with a reason.\n3. No empty field: the fixed wording for missing data.\n4. Every gap explained in the notes.\n5. Draft until validated.\n6. Validated by the responsible function, not by the person filling it in."],
    ["Riassumi tutto quello che si è deciso in questa conversazione.",
     "Si è partiti dal documento interno e se ne sono estratti cinque punti. Si sono fissati i campi obbligatori e la regola per i dati mancanti: dicitura fissa, nessuna stima, scheda in bozza. Si sono prodotti due esempi, uno completo e uno con un dato mancante. La validazione spetta alla funzione responsabile. Infine si è preparata una checklist, ridotta a sei voci e tradotta in inglese."]
  ] : [
    ["I am pasting the house rules and some working documents below. Summarise the rules in five points.",
     "Here are the five main points of the house rules.\n1. It sets the scope: which sheets it applies to and who fills them in.\n2. It defines an internal scale, with each level described.\n3. It lists the fields every sheet must contain and the format of each.\n4. It says how to handle missing or uncertain data, with fixed wording.\n5. It sets who validates the sheet before it is used."],
    ["Which fields are mandatory?",
     "Every field listed in the section on the structure of the sheet is mandatory: internal reference, date, class on the scale, description and validation. The document states that no field is left empty: when a value is missing, the fixed wording for undetermined cases is written instead, so a reader can tell an absent value from an oversight."],
    ["Give me an example of a correctly completed sheet.",
     "Internal reference: 2026-014\nDate: 12 September 2026\nClass: level 2 of the internal scale\nDescription: item compliant with the specification, with two minor observations recorded in the notes; neither changes the class.\nNotes: observation 1 on the format of the input data; observation 2 on the attached documentation, incomplete on page two.\nValidation: pending, responsible function.\nThe example follows the order of fields set by the document and uses only the levels of the internal scale."],
    ["I am pasting this file too. What happens if a value is missing?",
     "The field is not left empty and not estimated: the fixed wording for undetermined data is written. If the missing value is needed to assign the class, the sheet stays a draft and does not go to validation until the value is recovered or the gap is explained in the notes."],
    ["Rewrite the example with one value missing.",
     "Internal reference: 2026-014\nDate: 12 September 2026\nClass: NOT DETERMINED\nDescription: item only partly checked; the value needed for the class is not available.\nNotes: the source document does not report the required measurement; request sent to the supplier on 12 September.\nValidation: suspended, the sheet stays a draft.\nThe class is not estimated: it is declared undetermined, as the document requires."],
    ["Who has to validate the sheet?",
     "The document gives validation to the responsible function named in its final section, not to the person who filled the sheet in. Whoever fills it in may propose the class; whoever validates confirms or corrects it and signs. A sheet without validation remains a draft and is not used externally."],
    ["Prepare a checklist for whoever fills in the sheets.",
     "Checklist for filling in a sheet.\n1. The internal reference follows the required format.\n2. The date is the date of the check, not of the transcription.\n3. The class uses only the levels of the internal scale.\n4. Every level assigned has a reason in the description.\n5. No field is empty: absent data carries the fixed wording.\n6. The notes explain every missing value and who is recovering it.\n7. Minor observations do not change the class unless the document says so.\n8. The sheet is saved as a draft until validated.\n9. Validation belongs to the responsible function, not to whoever filled it in.\n10. The version of the reference document is stated at the bottom."],
    ["Cut it down to six items.",
     "1. Reference and date in the required format.\n2. Class from the internal scale only, with a reason.\n3. No empty field: fixed wording for absent data.\n4. Every gap explained in the notes.\n5. Draft until validated.\n6. Validated by the responsible function, not by whoever filled it in."],
    ["Translate it into Italian.",
     "1. Riferimento e data nel formato previsto.\n2. Classe solo dalla scala interna, motivata.\n3. Nessun campo vuoto: dicitura per i dati assenti.\n4. Ogni mancanza spiegata nelle note.\n5. Bozza fino alla validazione.\n6. Valida la funzione responsabile, non chi compila."],
    ["Summarise everything decided in this conversation.",
     "The conversation started from the internal document, from which five points were drawn. The mandatory fields were set, with the rule for missing data: fixed wording, no estimate, draft status. Two examples were produced, one complete and one with a value missing. Validation belongs to the responsible function. Finally a checklist was written, cut to six items and translated into Italian."]
  ];

  const WINDOW = 4096;
  const PASTE_AT = [0, 3];   // turn 1 and turn 4 carry pasted files

  const SYSTEM = t(
    "You are an assistant for the staff of a small company. Answer in English, clearly and briefly. When a question concerns internal documents, rely only on the documents provided in the conversation and name the file each piece of information comes from. If something is not in the documents, say so instead of estimating it. Never invent figures, dates, names or references. When you produce tables or lists, use a format that can be pasted into a spreadsheet. Do not send messages or change files without explicit confirmation from the person writing. If a request is ambiguous, ask one clarifying question before going ahead. Today's date: 12 September 2026.",
    "Sei un assistente per il personale di una piccola impresa. Rispondi in italiano, in modo chiaro e conciso. Quando una domanda riguarda documenti interni, basati solo sui documenti forniti nella conversazione e indica il file da cui prendi ogni informazione. Se un'informazione non c'è, dillo invece di stimarla. Non inventare mai cifre, date, nomi o riferimenti. Quando produci tabelle o elenchi, usa un formato che si possa incollare in un foglio di calcolo. Non inviare messaggi e non modificare file senza una conferma esplicita di chi scrive. Se una richiesta è ambigua, fai una domanda di chiarimento prima di procedere. Data di oggi: 12 settembre 2026.");
  const TOOLS = JSON.stringify([
    { type: "function", function: { name: "search_documents", description: t("Search the company's documents and return the most relevant passages.", "Cerca nei documenti dell'azienda e restituisce i passaggi più pertinenti."), parameters: { type: "object", properties: { query: { type: "string", description: t("What to look for", "Che cosa cercare") }, max_results: { type: "integer", description: t("How many passages", "Quanti passaggi") } }, required: ["query"] } } },
    { type: "function", function: { name: "read_file", description: t("Read a file from the shared folder.", "Legge un file della cartella condivisa."), parameters: { type: "object", properties: { path: { type: "string", description: t("Path of the file", "Percorso del file") } }, required: ["path"] } } }
  ], null, 2);

  // Bottom to top, as they are stacked. "cut" sits above the bar.
  const PARTS = [
    { k: "sys", label: t("system prompt", "prompt di sistema") },
    { k: "tools", label: t("tools", "strumenti") },
    { k: "rules", label: t("standing rules", "regole permanenti") },
    { k: "hist", label: t("earlier conversation", "conversazione precedente") },
    { k: "new", label: t("new message (+ files)", "messaggio nuovo (+ file)") },
    { k: "reply", label: t("reply", "risposta") },
    { k: "cut", label: t("cut: does not fit", "tagliato: non ci sta") }
  ];

  // The sector's standing rules: demo prompt m4-p2, the same text 4.x shows.
  function rulesText() {
    const db = I.data("demo-prompts") || {};
    for (const d of db.demos || []) {
      const p = (d.prompts || []).find((x) => x.id === "m4-p2");
      if (!p) continue;
      const v = (p.variants || {})[I.sector.id()];
      const src = typeof v === "string" ? { text: v, text_it: v } : (v || p);
      return (I.IT ? src.text_it || src.text : src.text || src.text_it) || "";
    }
    return "";
  }

  // The sector's pasteable files: house rules first, then working documents.
  function sectorFiles() {
    const files = I.data("demo-files") || {};
    const bag = files[I.sector.folder()] || {};
    const pick = (re) => Object.keys(bag).filter((k) => re.test(k)).sort();
    return {
      rules: pick(/^regole\/.+\.md$/).map((k) => ({ name: k.split("/").pop(), text: bag[k] })),
      pool: pick(/^demo\/(catena\/)?[^/]+\.md$/).map((k) => ({ name: k.split("/").pop(), text: bag[k] }))
    };
  }
  const pasted = (docs) => docs.map((d) => `--- ${d.name} ---\n${d.text}`).join("\n\n");

  /* Choose what turn 1 and turn 4 paste so that request 3 fits the window and
     request 4 does not, with the widest margin on both sides. A request is
     the fixed part + the history + the new message + its reply (in 2023 the
     window held the reply too). Exhaustive over the working documents. */
  function plan(files, count, fixed) {
    const per = TURNS.map(([u, a]) => ({ u: count(u), a: count(a) }));
    const n = files.pool.length;
    const tok = files.pool.map((d) => count(pasted([d])));
    const rulesTok = files.rules.length ? count(pasted(files.rules)) : 0;
    let best = null;
    for (let mask = 0; mask < (1 << n); mask += 1) {
      let t1 = per[0].u + rulesTok;
      for (let i = 0; i < n; i += 1) if (mask & (1 << i)) t1 += tok[i];
      const req3 = fixed + t1 + per[0].a + per[1].u + per[1].a + per[2].u + per[2].a;
      if (req3 > WINDOW) continue;
      for (let f = 0; f < n; f += 1) {
        if (mask & (1 << f)) continue;
        const req4 = req3 + per[3].u + tok[f] + per[3].a;
        if (req4 <= WINDOW) continue;
        const margin = Math.min(WINDOW - req3, req4 - WINDOW);
        if (!best || margin > best.margin) best = { margin, mask, f, req3, req4 };
      }
    }
    if (!best) return null;
    return {
      t1: files.rules.concat(files.pool.filter((_, i) => best.mask & (1 << i))),
      t4: [files.pool[best.f]],
      req3: best.req3,
      req4: best.req4
    };
  }
  if (typeof window !== "undefined") window.__aitCrPlan = { plan, sectorFiles, rulesText, TURNS, WINDOW, SYSTEM, TOOLS };

  const niceStep = (max) => {
    const raw = max / 4;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw);
  };

  I.register("cumulative-resend", (root) => {
    const host = root.querySelector("[data-cr]");
    const bpe = window.AITBpe;
    if (!bpe) { host.textContent = t("Tokenizer not loaded.", "Tokenizer non caricato."); return { beats: 0 }; }
    const count = (s) => bpe.tokenize(s).length;

    host.innerHTML = `
      <div class="cr-top">
        <p class="cr-turn"><span class="cr-k"></span> <span class="cr-q"></span></p>
      </div>
      <p class="cr-what">${esc(t("Each bar is one request: everything the model receives, and writes, on that turn.", "Ogni barra è una richiesta: tutto ciò che il modello riceve, e scrive, in quel turno."))}</p>
      <div class="cr-plot">
        <div class="cr-axis"></div>
        <div class="cr-chart"><div class="cr-grid"></div><div class="cr-bars"></div><div class="cr-line"><span></span></div></div>
      </div>
      <ul class="cr-legend">${PARTS.map((p) => `<li><i class="cr-sw cr-${p.k}"></i>${esc(p.label)}</li>`).join("")}</ul>
      <div class="cr-meters">
        <p><span>${esc(t("this request", "questa richiesta"))}</span><b data-o="now"></b></p>
        <p><span>${esc(t("free space", "spazio libero"))}</span><b data-o="free"></b></p>
        <p class="cr-total"><span>${esc(t("tokens paid so far", "token pagati finora"))}</span><b data-o="tot"></b></p>
      </div>
      <input class="cr-range" type="range" min="1" max="10" value="1" aria-label="${esc(t("Turn", "Turno"))}">
      <p class="instr-src"></p>`;

    const bars = host.querySelector(".cr-bars");
    const grid = host.querySelector(".cr-grid");
    const axis = host.querySelector(".cr-axis");
    const line = host.querySelector(".cr-line");
    const range = host.querySelector(".cr-range");
    const src = host.querySelector(".instr-src");
    let turn = 1;
    let model = null;

    const rebuild = () => {
      const fixedParts = { sys: count(SYSTEM), tools: count(TOOLS), rules: count(rulesText()) };
      const fixed = fixedParts.sys + fixedParts.tools + fixedParts.rules;
      const files = sectorFiles();
      const p = plan(files, count, fixed);
      const t1 = p ? p.t1 : files.rules;
      const t4 = p ? p.t4 : [];
      const perTurn = TURNS.map(([u, a], i) => {
        const docs = i === PASTE_AT[0] ? t1 : i === PASTE_AT[1] ? t4 : [];
        const user = docs.length ? `${u}\n\n${pasted(docs)}` : u;
        return { user: count(user), reply: count(a), q: u, files: docs.map((d) => d.name) };
      });
      model = { perTurn, fixedParts, fixed };
      const names = (list) => list.map((d) => d.name).join(", ");
      src.textContent = t(
        `Illustrative conversation on the selected sector's real files${t1.length ? `: turn 1 pastes ${names(t1)}` : ""}${t4.length ? `; turn 4 ${names(t4)}` : ""}. System prompt and tools are illustrative text; the rules are the sector's. Tokens counted with cl100k_base, in the browser. Window: gpt-3.5-turbo, 2023, question and reply together.`,
        `Conversazione illustrativa sui file veri del settore scelto${t1.length ? `: il turno 1 incolla ${names(t1)}` : ""}${t4.length ? `; il turno 4 ${names(t4)}` : ""}. Prompt di sistema e strumenti sono testo illustrativo; le regole sono quelle del settore. Token contati con cl100k_base, nel browser. Finestra: gpt-3.5-turbo, 2023, domanda e risposta insieme.`);
    };

    /* Request k: fixed part + turns 1..k-1 + the new message + its reply. If
       that does not fit, whole oldest turns are dropped; the fixed part stays. */
    const request = (k) => {
      const parts = [];
      for (let i = 0; i < k - 1; i += 1) parts.push(model.perTurn[i].user + model.perTurn[i].reply);
      const q = model.perTurn[k - 1].user;
      const reply = model.perTurn[k - 1].reply;
      const kept = parts.slice();
      let cut = 0;
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      while (kept.length && model.fixed + sum(kept) + q + reply > WINDOW) cut += kept.shift();
      const hist = sum(kept);
      return { ...model.fixedParts, hist, new: q, reply, cut, used: model.fixed + hist + q + reply };
    };

    const paint = () => {
      const reqs = model.perTurn.map((_, i) => request(i + 1));
      const shown = reqs.slice(0, turn);
      // The axis follows the bars on screen: it grows with each step.
      const top = Math.max(WINDOW * 1.15, ...shown.map((r) => r.used + r.cut));
      const step = niceStep(top);
      const max = Math.ceil(top / step) * step;
      const pct = (v) => `${(v / max) * 100}%`;
      const ticks = [];
      for (let v = 0; v <= max; v += step) ticks.push(v);
      axis.innerHTML = ticks.map((v) => `<span style="bottom:${pct(v)}">${int(v)}</span>`).join("");
      grid.innerHTML = ticks.map((v) => `<i style="bottom:${pct(v)}"></i>`).join("");
      bars.innerHTML = reqs.map((r, i) => {
        if (i >= turn) return `<div class="cr-col is-empty"><div class="cr-stack"></div><span class="cr-x">${i + 1}</span></div>`;
        const seg = (k) => (r[k] ? `<span class="cr-seg cr-${k}" style="height:${pct(r[k])}" title="${esc(PARTS.find((p) => p.k === k).label)}: ${int(r[k])}"></span>` : "");
        return `<div class="cr-col is-on${i === turn - 1 ? " is-now" : ""}"><div class="cr-stack">
            ${seg("cut")}${seg("reply")}${seg("new")}${seg("hist")}${seg("rules")}${seg("tools")}${seg("sys")}
          </div><span class="cr-x">${i + 1}</span></div>`;
      }).join("");
      line.style.bottom = `calc(22px + (100% - 22px) * ${WINDOW / max})`;
      line.querySelector("span").textContent = t("window 4,096 · gpt-3.5-turbo, 2023", "finestra 4.096 · gpt-3.5-turbo, 2023");
      const r = reqs[turn - 1];
      const total = reqs.slice(0, turn).reduce((a, x) => a + x.used, 0);
      const now = host.querySelector('[data-o="now"]');
      now.textContent = int(r.used) + (r.cut ? ` · ${t(`${int(r.cut)} cut`, `${int(r.cut)} tagliati`)}` : "");
      now.classList.toggle("is-cut", !!r.cut);
      host.querySelector('[data-o="free"]').textContent = int(Math.max(0, WINDOW - r.used));
      host.querySelector('[data-o="tot"]').textContent = int(total);
      host.querySelector(".cr-k").textContent = `${t("turn", "turno")} ${turn}`;
      const [lq, rq] = I.IT ? ["«", "»"] : ["“", "”"];
      const pt = model.perTurn[turn - 1];
      host.querySelector(".cr-q").textContent = `${lq}${pt.q}${rq}${pt.files.length ? ` + ${pt.files.length} file` : ""}`;
      range.value = String(turn);
    };

    range.addEventListener("input", () => { turn = Number(range.value); paint(); });
    I.sector.on(() => { rebuild(); paint(); });
    rebuild();

    // Beats: turns 1, 2, 3 (still under the line), 4 (over it: the cut), 10 (the bill).
    const STOPS = [1, 1, 2, 3, 4, 10];
    return { beats: STOPS.length - 1, controls: true, set(b) { turn = STOPS[b]; paint(); } };
  });
})();
