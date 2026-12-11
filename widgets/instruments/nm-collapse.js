/* 4.4 n×m collapse [calc] - WIDGETS.md.
 * Arithmetic only: n applications and m tools need n·m bespoke connections
 * without a shared protocol, n+m with one. It is a modelling claim, not a
 * measurement - the widget must not suggest how many integrations a company
 * would actually save. The USB-C quotation on the slide stays: a real
 * citation outranks an animation. */
(() => {
  const I = window.AITInstruments;
  if (!I) return;
  const { t, esc } = I;

  const W = 520, H = 186, XA = 70, XB = W - 70, XH = W / 2;
  const ys = (k, n) => (n === 1 ? H / 2 : 30 + (k * (H - 46)) / (n - 1));

  I.register("nm-collapse", (root) => {
    const host = root.querySelector("[data-nm]");
    host.innerHTML = `
      <div class="nm-controls">
        <label><span>${esc(t("applications", "applicazioni"))} <b data-out="n"></b></span><input type="range" min="1" max="8" value="5" data-in="n"></label>
        <label><span>${esc(t("tools", "strumenti"))} <b data-out="m"></b></span><input type="range" min="1" max="8" value="6" data-in="m"></label>
      </div>
      <svg class="nm-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("Connections between applications and tools", "Collegamenti tra applicazioni e strumenti"))}"></svg>
      <div class="nm-count">
        <p class="nm-mul"><span>n × m</span> <b data-out="mul"></b> ${esc(t("custom connections", "collegamenti su misura"))}</p>
        <p class="nm-add"><span>n + m</span> <b data-out="add"></b> ${esc(t("with one protocol", "con un protocollo"))}</p>
      </div>
      <p class="instr-src">${esc(t("Arithmetic, not a count of the integrations a company would save.", "Aritmetica, non un conteggio delle integrazioni che un'azienda risparmierebbe."))}</p>`;

    const svg = host.querySelector("svg");
    const inN = host.querySelector('[data-in="n"]');
    const inM = host.querySelector('[data-in="m"]');
    const out = (k) => host.querySelector(`[data-out="${k}"]`);
    let stage = 0; // 0 nodes only, 1 n×m wires, 2 through the protocol

    const draw = () => {
      const n = Number(inN.value), m = Number(inM.value);
      out("n").textContent = n;
      out("m").textContent = m;
      out("mul").textContent = n * m;
      out("add").textContent = n + m;
      host.querySelector(".nm-mul").classList.toggle("is-on", stage === 1);
      host.querySelector(".nm-add").classList.toggle("is-on", stage === 2);
      let wires = "";
      if (stage === 1) {
        for (let i = 0; i < n; i += 1) for (let j = 0; j < m; j += 1) {
          wires += `<line class="nm-wire" x1="${XA}" y1="${ys(i, n)}" x2="${XB}" y2="${ys(j, m)}"/>`;
        }
      } else if (stage === 2) {
        for (let i = 0; i < n; i += 1) wires += `<line class="nm-wire is-hub" x1="${XA}" y1="${ys(i, n)}" x2="${XH}" y2="${H / 2}"/>`;
        for (let j = 0; j < m; j += 1) wires += `<line class="nm-wire is-hub" x1="${XH}" y1="${H / 2}" x2="${XB}" y2="${ys(j, m)}"/>`;
      }
      const nodesA = Array.from({ length: n }, (_, i) => `<rect class="nm-app" x="${XA - 44}" y="${ys(i, n) - 7}" width="44" height="14" rx="3"/>`).join("");
      const nodesB = Array.from({ length: m }, (_, j) => `<rect class="nm-tool" x="${XB}" y="${ys(j, m) - 7}" width="44" height="14" rx="3"/>`).join("");
      const hub = stage === 2 ? `<rect class="nm-hub" x="${XH - 32}" y="${H / 2 - 14}" width="64" height="28" rx="14"/><text class="nm-hub-t" x="${XH}" y="${H / 2 + 5}" text-anchor="middle">MCP</text>` : "";
      svg.innerHTML = `${wires}${nodesA}${nodesB}${hub}
        <text class="nm-col" x="${XA - 22}" y="14" text-anchor="middle">${esc(t("apps", "app"))}</text>
        <text class="nm-col" x="${XB + 22}" y="14" text-anchor="middle">${esc(t("tools", "strumenti"))}</text>`;
    };
    // Dragging a slider before any beat shows the wires straight away.
    [inN, inM].forEach((el) => el.addEventListener("input", () => { if (stage === 0) stage = 1; draw(); }));

    return {
      beats: 2,
      set(b) {
        stage = b;
        inN.value = 5; inM.value = 6;   // the notes' example: 30 against 11
        draw();
      }
    };
  });
})();
