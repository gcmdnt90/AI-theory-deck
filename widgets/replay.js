/* Replay viewer for demo slides.
 *
 * Shows recordings of REAL model runs made with Banco (app.record), exported
 * into widgets/data/replays.js as window.DECK_REPLAYS. Nothing here writes or
 * edits model text: the viewer only paces what was recorded and always shows
 * where it came from (provider, model, date, parameters sent and dropped,
 * recording file and hash). ADR-0003: replay of real runs only; nothing is generated here.
 */
(function () {
  "use strict";
  const INDEX = window.DECK_REPLAYS;
  if (!INDEX || !INDEX.parts) return;
  // Recordings are split per sector and language and loaded on demand with a
  // <script> tag, which works from file:// where fetch does not.
  const loaded = {}, waiting = {};
  function loadPart(part, cb) {
    const parts = window.DECK_REPLAYS_PARTS || {};
    if (parts[part]) { cb(); return; }
    if (!INDEX.parts.includes(part)) { cb(); return; }
    (waiting[part] = waiting[part] || []).push(cb);
    if (loaded[part]) return;
    loaded[part] = true;
    const tag = document.createElement("script");
    // Same version stamp as the index script, so a re-export is not served from cache.
    const idx = document.querySelector('script[src*="data/replays.js"]');
    const ver = idx && idx.getAttribute("src").split("?")[1];
    tag.src = "widgets/data/" + INDEX.dir + "/" + part + ".js" + (ver ? "?" + ver : "");
    tag.onload = tag.onerror = () => { (waiting[part] || []).forEach((f) => f()); waiting[part] = []; };
    document.head.appendChild(tag);
  }
  const IT = (document.documentElement.lang || "en").toLowerCase().startsWith("it");
  const S = IT ? {
    open: "Registrazione", close: "Chiudi", next: "Avanti", all: "Mostra tutto", restart: "Da capo",
    play: "Riproduci", pause: "Pausa", speed: "velocità", waiting: "attende la risposta",
    realtime: "tempo reale della chiamata", cut: "risposta interrotta al limite di token impostato",
    badge: "Registrazione di esecuzioni reali, non dal vivo",
    run: "esecuzione", of: "di", newchat: "Nuova conversazione",
    who: { utente: "Tu", ia: "Modello", ragionamento: "Ragionamento", strumento: "Chiede lo strumento",
           risultato: "Risultato dello strumento", fonte: "Contesto recuperato", sistema: "Istruzioni",
           nota: "Nota del sistema" },
    sent: "inviato", dropped: "non applicato", tokens: "token", local: "nessuna rete",
    error: "Errore", file: "File", full: "Schermo intero", one: "Ingrandisci questa finestra", both: "Torna alle due finestre", openText: "Clic per leggerlo tutto", tools: "Risorse da scaricare", simTitle: "Simulazioni Demo Modulo", showPrompt: "Prompt", showSim: "Simulazione",
    simTag: "Simulazione da interazioni reali registrate con Banco",
    toolerr: "lo strumento risponde con un errore", nofile: "File inesistente: ",
    notes: [[/^reasoning tokens not returned by the API: (\d+)/, "Il fornitore non mostra il ragionamento: $1 token nascosti"],
            [/^memory now holds: /, "Memoria salvata: "], [/^files written by the agent: /, "File scritti dall'agente: "],
            [/^step limit reached/, "Limite di passi raggiunto"]]
  } : {
    open: "Recording", close: "Close", next: "Next", all: "Show all", restart: "Restart",
    play: "Play", pause: "Pause", speed: "speed", waiting: "waiting for the answer",
    realtime: "real duration of the call", cut: "answer cut off at the token limit that was set",
    badge: "Recording of real runs, not live",
    run: "run", of: "of", newchat: "New conversation",
    who: { utente: "You", ia: "Model", ragionamento: "Thinking", strumento: "Calls tool",
           risultato: "Tool result", fonte: "Retrieved context", sistema: "Instructions",
           nota: "System note" },
    sent: "sent", dropped: "not applied", tokens: "tokens", local: "no network",
    error: "Error", file: "File", full: "Full screen", one: "Enlarge this window", both: "Back to both windows", openText: "Click to read it all", tools: "Files to download", simTitle: "Demo Simulations Module", showPrompt: "Prompt", showSim: "Simulation",
    simTag: "Simulation from real interactions recorded with Banco",
    toolerr: "the tool answers with an error", nofile: "No such file: ",
    notes: [[/^reasoning tokens not returned by the API: (\d+)/, "The provider does not show its reasoning: $1 hidden tokens"],
            [/^memory now holds: /, "Memory now holds: "], [/^files written by the agent: /, "Files written by the agent: "],
            [/^step limit reached/, "Step limit reached"]]
  };
  const lang = IT ? "it" : "en";
  let defaultSector = null;
  try { defaultSector = JSON.parse(document.getElementById("demo-prompts").textContent).default_sector; } catch (e) {}
  const sector = () => {
    let s = null;
    try { s = localStorage.getItem("deck-sector"); } catch (e) {}
    return s || defaultSector;
  };

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Light markdown: headings, bold, bullets. Text is escaped first.
  const md = (s) => esc(s)
    .replace(/^#{1,6}\s+(.*)$/gm, "<strong>$1</strong>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/^\s*[-*]\s+/gm, "• ");

  const partName = () => {
    const sec = sector();
    const want = `${sec}-${lang}`;
    return INDEX.parts.includes(want) ? want : (INDEX.parts.find((p) => p.endsWith("-" + lang)) || INDEX.parts[0]);
  };
  function hasBeat(beat) { return ((INDEX.beats || {})[partName()] || []).includes(beat); }
  function scenariosFor(beat) {
    const data = (window.DECK_REPLAYS_PARTS || {})[partName()] || {};
    return Object.values(data).filter((s) => s.beats.includes(beat))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  }

  const APP = IT ? { ollama: "Modello locale (Ollama)", anthropic: "Claude (API)", openai: "OpenAI (API)", google: "Gemini (API)" }
                 : { ollama: "Local model (Ollama)", anthropic: "Claude (API)", openai: "OpenAI (API)", google: "Gemini (API)" };
  const THINK = IT ? { no: "spento", "sì": "acceso", high: "alto", medium: "medio", low: "basso" }
                   : { no: "off", "sì": "on", high: "high", medium: "medium", low: "low" };
  const chipText = (t) => {
    const m = /^think (.+)$/.exec(String(t));
    if (m) return (IT ? "ragionamento " : "thinking ") + (THINK[m[1]] || m[1]);
    return IT ? String(t).replace(/^temperature\b/, "temperatura") : String(t).replace(/ sì$/, " yes");
  };
  // Which setting the demo step is about: that chip is shown on the slide.
  const FOCUS = { temperature: /^temperat/i, think: /^think/i, model: /^think/i, none: /^\b$/ };
  function paneHtml(r, focus) {
    const fre = FOCUS[focus || "temperature"] || FOCUS.temperature;
    // A pane label that only repeats the app name is left out.
    const lab = (IT ? r.etichetta_it : r.etichetta) || "";
    const chips = (r.stato || []).map((c) =>
      `<span class="rp-chip${c.off ? " off" : ""}${fre.test(c.testo) ? " temp" : ""}" title="${esc(c.off ? S.dropped + ": " + (/temperature/.test(c.motivo || "") ? (IT ? "questo modello non accetta la temperatura" : "this model does not take a temperature") : (c.motivo || "")) : S.sent)}">${esc(chipText(c.testo))}</span>`).join("");
    const egress = Array.from(new Set((r.chat || []).flatMap((c) => c.egress || [])));
    const net = r.provider === "ollama" ? `<span class="rp-chip net local">${S.local}</span>`
      : egress.map((h) => `<span class="rp-chip net">→ ${esc(h)}</span>`).join("");
    const reg = r.registrazione || {};
    return `<div class="rp-pane">
      <div class="rp-head"><span class="rp-app">${lab && !String(APP[r.provider] || r.app).toLowerCase().startsWith(lab.toLowerCase()) ? `<span class="rp-label">${esc(lab)}</span>` : ""}${esc(APP[r.provider] || r.app)} <span class="rp-model">${esc(r.modello)}</span></span><span class="rp-chips">${chips}${net}<button type="button" class="rp-max" data-rp-max title="${S.one}">⤢</button></span></div>
      <div class="rp-flow"></div>
      <div class="rp-foot">${(r.uso && (r.uso.input || r.uso.output)) ? `${r.uso.input}+${r.uso.output} ${S.tokens} · ${r.latenza_s}s · ` : ""}${esc((reg.data || "").slice(0, 10))} · ${S.file} ${esc(reg.file || "")} · sha256 ${esc((reg.sha256 || "").slice(0, 12))}${r.errore ? `<br><span class="rp-err">${S.error}: ${esc(r.errore)}</span>` : ""}</div>
    </div>`;
  }

  const ICON = { utente: "👤", ia: "✦", ragionamento: "💭", strumento: "🛠", risultato: "↩", fonte: "📚",
                 sistema: "📌", nota: "ℹ" };
  const TOOL_ICON = { list_files: "📁", read_file: "📄", write_file: "✏️", save_memory: "🧠",
                      list_calendar_events: "📅" };

  /* ---------- calendar connector ----------
   * The tool's real answer drawn as a week: one column per day, every event a
   * chip that drops into its day, hours booked under each column. Nothing is
   * added to the result; the plain text stays one click away. */
  const DAYS = IT ? { Mon: "lun", Tue: "mar", Wed: "mer", Thu: "gio", Fri: "ven", Sat: "sab", Sun: "dom" }
                  : { Mon: "Mon", Tue: "Tue", Wed: "Wed", Thu: "Thu", Fri: "Fri", Sat: "Sat", Sun: "Sun" };
  function calendarHtml(text) {
    const rows = String(text).split("\n");
    const range = /events from (\d{4}-\d\d-\d\d) to (\d{4}-\d\d-\d\d)/.exec(text);
    if (!range) return "";
    const ev = rows.map((l) => /^- (\d{4}-\d\d-\d\d) \((\w+)\) (all day|(\d\d:\d\d)-(\d\d:\d\d)): (.*)$/.exec(l)).filter(Boolean);
    const days = [];
    for (let d = new Date(range[1] + "T12:00:00"); d <= new Date(range[2] + "T12:00:00"); d.setDate(d.getDate() + 1)) {
      const wd = d.getDay(); if (wd === 0 || wd === 6) continue;
      days.push(d.toISOString().slice(0, 10));
    }
    if (!days.length || days.length > 10) return "";
    const hrs = (a, b) => { const [h1, m1] = a.split(":").map(Number), [h2, m2] = b.split(":").map(Number); return Math.max(0, (h2 * 60 + m2 - h1 * 60 - m1) / 60); };
    let k = 0;
    const cols = days.map((iso) => {
      const mine = ev.filter((e) => e[1] === iso);
      const wd = mine[0] ? mine[0][2] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(iso + "T12:00:00").getDay()];
      const busy = Math.min(9, mine.reduce((t, e) => t + (e[3] === "all day" ? 9 : hrs(e[4], e[5])), 0));
      const chips = mine.map((e) => `<span class="rp-cal-ev${e[3] === "all day" ? " all" : ""}" style="animation-delay:${(0.55 + 0.18 * k++).toFixed(2)}s"><b>${e[3] === "all day" ? (IT ? "tutto il giorno" : "all day") : esc(e[4] + "–" + e[5])}</b>${esc(e[6])}</span>`).join("");
      const h = busy.toLocaleString(IT ? "it-IT" : "en-GB", { maximumFractionDigits: 1 });
      return `<div class="rp-cal-day"><div class="rp-cal-dh">${DAYS[wd] || wd} <span>${+iso.slice(8)}</span></div>${chips}
        <div class="rp-cal-load"><i style="--w:${Math.round(busy / 9 * 100)}%"></i></div><div class="rp-cal-h">${h} ${IT ? "h occupate" : "h booked"}</div></div>`;
    }).join("");
    return `<div class="rp-cal">${cols}</div>`;
  }
  function connectorHtml() {
    return `<div class="rp-conn" aria-hidden="true"><span class="rp-conn-a">✦</span><span class="rp-conn-line"><i></i><i></i><i></i></span><span class="rp-conn-b">📅</span></div>`;
  }
  function msgNode(m) {
    const d = document.createElement("div");
    if (m.chi === "nota") {
      let t = m.testo; S.notes.forEach(([re, to]) => { t = t.replace(re, to); }); m = Object.assign({}, m, { testo: t });
    }
    if (m.chi === "risultato" && /^error:/.test(m.testo)) {
      m = Object.assign({}, m, { testo: m.testo.replace(/^error: no such file: /, S.nofile).replace(/^error: /, ""),
                                 etichetta: (m.etichetta || "") + " — " + S.toolerr });
      d.classList.add("rp-toolerr");
    }
    d.className += " rp-msg rp-" + (m.chi || "ia");
    const icon = (m.chi === "strumento" || m.chi === "risultato") && TOOL_ICON[m.etichetta]
      ? TOOL_ICON[m.etichetta] : (ICON[m.chi] || "");
    const label = (S.who[m.chi] || m.chi) + (m.etichetta ? " · " + m.etichetta : "");
    const cal = m.etichetta === "list_calendar_events"
      ? (m.chi === "risultato" ? calendarHtml(m.testo) : m.chi === "strumento" ? connectorHtml() : "") : "";
    if (cal) d.classList.add("rp-calmsg");
    d.innerHTML = `<span class="rp-who"><span class="rp-ico">${icon}</span>${esc(label)}</span>${cal}<div class="rp-text">${md(m.testo)}</div>` +
      (m.troncato ? `<span class="rp-cut">⚠ ${S.cut}</span>` : "");
    d._m = m;
    return d;
  }

  /* ---------- animation ----------
   * Pacing comes from the recording: a model message waits in proportion to the
   * real latency of that call (a counter shows the real seconds), then types out.
   * Compressed for the room; the speed control scales everything. */
  let SPEED = 1;
  function timerSet() {
    const timers = new Set();
    return {
      later: (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; },
      stop: () => { timers.forEach(clearTimeout); timers.clear(); }
    };
  }

  // Word-by-word writing on setInterval, as in Uni3's simula.js. Not tied to
  // requestAnimationFrame, which stops in a hidden tab and left answers stuck
  // on "waiting". Every animated node gets _finish(), which shows the final
  // state at once; pausing, skipping and changing scenario all call it.
  function animate(node, pane, later) {
    const m = node._m;
    if (!m) return 300;
    node.classList.remove("rp-in"); void node.offsetWidth; node.classList.add("rp-in");
    const textEl = node.querySelector(".rp-text");
    const flow = node.parentElement;
    const toBottom = () => { if (flow) flow.scrollTop = flow.scrollHeight; };
    if (m.chi !== "ia") { toBottom(); return (m.chi === "utente" ? 1100 : m.chi === "strumento" ? 700 : 900) / SPEED; }

    const real = Math.max(0.3, +m.s || 1.5);
    const wait = Math.min(2400, 450 + real * 160) / SPEED;
    const parts = m.testo.split(/(\s+)/);
    const words = Math.ceil(parts.length / 2);
    const typeMs = Math.min(6000, Math.max(700, words * 38)) / SPEED;
    const per = Math.max(1, Math.ceil(words / (typeMs / 40)));
    const full = textEl.innerHTML;
    const net = pane && pane.querySelector(".rp-chip.net");
    let clockT = null, typeT = null, done = false;
    textEl.innerHTML = `<span class="rp-wait"><i></i><i></i><i></i> ${S.waiting} <b class="rp-clock">0.0 s</b></span>`;
    if (net) net.classList.add("rp-live");
    toBottom();
    const t0 = Date.now();
    const clock = textEl.querySelector(".rp-clock");
    clockT = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / wait);
      if (clock) clock.textContent = (real * k).toFixed(1) + " s";
    }, 50);
    node._finish = () => {
      if (done) return; done = true;
      clearInterval(clockT); clearInterval(typeT);
      textEl.innerHTML = full; textEl.classList.remove("rp-typing");
      if (net) net.classList.remove("rp-live");
      node.insertAdjacentHTML("beforeend", `<span class="rp-time" title="${S.realtime}">⏱ ${real.toFixed(1)} s</span>`);
      toBottom();
    };
    later(() => {
      if (done) return;
      clearInterval(clockT);
      if (net) net.classList.remove("rp-live");
      let i = 0;
      textEl.textContent = ""; textEl.classList.add("rp-typing");
      typeT = setInterval(() => {
        if (i >= parts.length) { node._finish(); return; }
        let chunk = "";
        for (let w = 0; w < per && i < parts.length; w++, i += 2) chunk += parts[i] + (parts[i + 1] || "");
        textEl.textContent += chunk;
        toBottom();
      }, 40);
    }, wait);
    return wait + typeMs + 250;
  }

  /* ---------- player ----------
   * One player = one set of recorded scenarios for a beat. It is mounted inline
   * on the demo slide (the default content of the slide) or in a full-screen
   * overlay. Arrow keys stay with the deck when inline. */
  function mountPlayer(host, list, opts) {
    opts = opts || {};
    const T = timerSet();
    host.innerHTML = `<div class="rp-box${opts.inline ? " rp-inline-box" : ""}">
      <div class="rp-top">
        <span class="rp-badge" title="${S.simTag}">● ${S.badge}</span>
        <span class="rp-title"></span>
        <span class="rp-tabs"></span>
        <span class="rp-runs"></span>
        <span class="rp-spacer"></span>
        <button type="button" data-rp="restart" title="${S.restart}">⟲</button>
        <button type="button" data-rp="all">${S.all}</button>
        <label class="rp-speed">${S.speed} <select data-rp-speed><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
        <button type="button" data-rp="play" class="rp-primary">▶ ${S.play}</button>
        <button type="button" data-rp="next">${S.next} ▸</button>
        ${opts.inline ? `<button type="button" data-rp="prompt">${S.showPrompt}</button><button type="button" data-rp="full" title="${S.full}">⤢</button>`
                      : `<button type="button" data-rp="close" aria-label="${S.close}">✕</button>`}
      </div>
      <div class="rp-progress"><i></i></div>
      <div class="rp-grid"></div></div>`;
    const root = host.querySelector(".rp-box");
    let sc = list[opts.scIndex || 0] || list[0], runIdx = 0, steps = [], shown = 0;
    const grid = root.querySelector(".rp-grid");

    function build() {
      const run = sc.esecuzioni[runIdx];
      grid.style.setProperty("--rp-cols", Math.min(run.riquadri.length, 4));
      grid.classList.remove("rp-solo");
      setTimeout(() => snapGrid(grid), 0);
      grid.innerHTML = run.riquadri.map((r) => paneHtml(r, sc.focus)).join("");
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
      T.stop(); shown = 0; step(1);
    }
    let playing = false;
    function finishVisible() {
      steps.forEach((nodes) => nodes.forEach(([, node]) => { if (!node.hidden && node._finish) node._finish(); }));
    }
    function setPlaying(v) {
      playing = v;
      const b = root.querySelector("[data-rp=play]"); if (b) b.textContent = v ? "❚❚ " + S.pause : "▶ " + S.play;
      if (!v) { T.stop(); finishVisible(); }
    }
    function step(n, o) {
      const animateIt = !(o && o.instant);
      const target = Math.max(1, Math.min(steps.length, shown + n));
      if (n < 0 || !animateIt) T.stop();
      steps.forEach((nodes, k) => nodes.forEach(([, node]) => {
        node.hidden = k >= target;
        if (k < target - 1 || !animateIt) { node._finish && node._finish(); }
      }));
      let dur = 0;
      if (target > shown) {
        const panes = Array.from(grid.querySelectorAll(".rp-pane"));
        steps[target - 1].forEach(([p, node]) => {
          if (animateIt) dur = Math.max(dur, animate(node, panes[p], T.later));
          else if (node.parentElement) node.parentElement.scrollTop = node.parentElement.scrollHeight;
        });
      }
      shown = target;
      const b = root.querySelector(".rp-progress i"); if (b) b.style.width = (100 * shown / steps.length) + "%";
      if (playing) {
        // The last message is still being written: stop once it is done,
        // not now (stopping finishes every message at once).
        if (shown >= steps.length) T.later(() => { if (playing) setPlaying(false); }, dur + 50);
        else T.later(() => { if (playing) step(1); }, dur + 350 / SPEED);
      }
      return dur;
    }
    const api = {
      next: () => { setPlaying(false); step(1); },
      prev: () => { setPlaying(false); step(-1); },
      toggle: () => { if (playing) setPlaying(false); else { setPlaying(true); if (shown >= steps.length) build(); else step(1); } },
      destroy: () => { setPlaying(false); finishVisible(); host.innerHTML = ""; },
      get scIndex() { return list.indexOf(sc); }
    };

    const tabs = root.querySelector(".rp-tabs");
    tabs.innerHTML = list.length > 1 ? list.map((s, i) =>
      `<button type="button" data-sc="${i}" aria-pressed="${s === sc}">${esc((IT ? s.title_it : s.title) || s.title || s.scenario)}</button>`).join("") : "";
    grid.addEventListener("click", (e) => {
      const mx = e.target.closest("[data-rp-max]");
      if (mx) {
        const pane = mx.closest(".rp-pane");
        const solo = !pane.classList.contains("rp-one");
        grid.querySelectorAll(".rp-pane").forEach((p) => p.classList.remove("rp-one"));
        grid.classList.toggle("rp-solo", solo);
        if (solo) pane.classList.add("rp-one");
        grid.querySelectorAll("[data-rp-max]").forEach((b) => { b.textContent = "⤢"; b.title = S.one; });
        if (solo) { mx.textContent = "⤡"; mx.title = S.both; }
        snapGrid(grid);
        return;
      }
      const t = e.target.closest(".rp-text");
      if (t && t.scrollHeight > t.clientHeight + 4 || t && t.classList.contains("rp-open")) t.classList.toggle("rp-open");
    });
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-sc]"); if (!b) return;
      setPlaying(false); sc = list[+b.dataset.sc]; runIdx = 0;
      tabs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      runs(); build();
    });
    const runsEl = root.querySelector(".rp-runs");
    function runs() {
      const n = sc.esecuzioni.length;
      runsEl.innerHTML = n > 1 ? sc.esecuzioni.map((r, i) =>
        `<button type="button" data-run="${i}" aria-pressed="${i === runIdx}">${S.run} ${i + 1}</button>`).join("") : "";
    }
    runsEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-run]"); if (!b) return;
      setPlaying(false); runIdx = +b.dataset.run; runs(); build();
    });
    root.querySelector(".rp-top").addEventListener("click", (e) => {
      const a = e.target.closest("[data-rp]"); if (!a) return;
      const act = a.dataset.rp;
      if (act === "next") api.next();
      else if (act === "all") { setPlaying(false); step(steps.length, { instant: true }); }
      else if (act === "restart") { setPlaying(false); build(); }
      else if (act === "play") api.toggle();
      else if (act === "full") { setPlaying(false); openOverlay(list, api.scIndex); }
      else if (act === "prompt") opts.onPrompt && opts.onPrompt();
      else if (act === "close") opts.onClose && opts.onClose();
    });
    const speedSel = root.querySelector("[data-rp-speed]");
    speedSel.value = String(SPEED);
    speedSel.addEventListener("change", (e) => {
      SPEED = +e.target.value;
      document.querySelectorAll("[data-rp-speed]").forEach((x) => { x.value = String(SPEED); });
    });
    if (list.length === 1) root.querySelector(".rp-title").textContent =
      (IT ? list[0].title_it : list[0].title) || list[0].title || "";
    runs(); build();
    return api;
  }

  /* ---------- full-screen overlay ---------- */
  let overlay = null, overlayApi = null;
  function closeOverlay() {
    if (!overlay) return;
    overlayApi && overlayApi.destroy(); overlay.remove(); overlay = null; overlayApi = null;
    document.removeEventListener("keydown", onKey, true);
  }
  function onKey(e) {
    if (!overlayApi) return;
    if (e.key === "Escape") closeOverlay();
    else if (e.key === " " || e.key === "ArrowRight" || e.key === "PageDown") overlayApi.next();
    else if (e.key === "ArrowLeft" || e.key === "PageUp") overlayApi.prev();
    else if (e.key === "p" || e.key === "P" || e.key === "Enter") overlayApi.toggle();
    else return;
    e.preventDefault(); e.stopPropagation();
  }
  function openOverlay(list, scIndex) {
    closeOverlay();
    overlay = document.createElement("div");
    overlay.className = "rp-overlay";
    document.body.appendChild(overlay);
    overlayApi = mountPlayer(overlay, list, { scIndex, onClose: closeOverlay });
    document.addEventListener("keydown", onKey, true);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeOverlay(); });
  }

  // Reveal scales the slide, so a pane can start between two screen pixels and
  // its text renders washed out (the right one, usually). Nudge the grid's
  // padding and gap so every pane starts on a whole pixel.
  function snapGrid(g) {
    if (!g || !g.closest(".rp-inline") || !window.Reveal || !Reveal.getScale) return;
    const sc = Reveal.getScale() || 1, d = window.devicePixelRatio || 1;
    const fx = (x) => (Math.round(x * d) / d - x) / sc;
    g.style.paddingLeft = ""; g.style.columnGap = "";
    const panes = () => Array.from(g.querySelectorAll(".rp-pane")).filter((p) => p.offsetParent);
    if (!panes().length || !g.offsetParent) return;
    for (let k = 0; k < 4; k++) {
      const ps = panes();
      g.style.paddingLeft = (parseFloat(getComputedStyle(g).paddingLeft) + fx(ps[0].getBoundingClientRect().x)) + "px";
      if (ps.length > 1) g.style.columnGap = (parseFloat(getComputedStyle(g).columnGap) + 2 * fx(ps[1].getBoundingClientRect().x)) + "px";
    }
  }
  const snapAll = () => document.querySelectorAll(".rp-inline .rp-grid").forEach(snapGrid);
  window.addEventListener("resize", () => setTimeout(snapAll, 100));
  if (window.Reveal && Reveal.on) { Reveal.on("slidechanged", () => setTimeout(snapAll, 50)); Reveal.on("resize", () => setTimeout(snapAll, 50)); }

  /* ---------- demo slides: the simulation is the default content ---------- */
  function attach(slide) {
    if (slide.querySelector(".rp-inline")) return;
    const bar = slide.querySelector(".demo-bar");
    if (!bar) return;
    const host = document.createElement("div");
    host.className = "rp-inline";
    bar.after(host);
    let api = null, shownBeat = null;
    const current = () => {
      const b = slide.querySelector(".prompt-strip button[aria-pressed='true']");
      return b && b.dataset.promptId;
    };
    // A small switch back to the prompt panel, for a trainer who wants to copy it.
    const back = document.createElement("button");
    back.type = "button"; back.className = "demo-replay"; back.dataset.replay = ""; back.hidden = true;
    back.textContent = "▶ " + S.showSim;
    const actions = slide.querySelector(".demo-panel-actions");
    if (actions) actions.prepend(back);
    back.addEventListener("click", () => { slide.classList.add("has-sim"); });
    const refresh = () => {
      const beat = current() || "";
      if (!hasBeat(beat)) {
        if (api) { api.destroy(); api = null; }
        shownBeat = null; slide.classList.remove("has-sim"); back.hidden = true; simLayout(false);
        return;
      }
      back.hidden = false;
      loadPart(partName(), () => {
        const list = scenariosFor(beat);
        const key = partName() + "|" + beat;
        if (!list.length) return;
        if (key !== shownBeat) {
          if (api) api.destroy();
          api = mountPlayer(host, list, { inline: true, onPrompt: () => { slide.classList.remove("has-sim"); simLayout(false); } });
          shownBeat = key;
        }
        slide.classList.add("has-sim");
        simLayout(true);
      });
    };
    // In simulation mode the slide is plain: a short title, and the sector and
    // tools line under the steps instead of above the windows.
    const h2 = slide.querySelector(".demo-head h2");
    const strip = slide.querySelector(".prompt-strip");
    function simLayout(on) {
      if (h2) {
        // The demo's own title stays after the dot: the questionnaire's
        // feedback items name each demo by it.
        const pre = S.simTitle + " " + (slide.dataset.demo || "").replace(/\D/g, "");
        if (!h2.textContent.startsWith(S.simTitle)) h2.dataset.orig = h2.textContent;
        const orig = h2.dataset.orig || "";
        if (on) {
          if (h2.textContent !== pre + " · " + orig) {
            h2.textContent = pre + " · ";
            const sub = document.createElement("span"); sub.className = "rp-subtitle"; sub.textContent = orig;
            h2.appendChild(sub);
          }
        } else if (orig && h2.textContent !== orig) h2.textContent = orig;
      }
      if (on && strip && bar.previousElementSibling !== strip) strip.after(bar);
      if (!on && host.previousElementSibling !== bar) host.before(bar);
      setTimeout(() => snapGrid(host.querySelector(".rp-grid")), 30);
    }
    back.addEventListener("click", () => simLayout(true));
    const files = slide.querySelector(".demo-files");
    if (files && !slide.querySelector(".rp-toolbox")) {
      const tb = document.createElement("button");
      tb.type = "button"; tb.className = "rp-toolbox"; tb.title = S.tools; tb.setAttribute("aria-label", S.tools);
      tb.textContent = "🧰";
      tb.addEventListener("click", (e) => { e.stopPropagation(); slide.classList.toggle("rp-tools-open"); });
      slide.appendChild(tb);
      slide.addEventListener("click", (e) => {
        if (!e.target.closest(".demo-files") && !e.target.closest(".rp-toolbox")) slide.classList.remove("rp-tools-open");
      });
    }
    slide._replayRefresh = refresh;
    new MutationObserver(refresh).observe(slide.querySelector(".prompt-strip") || slide,
      { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
    refresh();
  }
  function scan() { document.querySelectorAll(".demo-slide[data-demo]").forEach(attach); }
  document.addEventListener("change", (e) => {
    if (e.target && e.target.tagName === "SELECT") setTimeout(() =>
      document.querySelectorAll(".demo-slide[data-demo]").forEach((s) => s._replayRefresh && s._replayRefresh()), 50);
  });
  // Demo slides are filled by theory-widgets.js; wait for that.
  const start = () => { scan(); setTimeout(scan, 400); setTimeout(scan, 1500); };
  if (window.Reveal && Reveal.isReady && Reveal.isReady()) start();
  else if (window.Reveal && Reveal.on) Reveal.on("ready", start);
  window.addEventListener("load", start);
})();
