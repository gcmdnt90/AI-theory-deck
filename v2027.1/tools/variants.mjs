/**
 * tools/variants.mjs - old/new/mixed/popup variants, resolved at build time.
 *
 * A slide under comparison is ONE <section data-variant-slide="ID">. Inside
 * it, elements carry data-variant="old" or data-variant="new"; an old element
 * may also carry data-mixed="hide" to drop out of mixed mode. The mode of each
 * slide comes from widgets/variants.json (the preview's export).
 *
 *   resolveVariants(html, { modes, strip, isPending })
 *
 * always stamps data-vmode on each variant section; with strip=true (the
 * published build) it also deletes the elements the chosen mode never shows,
 * so GitHub Pages does not serve both versions of a slide. A slide whose new
 * variant still waits for data (captures, precomputed scores) is forced back
 * to "old" in the published build and flagged in the preview.
 *
 * No dependency on purpose: `node build.mjs` must stay the only command. The
 * scanner below understands exactly what the module fragments use - ordinary
 * nested elements, void elements, comments - and nothing more.
 */

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
export const MODES = ['old', 'new', 'mixed', 'popup'];

/** End index (exclusive) of the element whose open tag starts at `start`. */
export function elementEnd(html, start) {
  const open = /^<([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/.exec(html.slice(start));
  if (!open) throw new Error(`variants: no open tag at ${start}`);
  const name = open[1].toLowerCase();
  const afterOpen = start + open[0].length;
  if (VOID.has(name) || open[2] === '/') return afterOpen;
  const re = new RegExp(`<!--[\\s\\S]*?-->|<(/?)${name}\\b[^>]*>`, 'gi');
  re.lastIndex = afterOpen;
  let depth = 1;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith('<!--')) continue;
    depth += m[1] ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  throw new Error(`variants: unclosed <${name}> at ${start}`);
}

function attr(tag, name) {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? m[1] : null;
}

/** Which elements does `mode` never show? */
function dropped(tag, mode) {
  const v = attr(tag, 'data-variant');
  if (v === 'new') return mode === 'old';
  if (v === 'old') return mode === 'new' || (mode === 'mixed' && attr(tag, 'data-mixed') === 'hide');
  return false;
}

function stripInside(body, mode) {
  let out = '';
  let i = 0;
  const re = /<([a-zA-Z][\w-]*)\b[^>]*\sdata-variant="(?:old|new)"[^>]*>/g;
  let m;
  while ((m = re.exec(body))) {
    if (!dropped(m[0], mode)) continue;
    const end = elementEnd(body, m.index);
    // Take the element's own indentation line with it, so the output stays tidy.
    let from = m.index;
    const lineStart = body.lastIndexOf('\n', from - 1) + 1;
    if (/^[ \t]*$/.test(body.slice(lineStart, from))) from = lineStart;
    let to = end;
    if (body[to] === '\n') to += 1;
    out += body.slice(i, from);
    i = to;
    re.lastIndex = end;
  }
  return out + body.slice(i);
}

/**
 * @param {string} html   assembled deck (one language)
 * @param {object} opts   { modes: {id: mode}, strip: bool, isPending: (section open tag) => string|null,
 *                          report: (msg) => void }
 */
export function resolveVariants(html, { modes = {}, strip = false, isPending = () => null, report = () => {} } = {}) {
  const re = /<section\b[^>]*\sdata-variant-slide="([^"]+)"[^>]*>/g;
  let out = '';
  let i = 0;
  let m;
  const seen = [];
  const applied = {};
  while ((m = re.exec(html))) {
    const id = m[1];
    seen.push(id);
    const end = elementEnd(html, m.index);
    let mode = modes[id] || 'old';
    if (!MODES.includes(mode)) { report(`${id}: unknown mode "${mode}", using old`); mode = 'old'; }
    const pending = isPending(m[0]);
    let openTag = m[0].replace(/\sdata-vmode="[^"]*"/, '');
    if (pending) {
      if (strip && mode !== 'old') { report(`${id}: "${mode}" requested but ${pending} - published as old`); mode = 'old'; }
      if (!strip) openTag = openTag.replace(/>$/, ` data-variant-pending="${pending}">`);
    }
    openTag = openTag.replace(/>$/, ` data-vmode="${mode}">`);
    applied[id] = mode;
    const inner = html.slice(m.index + m[0].length, end);
    out += html.slice(i, m.index) + openTag + (strip ? stripInside(inner, mode) : inner);
    i = end;
    re.lastIndex = end;
  }
  return { html: out + html.slice(i), ids: seen, applied };
}
