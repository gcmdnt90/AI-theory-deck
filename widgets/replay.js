/* Replay viewer for demo slides.
 *
 * Shows recordings of REAL model runs made with Banco (app.record), exported
 * into widgets/data/replays.js as window.DECK_REPLAYS. Nothing here writes or
 * edits model text: the viewer only paces what was recorded and always shows
 * where it came from (provider, model, date, parameters sent and dropped,
 * recording file and hash). ADR-0003: replay, never simulation.
 */
(function () {
  "use strict";
  const DATA = window.DECK_REPLAYS;
  if (!DATA || !DATA.scenari) return;
  const IT = (document.documentElement.lang || "en").toLowerCase().startsWith("it");
  const S = IT ? {
    open: "Registrazione", close: "Chiudi", next: "Avanti", all: "Mostra tutto", restart: "Da capo",
    badge: "Registrazione di esecuzioni reali, non dal vivo",
    run: "esecuzione", of: "di", newchat: "Nuova conversazione",
    who: { utente: "Tu", ia: "Modello", ragionamento: "Ragionamento", strumento: "Chiede lo strumento",
           risultato: "Risultato dello strumento", fonte: "Contesto recuperato", sistema: "Istruzioni",
           nota: "Nota del sistema" },
    sent: "inviato", dropped: "non applicato", tokens: "token", local: "nessuna rete",
    error: "Errore", file: "File"
  } : {
    open: "Recording", close: "Close", next: "Next", all: "Show all", restart: "Restart",
    badge: "Recording of real runs, not live",
    run: "run", of: "of", newchat: "New conversation",
    who: { utente: "You", ia: "Model", ragionamento: "Thinking", strumento: "Calls tool",
           risultato: "Tool result", fonte: "Retrieved context", sistema: "Instructions",
           nota: "System note" },
    sent: "sent", dropped: "not applied", tokens: "tokens", local: "no network",
    error: "Error", file: "File"
  };
  const lang = IT ? "it" : "en";
  const sector = () => {
    try { return localStorage.getItem("deck-sector"); } catch (e) { return null; }
  };

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Light markdown: headings, bold, bullets. Text is escaped first.
  const md = (s) => esc(s)
    .replace(/^#{1,6}\s+(.*)$/gm, "<strong>$1</strong>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/^\s*[-*]\s+/gm, "• ");

  function scenariosFor(beat) {
    const sec = sector();
    const all = Object.values(DATA.scenari).filter((s) => s.beats.includes(beat) && s.lang === lang);
    const same = all.filter((s) => s.sector === sec);
    return same.length ? same : all;
  }

  /* ---------- overlay ---------- */
  let overlay = null;
  function close() {
    if (!overlay) return;
    overlay.remove(); overlay = null;
    document.removeEventListener("keydown", onKey, true);
  }
  function onKey(e) {
    if (!overlay) return;
    if (e.key === "Escape") { close(); }
    else if (e.key === " " || e.key === "ArrowRight" || e.key === "PageDown") { overlay._next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { overlay._prev(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  }

  function paneHtml(r) {
    const chips = (r.stato || []).map((c) =>
      `<span class="rp-chip${c.off ? " off" : ""}" title="${esc(c.off ? S.dropped + ": " + (c.motivo || "") : S.sent)}">${esc(c.testo)}</span>`).join("");
    const egress = Array.from(new Set((r.chat || []).flatMap((c) => c.egress || [])));
    const net = r.provider === "ollama" ? `<span class="rp-chip net local">${S.local}</span>`
      : egress.map((h) => `<span class="rp-chip net">→ ${esc(h)}</span>`).join("");
    const reg = r.registrazione || {};
    return `<div class="rp-pane">
      <div class="rp-head"><span class="rp-app">${esc(r.app)}</span><span class="rp-model">${esc(r.modello)}</span></div>
      <div class="rp-chips">${chips}${net}</div>
      <div class="rp-flow"></div>
      <div class="rp-foot">${(r.uso && (r.uso.input || r.uso.output)) ? `${r.uso.input}+${r.uso.output} ${S.tokens} · ${r.latenza_s}s · ` : ""}${esc((reg.data || "").slice(0, 10))} · ${S.file} ${esc(reg.file || "")} · sha256 ${esc((reg.sha256 || "").slice(0, 12))}${r.errore ? `<br><span class="rp-err">${S.error}: ${esc(r.errore)}</span>` : ""}</div>
    </div>`;
  }

  function msgNode(m) {
    const d = document.createElement("div");
    d.className = "rp-msg rp-" + (m.chi || "ia");
    const label = (S.who[m.chi] || m.chi) + (m.etichetta ? " · " + m.etichetta : "");
    d.innerHTML = `<span class="rp-who">${esc(label)}</span><div class="rp-text">${md(m.testo)}</div>`;
    return d;
  }

  function open(beat) {
    const list = scenariosFor(beat);
    if (!list.length) return;
    close();
    overlay = document.createElement("div");
    overlay.className = "rp-overlay";
    overlay.innerHTML = `<div class="rp-box">
      <div class="rp-top">
        <span class="rp-badge">● ${S.badge}</span>
        <span class="rp-tabs"></span>
        <span class="rp-runs"></span>
        <span class="rp-spacer"></span>
        <button type="button" data-rp="restart">${S.restart}</button>
        <button type="button" data-rp="all">${S.all}</button>
        <button type="button" data-rp="next" class="rp-primary">${S.next} ▸</button>
        <button type="button" data-rp="close" aria-label="${S.close}">✕</button>
      </div>
      <div class="rp-grid"></div></div>`;
    document.body.appendChild(overlay);
    document.addEventListener("keydown", onKey, true);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });

    let sc = list[0], runIdx = 0, steps = [], shown = 0;
    const grid = overlay.querySelector(".rp-grid");

    function build() {
      const run = sc.esecuzioni[runIdx];
      grid.style.setProperty("--rp-cols", Math.min(run.riquadri.length, 4));
      grid.innerHTML = run.riquadri.map(paneHtml).join("");
      const flows = Array.from(grid.querySelectorAll(".rp-flow"));
      // Steps advance all panes together, one message index at a time per
      // conversation, so a room can compare panes at the same point.
      steps = [];
      const maxChats = Math.max(...run.riquadri.map((r) => (r.chat || []).length));
      for (let c = 0; c < maxChats; c++) {
        const per = run.riquadri.map((r) => ((r.chat || [])[c] || { messaggi: [] }).messaggi);
        const len = Math.max(...per.map((m) => m.length));
        for (let i = 0; i < len; i++) {
          const nodes = [];
          per.forEach((msgs, p) => {
            if (i === 0 && c > 0) {
              const sep = document.createElement("div");
              sep.className = "rp-sep"; sep.textContent = S.newchat;
              nodes.push([p, sep]);
            }
            if (msgs[i]) nodes.push([p, msgNode(msgs[i])]);
          });
          steps.push(nodes);
        }
      }
      steps.forEach((nodes) => nodes.forEach(([p, n]) => { n.hidden = true; flows[p].appendChild(n); }));
      shown = 0; step(1);
    }
    function step(n) {
      const target = Math.max(1, Math.min(steps.length, shown + n));
      steps.forEach((nodes, k) => nodes.forEach(([, node]) => { node.hidden = k >= target; }));
      if (target > shown) {
        steps[target - 1].forEach(([, node]) => {
          node.classList.remove("rp-in"); void node.offsetWidth; node.classList.add("rp-in");
          node.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
      }
      shown = target;
    }
    overlay._next = () => step(1);
    overlay._prev = () => step(-1);

    const tabs = overlay.querySelector(".rp-tabs");
    tabs.innerHTML = list.length > 1 ? list.map((s, i) =>
      `<button type="button" data-sc="${i}" aria-pressed="${i === 0}">${esc(s.scenario)}</button>`).join("") : "";
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-sc]"); if (!b) return;
      sc = list[+b.dataset.sc]; runIdx = 0;
      tabs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      runs(); build();
    });
    const runsEl = overlay.querySelector(".rp-runs");
    function runs() {
      const n = sc.esecuzioni.length;
      runsEl.innerHTML = n > 1 ? sc.esecuzioni.map((r, i) =>
        `<button type="button" data-run="${i}" aria-pressed="${i === runIdx}">${S.run} ${i + 1}</button>`).join("")
        : `<span class="rp-one">${S.run} 1 ${S.of} 1</span>`;
    }
    runsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-run]"); if (!b) return;
      runIdx = +b.dataset.run; runs(); build();
    });
    overlay.querySelector(".rp-top").addEventListener("click", (e) => {
      const a = e.target.closest("[data-rp]"); if (!a) return;
      ({ next: () => step(1), all: () => step(steps.length), restart: () => { shown = 0; step(1); },
         close })[a.dataset.rp]();
    });
    runs(); build();
  }

  /* ---------- hook into demo slides ---------- */
  function attach(slide) {
    const actions = slide.querySelector(".demo-panel-actions");
    if (!actions || actions.querySelector("[data-replay]")) return;
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "demo-replay"; btn.dataset.replay = "";
    actions.prepend(btn);
    const current = () => {
      const b = slide.querySelector(".prompt-strip button[aria-pressed='true']");
      return b && b.dataset.promptId;
    };
    const refresh = () => {
      const n = scenariosFor(current() || "").length;
      btn.hidden = !n;
      btn.textContent = "▶ " + S.open + (n > 1 ? ` (${n})` : "");
    };
    btn.addEventListener("click", () => open(current()));
    new MutationObserver(refresh).observe(slide.querySelector(".prompt-strip") || slide,
      { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
    refresh();
  }
  function scan() { document.querySelectorAll(".demo-slide[data-demo]").forEach(attach); }
  // Demo slides are filled by theory-widgets.js; wait for that.
  const start = () => { scan(); setTimeout(scan, 400); setTimeout(scan, 1500); };
  if (window.Reveal && Reveal.isReady && Reveal.isReady()) start();
  else if (window.Reveal && Reveal.on) Reveal.on("ready", start);
  window.addEventListener("load", start);
})();
