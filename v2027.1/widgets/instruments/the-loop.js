/* 4.3 The loop [struct] - WIDGETS.md.
 * decide -> act -> observe -> decide, with tools and memory hanging off it in
 * violet (around the model). The last beat holds on the decision to stop and
 * shows the loop failing to exit: stopping is one more decision of the model.
 * Replaces chatbots-vs-agentic-systems-light*.png, whose baked-in model name
 * aged; there is no model name here to re-edit. It does NOT show an agent
 * choosing what to read - that is demo D4. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  // Geometry (SVG user units, viewBox 560 x 300). Chatbot column on the left,
  // the loop centred on the right with its three nodes on a circle.
  const CX = 350, CY = 150, R = 86;
  const at = (deg) => [CX + R * Math.cos((deg * Math.PI) / 180), CY + R * Math.sin((deg * Math.PI) / 180)];
  const [dx, dy] = at(-90), [ax, ay] = at(35), [ox, oy] = at(145);
  const NW = 100, NH = 34;   // node box

  I.register("the-loop", (root) => {
    const host = root.querySelector("[data-loop]");
    // Arrow arcs run along the circle between node edges.
    const arcPt = (deg) => at(deg).map((v) => v.toFixed(1)).join(" ");
    const arc = (a, b) => `M ${arcPt(a)} A ${R} ${R} 0 0 1 ${arcPt(b)}`;
    const box = (x, y, cls, label) =>
      `<g class="lp-node ${cls}"><rect x="${x - NW / 2}" y="${y - NH / 2}" width="${NW}" height="${NH}" rx="${cls ? NH / 2 : 8}"/><text class="lp-t" x="${x}" y="${y + 5}" text-anchor="middle">${esc(label)}</text></g>`;
    host.innerHTML = `
      <svg class="lp-svg" viewBox="0 0 560 300" role="img" aria-label="${esc(t("Chatbot turn and agentic loop", "Turno di chatbot e ciclo agentico"))}">
        <defs><marker id="lp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="lp-head"/></marker></defs>

        <g class="lp-chat">
          <text class="lp-cap" x="70" y="30" text-anchor="middle">${esc(t("chatbot", "chatbot"))}</text>
          <rect class="lp-io" x="20" y="50" width="100" height="30" rx="6"/><text class="lp-t" x="70" y="70" text-anchor="middle">${esc(t("request", "richiesta"))}</text>
          <line class="lp-edge" x1="70" y1="82" x2="70" y2="120" marker-end="url(#lp-arrow)"/>
          <rect class="lp-model" x="20" y="124" width="100" height="36" rx="18"/><text class="lp-t" x="70" y="147" text-anchor="middle">${esc(t("model", "modello"))}</text>
          <line class="lp-edge" x1="70" y1="162" x2="70" y2="200" marker-end="url(#lp-arrow)"/>
          <rect class="lp-io" x="20" y="204" width="100" height="30" rx="6"/><text class="lp-t" x="70" y="224" text-anchor="middle">${esc(t("answer", "risposta"))}</text>
          <text class="lp-sub" x="70" y="258" text-anchor="middle">${esc(t("one turn, then it waits", "un turno, poi aspetta"))}</text>
        </g>

        <g class="lp-agent">
          <path class="lp-ring" id="lp-ring" d="M ${arcPt(-90)} A ${R} ${R} 0 1 1 ${arcPt(269.9)}"/>
          <path class="lp-edge" d="${arc(-58, 8)}" marker-end="url(#lp-arrow)"/>
          <path class="lp-edge" d="${arc(62, 118)}" marker-end="url(#lp-arrow)"/>
          <path class="lp-edge" d="${arc(172, 238)}" marker-end="url(#lp-arrow)"/>
          <circle class="lp-token" r="7"><animateMotion dur="3.2s" repeatCount="indefinite"><mpath href="#lp-ring"/></animateMotion></circle>
          ${box(dx, dy, "is-decide", t("decides", "decide"))}
          ${box(ax, ay, "", t("acts", "agisce"))}
          ${box(ox, oy, "", t("observes", "osserva"))}
          <g class="lp-around">
            <line x1="${ax + 30}" y1="${ay + NH / 2}" x2="${ax + 50}" y2="262"/><rect x="${ax + 6}" y="262" width="92" height="28" rx="6"/><text class="lp-t" x="${ax + 52}" y="281" text-anchor="middle">${esc(t("tools", "strumenti"))}</text>
            <line x1="${ox - 30}" y1="${oy + NH / 2}" x2="${ox - 50}" y2="262"/><rect x="${ox - 98}" y="262" width="92" height="28" rx="6"/><text class="lp-t" x="${ox - 52}" y="281" text-anchor="middle">${esc(t("memory", "memoria"))}</text>
          </g>
          <g class="lp-stop">
            <line class="lp-exit" x1="${dx + NW / 2}" y1="${dy}" x2="448" y2="${dy}"/>
            <rect x="448" y="${dy - 15}" width="96" height="30" rx="6"/><text class="lp-t" x="496" y="${dy + 5}" text-anchor="middle">${esc(t("stop?", "fermarsi?"))}</text>
          </g>
          <text class="lp-count" x="${CX}" y="${CY + 8}" text-anchor="middle"></text>
        </g>
      </svg>
      <p class="lp-caption"></p>`;

    const svg = host.querySelector("svg");
    const count = host.querySelector(".lp-count");
    const caption = host.querySelector(".lp-caption");
    let timer = null;
    const stopTimer = () => { if (timer) { clearInterval(timer); timer = null; } };

    const CAPS = [
      "",
      t("A chatbot: one request, one answer.", "Un chatbot: una richiesta, una risposta."),
      t("An agentic system: the same model, run in a loop, with tools and memory around it.", "Un sistema agentico: lo stesso modello, eseguito in un ciclo, con strumenti e memoria intorno."),
      t("Every round is one more model call: decide, act, observe.", "Ogni giro è una chiamata in più al modello: decide, agisce, osserva."),
      t("Stopping is a decision of the model as well: if it never takes it, the loop does not end.", "Anche fermarsi è una decisione del modello: se non la prende, il ciclo non finisce.")
    ];

    return {
      beats: 4,
      set(b) {
        stopTimer();
        svg.dataset.stage = String(b);
        caption.textContent = CAPS[b];
        // Round counter: beat 3 counts 1..3 live; beat 4 is a FIXED final
        // state (7 rounds, no exit) so the slide ends the same way every time.
        if (b === 3) {
          let n = 1;
          count.textContent = `${t("round", "giro")} ${n}`;
          timer = setInterval(() => {
            n += 1;
            count.textContent = `${t("round", "giro")} ${n}`;
            if (n >= 3) stopTimer();
          }, 3200);
        } else if (b === 4) {
          count.textContent = `${t("round", "giro")} 7`;
        } else {
          count.textContent = "";
        }
      }
    };
  });
})();
