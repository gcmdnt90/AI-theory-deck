/* 4.3 Autonomy spectrum [struct] - WIDGETS.md.
 * Chatbot -> assistant with tools -> agentic workflow -> agent, as a
 * spectrum rather than a switch. The same model sits in all four; what
 * changes is who decides the next step, what the system can reach, and who
 * decides when it stops.
 * Definitions follow Anthropic, "Building effective agents" (19 Dec 2024):
 * the augmented LLM (retrieval, tools, memory) as building block; workflows
 * = "LLMs and tools are orchestrated through predefined code paths"; agents =
 * "LLMs dynamically direct their own processes and tool usage", with
 * stopping conditions such as a maximum number of iterations. The agent
 * test (environment + model-controlled loop with a termination criterion,
 * both necessary) is the classical one (Russell & Norvig: an agent perceives
 * and acts upon an environment).
 * Structural claim: nothing measured. Replaces the-loop.js (4.3 v1), whose
 * loop alone could not show the difference between a workflow and an agent. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  const ROWS = [
    { k: "flow", label: t("shape", "forma") },
    { k: "who", label: t("who decides the next step", "chi decide il passo dopo") },
    { k: "stop", label: t("when it stops", "quando si ferma") },
    { k: "env", label: t("tools on the environment", "strumenti sull'ambiente") },
    { k: "loop", label: t("loop driven by the model", "ciclo guidato dal modello") }
  ];

  // flow: chips; "~" marks a step fixed by the path (the software or workflow
  // builder around the model, not the prompts), "*" a step the model decides.
  const STOPS = [
    { name: t("Chatbot", "Chatbot"), sub: t("answers", "risponde"),
      flow: [t("person", "persona"), t("model", "modello"), t("answer", "risposta")],
      who: t("the person, every turn", "la persona, a ogni turno"),
      stop: t("after every answer", "dopo ogni risposta"),
      env: "no", envNote: t("context only", "solo il contesto"),
      loop: "no" },
    { name: t("Assistant with tools", "Assistente con strumenti"), sub: t("retrieves, then answers", "recupera, poi risponde"),
      flow: [t("request", "richiesta"), `~${t("search", "cerca")}`, t("model", "modello"), t("answer", "risposta")],
      who: t("whoever built the system: the path is set beforehand", "chi ha costruito il sistema: il percorso è fissato prima"),
      stop: t("at the end of the path", "a fine percorso"),
      env: "part", envNote: t("reads, from set sources", "legge, da fonti prestabilite"),
      loop: "no" },
    { name: t("Agentic workflow", "Workflow agentico"), sub: t("steps on a fixed path", "passi su un percorso fisso"),
      flow: [`~${t("step 1", "passo 1")}`, `~${t("step 2", "passo 2")}`, `~${t("check", "controllo")}`, "↺"],
      who: t("the path sets the stages, the model works inside each", "il percorso fissa le fasi, il modello lavora dentro ciascuna"),
      stop: t("at the end of the path, or when the check passes", "a fine percorso, o quando il controllo passa"),
      env: "yes", envNote: t("reads and writes", "legge e scrive"),
      loop: "part" },
    { name: t("Agent", "Agente"), sub: t("pursues a goal", "persegue un obiettivo"),
      flow: [t("goal", "obiettivo"), `*${t("decides", "decide")}`, `*${t("acts", "agisce")}`, `*${t("observes", "osserva")}`, "↺"],
      who: t("the model: order and number of steps", "il modello: ordine e numero dei passi"),
      stop: t("when it judges the goal reached, or at the round limit", "quando giudica raggiunto l'obiettivo, o al limite di giri"),
      env: "yes", envNote: t("with the tools it chooses", "con gli strumenti che sceglie"),
      loop: "yes" }
  ];
  const MARK = { yes: "✓", part: "◐", no: "✗" };
  const MARK_LABEL = { yes: t("yes", "sì"), part: t("partly", "in parte"), no: t("no", "no") };

  const chip = (c) => {
    if (c === "↺") return `<span class="as-back" aria-label="${esc(t("repeats", "si ripete"))}">↺</span>`;
    const kind = c[0] === "~" ? "is-code" : c[0] === "*" ? "is-model" : "";
    const txt = kind ? c.slice(1) : c;
    return `<span class="as-chip ${kind}">${esc(txt)}</span>`;
  };

  I.register("autonomy-spectrum", (root) => {
    const host = root.querySelector("[data-as]");
    const cell = (s, r) => {
      if (r.k === "flow") return `<div class="as-flow">${s.flow.map(chip).join('<span class="as-arr">→</span>').replace(/<span class="as-arr">→<\/span><span class="as-back"/g, '<span class="as-back"')}</div>`;
      if (r.k === "env" || r.k === "loop") {
        const v = s[r.k];
        const note = r.k === "env" ? s.envNote : "";
        return `<span class="as-mark is-${v}" title="${esc(MARK_LABEL[v])}">${MARK[v]}</span>${note ? ` <span class="as-note">${esc(note)}</span>` : ""}`;
      }
      return esc(s[r.k]);
    };
    host.innerHTML = `
      <div class="as-axis"><span>${esc(t("less autonomy", "meno autonomia"))}</span><i></i><span>${esc(t("more autonomy", "più autonomia"))}</span></div>
      <div class="as-grid" style="--n:${STOPS.length}">
        <div class="as-h as-corner">${esc(t("same model in all four", "stesso modello in tutti e quattro"))}</div>
        ${STOPS.map((s, i) => `<div class="as-h as-col" data-c="${i}"><strong>${esc(s.name)}</strong><span>${esc(s.sub)}</span></div>`).join("")}
        ${ROWS.map((r) => `
          <div class="as-rl">${esc(r.label)}</div>
          ${STOPS.map((s, i) => `<div class="as-c as-col as-${r.k}" data-c="${i}">${cell(s, r)}</div>`).join("")}`).join("")}
      </div>
      <p class="as-verdict">${esc(t("Only the last column has both: that is an agent. A tool always called at the same point is augmented generation.",
        "Solo l'ultima colonna le ha entrambe: è un agente. Uno strumento chiamato sempre nello stesso punto è generazione aumentata."))}</p>
      <p class="as-legend"><span class="as-chip is-code">${esc(t("fixed by the path", "fissato dal percorso"))}</span> <span class="as-chip is-model">${esc(t("decided by the model", "deciso dal modello"))}</span></p>`;

    const cols = Array.from(host.querySelectorAll(".as-col"));
    const verdict = host.querySelector(".as-verdict");
    return {
      beats: STOPS.length,
      set(b) {
        cols.forEach((el) => {
          const c = Number(el.dataset.c);
          el.classList.toggle("is-on", c < b);
          el.classList.toggle("is-agent", b === STOPS.length && c === STOPS.length - 1);
        });
        verdict.classList.toggle("is-on", b === STOPS.length);
      }
    };
  });
})();
