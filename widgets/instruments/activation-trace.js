/* "System activation" (4.x) [struct] - WIDGETS.md.
 * One request at the top, wired down to what the system can activate:
 *   Instructions            - always (the settings text);
 *   Projects, one pane with two folders:
 *     cloud folder          - when the project is open;
 *     local folder          - AGENTS.md at start-up where supported, any other
 *                             file only if the agent opens it;
 *   Skills                  - only when the description matches;
 *   Tools                   - described every time, called when the model decides;
 *   Connectors              - an external system's tools (MCP), same rule.
 * Six requests are stepped through; each lights the panes it activates.
 * Only the instructions are unconditional, which is why a rule written in the
 * wrong place silently never applies - and why the only real control over an
 * action is on the tool or connector itself (the red card under the widget).
 * Each pane carries an (i) that opens what is actually in it.
 * Deliberately NOT a token meter: that is 3.1. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  const PANES = {
    ins: { name: t("Instructions", "Istruzioni"), fig: t("settings · personality.md", "impostazioni · personality.md") },
    cloud: { name: t("Cloud folder", "Cartella cloud"), fig: t("files uploaded to the project", "file caricati nel progetto") },
    local: { name: t("Local folder", "Cartella locale"), fig: "AGENTS.md · CONTEXT.md" },
    skl: { name: t("Skills", "Skill"), fig: "SKILL.md" },
    tool: { name: t("Tools", "Strumenti"), fig: t("file · code · search", "file · codice · ricerca") },
    conn: { name: t("Connectors", "Connettori"), fig: t("email · calendar (MCP)", "email · calendario (MCP)") }
  };
  const ORDER = ["ins", "cloud", "local", "skl", "tool", "conn"];

  const ALWAYS = t("every request", "a ogni richiesta");
  const NO_PRJ = t("no project open", "nessun progetto aperto");
  const NO_DIR = t("no folder, no agent", "nessuna cartella, nessun agente");
  const NO_SKL = t("no description matches", "nessuna descrizione corrisponde");
  const NOT_PRJ = t("not a project", "non è un progetto");
  const NO_TOOL = t("described, not called", "descritti, non chiamati");
  const NO_CONN = t("not called", "non chiamato");

  const REQUESTS = [
    { where: t("plain chat", "chat semplice"),
      text: t("“Rewrite this email in a more formal tone.”", "«Riscrivi questa email in tono più formale.»"),
      on: ["ins"],
      why: { ins: ALWAYS, cloud: NO_PRJ, local: NO_DIR, skl: NO_SKL, tool: t("nothing to do outside the text", "niente da fare fuori dal testo"), conn: NO_CONN } },
    { where: t("inside a cloud Project", "dentro un Progetto in cloud"),
      text: t("“What do the house rules say about delivery terms?”", "«Che cosa dice il regolamento sui termini di consegna?»"),
      on: ["ins", "cloud"],
      why: { ins: ALWAYS, cloud: t("the project is open: its files enter (in pieces, if too many: module 3)", "il progetto è aperto: i file entrano (a pezzi, se sono troppi: modulo 3)"), local: NO_DIR, skl: NO_SKL, tool: NO_TOOL, conn: NO_CONN } },
    { where: t("agent on a local folder", "agente su una cartella locale"),
      text: t("“Update the table following the folder's rules.”", "«Aggiorna la tabella secondo le regole della cartella.»"),
      on: ["ins", "local", "tool"],
      why: { ins: ALWAYS, cloud: NOT_PRJ, local: t("the agent chose to open CONTEXT.md", "l'agente ha deciso di aprire CONTEXT.md"), skl: NO_SKL, tool: t("read_file, then write_file: it changes the table", "read_file, poi write_file: cambia la tabella"), conn: NO_CONN } },
    { where: t("agent on a local folder", "agente su una cartella locale"),
      text: t("“Draft the minutes of today's meeting as a Word file.”", "«Prepara il verbale della riunione di oggi in Word.»"),
      on: ["ins", "skl", "tool"],
      why: { ins: ALWAYS, cloud: NOT_PRJ, local: t("not opened this time", "questa volta non aperto"), skl: t("“meeting minutes” matches its description", "«verbale di riunione» corrisponde alla descrizione"), tool: t("code execution writes the .docx", "l'esecuzione di codice scrive il .docx"), conn: NO_CONN } },
    { where: t("chat with the email connector", "chat con il connettore email"),
      text: t("“Send the minutes to the participants.”", "«Manda il verbale ai partecipanti.»"),
      on: ["ins", "conn"],
      why: { ins: ALWAYS, cloud: NO_PRJ, local: NO_DIR, skl: NO_SKL, tool: NO_TOOL, conn: t("send_message: the action leaves the company", "send_message: l'azione esce dall'azienda") } },
    { where: t("agent on the same folder", "agente sulla stessa cartella"),
      text: t("“Rename the files by date.”", "«Rinomina i file per data.»"),
      on: ["ins", "tool"],
      miss: "local",
      why: { ins: ALWAYS, cloud: NOT_PRJ, local: t("the naming rule is in CONTEXT.md, but the file was not opened", "la regola sui nomi è in CONTEXT.md, ma il file non è stato aperto"), skl: NO_SKL, tool: t("rename_file: it acts anyway", "rename_file: agisce comunque"), conn: NO_CONN } }
  ];

  // A small skill written for request 4 (Agent Skills format: YAML front
  // matter, then instructions). Only the description decides when it loads.
  const SKILL = I.IT
    ? ["---", "name: verbale-riunione", "description: Redige il verbale di una riunione da appunti o trascrizione. Da usare quando si chiede un verbale, un resoconto o le decisioni di una riunione.", "---", "# Verbale di riunione", "1. Intestazione: data, ora, ruoli presenti, ordine del giorno.", "2. Per ogni punto: la discussione in due o tre righe.", "3. Decisioni: una per riga, con chi ne risponde e la scadenza.", "4. Punti rimasti aperti.", "5. Nessuna frase attribuita a qualcuno se non è negli appunti.", "6. Un dato che manca si scrive [DA VERIFICARE], non si stima."]
    : ["---", "name: meeting-minutes", "description: Drafts the minutes of a meeting from notes or a transcript. Use when asked for minutes, a summary or the decisions of a meeting.", "---", "# Meeting minutes", "1. Header: date, time, roles present, agenda.", "2. For each item: the discussion in two or three lines.", "3. Decisions: one per line, with who owns it and the deadline.", "4. Items left open.", "5. No sentence attributed to anyone unless it is in the notes.", "6. A missing value is written [TO VERIFY], never estimated."];

  const TOOL_DEF = JSON.stringify({
    name: "rename_file",
    description: t("Rename a file in the working folder.", "Rinomina un file nella cartella di lavoro."),
    parameters: { type: "object", properties: { path: { type: "string" }, new_name: { type: "string" } }, required: ["path", "new_name"] }
  }, null, 2);

  const SINGULAR = { lotti: "lotto", schede: "scheda", collaudi: "collaudo", rilasci: "rilascio", quesiti: "quesito", specifiche: "specifica" };

  // The selected sector's real file names (demo-data/<sector>/).
  function sectorNames() {
    const cur = window.AITSector && window.AITSector.current();
    const data = (cur && cur.data) || {};
    const files = I.data("demo-files") || {};
    const bag = files[data.folder] || {};
    const rules = Object.keys(bag).filter((k) => /^regole\/.+\.md$/.test(k)).map((k) => k.split("/").pop().replace(/\.md$/, "")).sort();
    const dir = data.records_dir || "documenti";
    const one = SINGULAR[dir] || "documento";
    return { rules, dir, one, label: I.sector.label() };
  }

  const fileRow = (name, note, cls) => `<li class="${cls || ""}"><code>${esc(name)}</code>${note ? `<span>${esc(note)}</span>` : ""}</li>`;

  function info(id, root) {
    const s = sectorNames();
    if (id === "ins") {
      const host = root.querySelector("[data-at-rules]");
      return { title: t("Instructions — re-read on every request", "Istruzioni — rilette a ogni richiesta"), node: host };
    }
    if (id === "cloud") {
      return {
        title: t("Cloud folder — files uploaded to the Project", "Cartella cloud — file caricati nel Progetto"),
        html: `<p class="at-info-lead">${esc(s.label)}</p><ul class="at-files">
          ${s.rules.map((r) => fileRow(`${r}.pdf`, t("house rule", "regola della casa"))).join("")}
          ${fileRow(`${s.one}-001.pdf … ${s.one}-012.pdf`, t("12 records", "12 documenti di lavoro"))}
        </ul><p class="at-info-foot">${esc(t("They enter when the project opens; past the window they are retrieved in pieces.", "Entrano all'apertura del progetto; oltre la finestra vengono recuperati a pezzi."))}</p>`
      };
    }
    if (id === "local") {
      return {
        title: t("Local folder — the folder the agent works on", "Cartella locale — la cartella su cui lavora l'agente"),
        html: `<p class="at-info-lead">${esc(s.label)}</p><ul class="at-files">
          ${fileRow("AGENTS.md", t("open convention (Codex, Cursor, Jules, VS Code…): read at start-up by the agents that support it", "convenzione aperta (Codex, Cursor, Jules, VS Code…): letto all'avvio dagli agenti che la supportano"), "is-auto")}
          ${fileRow("CONTEXT.md", t("read only if the agent opens it — holds the naming rule", "letto solo se l'agente lo apre — contiene la regola sui nomi"), "is-cond")}
          ${s.rules.map((r) => fileRow(`regole/${r}.md`, t("read only if opened", "letto solo se aperto"), "is-cond")).join("")}
          ${fileRow(`${s.dir}/${s.one}-001.pdf … ${s.one}-012.pdf`, t("read only if opened", "letti solo se aperti"), "is-cond")}
        </ul>
        <p class="at-info-lead at-info-sub">${esc(t("Same role, proprietary names", "Stesso ruolo, nomi proprietari"))}</p>
        <ul class="at-files">
          ${fileRow("CLAUDE.md", t("Claude Code (also reads AGENTS.md)", "Claude Code (legge anche AGENTS.md)"))}
          ${fileRow("GEMINI.md", t("Gemini CLI, by default (configurable to AGENTS.md)", "Gemini CLI, di default (configurabile su AGENTS.md)"))}
          ${fileRow(".github/copilot-instructions.md", t("GitHub Copilot (also reads AGENTS.md)", "GitHub Copilot (legge anche AGENTS.md)"))}
        </ul>`
      };
    }
    if (id === "tool") {
      return {
        title: t("Tools — the model sees only the description", "Strumenti — il modello ne vede solo la descrizione"),
        html: `<pre class="at-skill">${esc(TOOL_DEF)}</pre><p class="at-info-foot">${esc(t("The description is in the context on every request; the call happens only when the model decides; the system, not the model, runs it.", "La descrizione sta nel contesto a ogni richiesta; la chiamata avviene solo quando il modello lo decide; a eseguirla è il sistema, non il modello."))}</p>`
      };
    }
    if (id === "conn") {
      return {
        title: t("Connector — an external system's tools, through MCP", "Connettore — gli strumenti di un sistema esterno, via MCP"),
        html: `<p class="at-info-lead">${esc(t("Email connector: tools it exposes", "Connettore email: strumenti che espone"))}</p><ul class="at-files">
          ${fileRow("search_messages", t("read", "lettura"))}
          ${fileRow("read_message", t("read", "lettura"))}
          ${fileRow("create_draft", t("write, reversible", "scrittura, reversibile"))}
          ${fileRow("send_message", t("write, irreversible: allow only with confirmation, or switch off", "scrittura, irreversibile: consentire solo con conferma, o disattivare"), "is-risk")}
        </ul><p class="at-info-foot">${esc(t("These permissions are set in the connector, not in the prompt: it is the only place where an action can really be stopped.", "Questi permessi si impostano nel connettore, non nel prompt: è l'unico punto in cui un'azione si ferma davvero."))}</p>`
      };
    }
    return {
      title: t("Skill — loaded only when its description matches", "Skill — caricata solo quando la descrizione corrisponde"),
      html: `<pre class="at-skill">${SKILL.map((l) => (l.startsWith("description:") ? `<mark>${esc(l)}</mark>` : esc(l))).join("\n")}</pre>`
    };
  }

  I.register("activation-trace", (root) => {
    const host = root.querySelector("[data-at]");
    const pane = (id) => `
      <div class="at-src" data-src="${id}">
        <div class="at-h"><strong>${esc(PANES[id].name)}</strong>
          <button type="button" class="at-i" data-info="${id}" aria-label="${esc(t("what is in it", "che cosa contiene"))}" title="${esc(t("what is in it", "che cosa contiene"))}">i</button></div>
        <span class="at-state"></span>
        <span class="at-why"></span>
        <span class="fig">${esc(PANES[id].fig)}</span>
      </div>`;
    host.innerHTML = `
      <div class="at-tree">
        <div class="at-req"><span class="at-n"></span><span class="at-where"></span><span class="at-text"></span></div>
        <div class="at-rail" aria-hidden="true"></div>
        <div class="at-leaves">
          <div class="at-leaf" data-leaf="ins">${pane("ins")}</div>
          <div class="at-leaf at-group" data-leaf="prj">
            <p class="at-group-h">${esc(t("Projects", "Progetti"))}</p>
            <div class="at-group-in">${pane("cloud")}${pane("local")}</div>
          </div>
          <div class="at-leaf" data-leaf="skl">${pane("skl")}</div>
          <div class="at-leaf" data-leaf="tool">${pane("tool")}</div>
          <div class="at-leaf" data-leaf="conn">${pane("conn")}</div>
        </div>
      </div>
      <div class="at-foot">
        <div class="at-picks" role="group" aria-label="${esc(t("Request", "Richiesta"))}">${REQUESTS.map((_, i) => `<button type="button" data-r="${i}">${i + 1}</button>`).join("")}</div>
        <p class="at-lesson">${esc(t("Only the instructions are always activated: a rule written in the wrong place is not, and nothing says so.",
          "Solo le istruzioni si attivano sempre: una regola scritta nel posto sbagliato no, e nessuno lo segnala."))}</p>
      </div>
      <div class="at-info" hidden>
        <div class="at-info-card" role="dialog" aria-modal="false">
          <button type="button" class="at-info-x" aria-label="${esc(t("close", "chiudi"))}">×</button>
          <p class="at-info-title"></p>
          <div class="at-info-body"></div>
        </div>
      </div>`;

    const tiles = Object.fromEntries(ORDER.map((id) => [id, host.querySelector(`[data-src="${id}"]`)]));
    const leaves = Array.from(host.querySelectorAll(".at-leaf"));
    const picks = Array.from(host.querySelectorAll(".at-picks button"));
    const lesson = host.querySelector(".at-lesson");
    const pop = host.querySelector(".at-info");
    const popBody = pop.querySelector(".at-info-body");
    const rulesHost = root.querySelector("[data-at-rules]");
    const rulesHome = rulesHost ? rulesHost.parentNode : null;
    const ON = t("activated", "attivata");
    const OFF = t("not activated", "non attivata");
    let openId = null;

    const closeInfo = () => {
      if (rulesHost && rulesHost.parentNode !== rulesHome) rulesHome.appendChild(rulesHost);
      pop.hidden = true;
      openId = null;
      host.querySelectorAll(".at-i").forEach((b) => b.setAttribute("aria-pressed", "false"));
    };
    const openInfo = (id) => {
      if (openId === id) { closeInfo(); return; }
      closeInfo();
      const d = info(id, root);
      pop.querySelector(".at-info-title").textContent = d.title;
      popBody.innerHTML = d.html || "";
      if (d.node) popBody.appendChild(d.node);
      pop.dataset.for = id;
      pop.hidden = false;
      openId = id;
      host.querySelector(`.at-i[data-info="${id}"]`).setAttribute("aria-pressed", "true");
    };
    host.querySelectorAll(".at-i").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); openInfo(b.dataset.info); }));
    pop.querySelector(".at-info-x").addEventListener("click", closeInfo);
    pop.addEventListener("click", (e) => { if (e.target === pop) closeInfo(); });
    I.sector.on(() => { if (openId && openId !== "ins") { const id = openId; closeInfo(); openInfo(id); } });

    const show = (i) => {
      const r = REQUESTS[i];
      host.classList.toggle("is-idle", !r);
      picks.forEach((p, k) => p.setAttribute("aria-pressed", String(k === i)));
      host.querySelector(".at-n").textContent = r ? `${i + 1}/${REQUESTS.length}` : "";
      host.querySelector(".at-where").textContent = r ? r.where : "";
      host.querySelector(".at-text").textContent = r ? r.text : t("Pick a request.", "Scegliere una richiesta.");
      ORDER.forEach((id) => {
        const el = tiles[id];
        const on = !!r && r.on.includes(id);
        el.classList.toggle("is-on", on);
        el.classList.toggle("is-off", !!r && !on);
        el.classList.toggle("is-miss", !!r && r.miss === id);
        el.querySelector(".at-state").textContent = r ? (on ? ON : OFF) : "";
        el.querySelector(".at-why").textContent = r ? r.why[id] : "";
      });
      // A wire is lit when anything below it is activated.
      leaves.forEach((lf) => lf.classList.toggle("is-lit", !!lf.querySelector(".at-src.is-on")));
      lesson.classList.toggle("is-on", i === REQUESTS.length - 1);
    };
    picks.forEach((p, k) => p.addEventListener("click", () => show(k)));

    return { beats: REQUESTS.length, controls: true, set(b) { closeInfo(); show(b - 1); } };
  });
})();
