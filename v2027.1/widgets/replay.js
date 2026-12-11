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
    tag.src = "widgets/data/" + INDEX.dir + "/" + part + ".js";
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
    error: "Errore", file: "File"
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
    error: "Error", file: "File"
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

  /* ---------- overlay ---------- */
  let overlay = null;
  function close() {
    if (!overlay) return;
    stopAll(); overlay.remove(); overlay = null;
    document.removeEventListener("keydown", onKey, true);
  }
  function onKey(e) {
    if (!overlay) return;
    if (e.key === "Escape") { close(); }
    else if (e.key === " " || e.key === "ArrowRight" || e.key === "PageDown") { overlay._next(); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { overlay._prev(); }
    else if (e.key === "p" || e.key === "P" || e.key === "Enter") { overlay._toggle(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  }

  const APP = IT ? { ollama: "Modello locale (Ollama)", anthropic: "Claude (API)", openai: "OpenAI (API)", google: "Gemini (API)" }
                 : { ollama: "Local model (Ollama)", anthropic: "Claude (API)", openai: "OpenAI (API)", google: "Gemini (API)" };
  const chipText = (t) => IT ? t : String(t).replace(/ sì$/, " yes");
  function paneHtml(r) {
    const chips = (r.stato || []).map((c) =>
      `<span class="rp-chip${c.off ? " off" : ""}" title="${esc(c.off ? S.dropped + ": " + (c.motivo || "") : S.sent)}">${esc(chipText(c.testo))}</span>`).join("");
    const egress = Array.from(new Set((r.chat || []).flatMap((c) => c.egress || [])));
    const net = r.provider === "ollama" ? `<span class="rp-chip net local">${S.local}</span>`
      : egress.map((h) => `<span class="rp-chip net">→ ${esc(h)}</span>`).join("");
    const reg = r.registrazione || {};
    return `<div class="rp-pane">
      <div class="rp-head"><span class="rp-app">${esc(APP[r.provider] || r.app)}</span><span class="rp-model">${esc(r.modello)}</span></div>
      <div class="rp-chips">${chips}${net}</div>
      <div class="rp-flow"></div>
      <div class="rp-foot">${(r.uso && (r.uso.input || r.uso.output)) ? `${r.uso.input}+${r.uso.output} ${S.tokens} · ${r.latenza_s}s · ` : ""}${esc((reg.data || "").slice(0, 10))} · ${S.file} ${esc(reg.file || "")} · sha256 ${esc((reg.sha256 || "").slice(0, 12))}${r.errore ? `<br><span class="rp-err">${S.error}: ${esc(r.errore)}</span>` : ""}</div>
    </div>`;
  }

  const ICON = { utente: "👤", ia: "✦", ragionamento: "💭", strumento: "🛠", risultato: "↩", fonte: "📚",
                 sistema: "📌", nota: "ℹ" };
  const TOOL_ICON = { list_files: "📁", read_file: "📄", write_file: "✏️", save_memory: "🧠" };
  function msgNode(m) {
    const d = document.createElement("div");
    d.className = "rp-msg rp-" + (m.chi || "ia");
    const icon = (m.chi === "strumento" || m.chi === "risultato") && TOOL_ICON[m.etichetta]
      ? TOOL_ICON[m.etichetta] : (ICON[m.chi] || "");
    const label = (S.who[m.chi] || m.chi) + (m.etichetta ? " · " + m.etichetta : "");
    d.innerHTML = `<span class="rp-who"><span class="rp-ico">${icon}</span>${esc(label)}</span><div class="rp-text">${md(m.testo)}</div>` +
      (m.troncato ? `<span class="rp-cut">⚠ ${S.cut}</span>` : "");
    d._m = m;
    return d;
  }

  /* ---------- animation ----------
   * Pacing comes from the recording: a model message waits in proportion to the
   * real latency of that call (a counter shows the real seconds), then types out.
   * Compressed for the room; the speed control scales everything. */
  let SPEED = 1;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  function stopAll() { timers.forEach(clearTimeout); timers.clear(); }

  function animate(node, pane) {
    const m = node._m;
    if (!m) return 400;
    node.classList.remove("rp-in"); void node.offsetWidth; node.classList.add("rp-in");
    const textEl = node.querySelector(".rp-text");
    if (m.chi === "ia") {
      const real = Math.max(0.3, +m.s || 1.5);
      const wait = Math.min(2600, 500 + real * 180) / SPEED;
      const type = Math.min(5500, 900 + m.testo.length * 2.2) / SPEED;
      const full = textEl.innerHTML;
      textEl.innerHTML = `<span class="rp-wait"><i></i><i></i><i></i> ${S.waiting} <b class="rp-clock">0.0 s</b></span>`;
      const clock = textEl.querySelector(".rp-clock");
      const net = pane && pane.querySelector(".rp-chip.net");
      if (net) net.classList.add("rp-live");
      const t0 = performance.now();
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / wait);
        if (clock) clock.textContent = (real * k).toFixed(1) + " s";
        if (k < 1 && node.isConnected) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      later(() => {
        if (node._done) return;
        if (net) net.classList.remove("rp-live");
        const plain = m.testo; const t1 = performance.now();
        textEl.classList.add("rp-typing");
        const typeTick = () => {
          const k = Math.min(1, (performance.now() - t1) / type);
          textEl.textContent = plain.slice(0, Math.ceil(plain.length * k));
          textEl.scrollTop = textEl.scrollHeight;
          node.parentElement && (node.parentElement.scrollTop = node.parentElement.scrollHeight);
          if (k < 1 && node.isConnected && !node._done) requestAnimationFrame(typeTick);
          else node._finish();
        };
        requestAnimationFrame(typeTick);
      }, wait);
      node._finish = () => {
        node._done = true;
        textEl.innerHTML = full; textEl.classList.remove("rp-typing");
        if (net) net.classList.remove("rp-live");
        if (!node.querySelector(".rp-time"))
          node.insertAdjacentHTML("beforeend", `<span class="rp-time" title="${S.realtime}">⏱ ${real.toFixed(1)} s</span>`);
      };
      return wait + type + 300;
    }
    if (m.chi === "strumento") { node.classList.add("rp-pulse"); return 900 / SPEED; }
    if (m.chi === "fonte") { node.classList.add("rp-pulse"); return 1400 / SPEED; }
    if (m.chi === "utente") return 1300 / SPEED;
    return 800 / SPEED;
  }

  function open(beat) {
    loadPart(partName(), () => openLoaded(beat));
  }
  function openLoaded(beat) {
    const list = scenariosFor(beat);
    if (!list.length) return;
    close();
    overlay = document.createElement("div");
    overlay.className = "rp-overlay";
    overlay.innerHTML = `<div class="rp-box">
      <div class="rp-top">
        <span class="rp-badge">● ${S.badge}</span>
        <span class="rp-title"></span>
        <span class="rp-tabs"></span>
        <span class="rp-runs"></span>
        <span class="rp-spacer"></span>
        <button type="button" data-rp="restart">${S.restart}</button>
        <button type="button" data-rp="all">${S.all}</button>
        <label class="rp-speed">${S.speed} <select data-rp-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
        <button type="button" data-rp="play" class="rp-primary">▶ ${S.play}</button>
        <button type="button" data-rp="next">${S.next} ▸</button>
        <button type="button" data-rp="close" aria-label="${S.close}">✕</button>
      </div>
      <div class="rp-progress"><i></i></div>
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
      stopAll(); shown = 0; step(1);
    }
    let playing = false;
    const playBtn = () => overlay.querySelector("[data-rp=play]");
    const bar = () => overlay.querySelector(".rp-progress i");
    function setPlaying(v) {
      playing = v;
      const b = playBtn(); if (b) b.textContent = v ? "❚❚ " + S.pause : "▶ " + S.play;
      if (!v) stopAll();
    }
    function step(n, opts) {
      const animateIt = !(opts && opts.instant);
      const target = Math.max(1, Math.min(steps.length, shown + n));
      if (n < 0 || !animateIt) stopAll();
      steps.forEach((nodes, k) => nodes.forEach(([, node]) => {
        node.hidden = k >= target;
        if (k < target - 1 || !animateIt) { node._finish && node._finish(); }
      }));
      let dur = 0;
      if (target > shown) {
        const panes = Array.from(grid.querySelectorAll(".rp-pane"));
        steps[target - 1].forEach(([p, node]) => {
          if (animateIt) dur = Math.max(dur, animate(node, panes[p]));
          node.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
      }
      shown = target;
      const b = bar(); if (b) b.style.width = (100 * shown / steps.length) + "%";
      if (playing) {
        if (shown >= steps.length) setPlaying(false);
        else later(() => { if (playing) step(1); }, dur + 350 / SPEED);
      }
      return dur;
    }
    overlay._next = () => { setPlaying(false); step(1); };
    overlay._prev = () => { setPlaying(false); step(-1); };
    overlay._toggle = () => { if (playing) setPlaying(false); else { setPlaying(true); if (shown >= steps.length) { build(); } else step(1); } };

    const tabs = overlay.querySelector(".rp-tabs");
    tabs.innerHTML = list.length > 1 ? list.map((s, i) =>
      `<button type="button" data-sc="${i}" aria-pressed="${i === 0}">${esc((IT ? s.title_it : s.title) || s.title || s.scenario)}</button>`).join("") : "";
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
      ({ next: overlay._next, all: () => { setPlaying(false); step(steps.length, { instant: true }); },
         restart: () => { setPlaying(false); build(); }, play: overlay._toggle, close })[a.dataset.rp]();
    });
    overlay.querySelector("[data-rp-speed]").value = String(SPEED);
    overlay.querySelector("[data-rp-speed]").addEventListener("change", (e) => { SPEED = +e.target.value; });
    if (list.length === 1) overlay.querySelector(".rp-title").textContent =
      (IT ? list[0].title_it : list[0].title) || list[0].title || "";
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
      const beat = current() || "";
      btn.hidden = !hasBeat(beat);
      btn.textContent = "▶ " + S.open;
      if (!btn.hidden) loadPart(partName(), () => {
        const n = scenariosFor(beat).length;
        btn.textContent = "▶ " + S.open + (n > 1 ? ` (${n})` : "");
      });
    };
    slide._replayRefresh = refresh;
    btn.addEventListener("click", () => open(current()));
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
