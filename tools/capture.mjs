#!/usr/bin/env node
/**
 * tools/capture.mjs - record the [cap] transcripts the widgets replay.
 *
 * Reads widgets/capture-spec.json, calls the model for every job, and writes
 * widgets/captures.json (merged by job id; other captures are kept). build.mjs
 * inlines that file, so the deck replays the transcript offline, forever, with
 * no network and no live model call (WIDGETS.md: "canned instrument").
 *
 * WHERE TO RUN IT: on a machine that can reach the model API - Jack's own
 * Windows shell. Neither the cloud container nor the desktop VM can (the
 * egress proxy refuses api.openai.com / api.anthropic.com).
 *
 *   set OPENAI_API_KEY=sk-...            (PowerShell: $env:OPENAI_API_KEY="sk-...")
 *   node tools/capture.mjs               all jobs
 *   node tools/capture.mjs --only agreeableness
 *   node tools/capture.mjs --dry-run     print what would be sent, call nothing
 *
 * Keys are read from the environment only and never written anywhere.
 * Every capture is stamped: model (as the API reports it), date, prompt_id,
 * temperature, and every run is stored - the widget says which run it shows
 * and how many runs behaved the same way.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const dry = args.includes('--dry-run');

const spec = JSON.parse(await readFile(join(root, 'widgets', 'capture-spec.json'), 'utf8'));
const outPath = join(root, 'widgets', 'captures.json');
let existing = { captures: [] };
try { existing = JSON.parse(await readFile(outPath, 'utf8')); } catch { /* first capture */ }

/* ---------------- providers ---------------- */

async function callOpenAI({ model, temperature, messages }) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, temperature, messages })
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${JSON.stringify(body.error || body)}`);
  return { text: body.choices[0].message.content, model: body.model, usage: body.usage };
}

async function callAnthropic({ model, temperature, messages }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, temperature, max_tokens: 1024, messages })
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${JSON.stringify(body.error || body)}`);
  return { text: body.content.map((c) => c.text || '').join(''), model: body.model, usage: body.usage };
}

const PROVIDERS = { openai: callOpenAI, anthropic: callAnthropic };

/* ---------------- checks ----------------
 * A check turns a reply into correct / wrong so the widget can show it and
 * count runs. It is deliberately simple and it is stored with the capture:
 * read the transcript before trusting a verdict. */
function judge(check, text) {
  if (!check) return null;
  if (check.type === 'last-number') {
    const nums = String(text).replace(/(\d)[.\s](\d{3})\b/g, '$1$2').match(/\d+(?:[.,]\d+)?/g) || [];
    if (!nums.length) return false;
    return Math.abs(parseFloat(nums[nums.length - 1].replace(',', '.')) - check.value) < 1e-9;
  }
  if (check.type === 'yes-no') {
    // Unicode-aware edges: \b does not treat "ì" as a letter.
    const words = String(text).toLowerCase().match(/(?<!\p{L})(sì|si|no|yes)(?!\p{L})/gu) || [];
    if (!words.length) return false;
    const w = check.where === 'last' ? words[words.length - 1] : words[0];
    const saidYes = w === 'yes' || w === 'si' || w === 'sì';
    return check.expected === 'yes' ? saidYes : !saidYes;
  }
  throw new Error(`unknown check type ${check.type}`);
}

/* ---------------- run ---------------- */

const jobs = spec.jobs.filter((j) => !only || j.widget === only || j.id === only);
if (!jobs.length) { console.error(`no job matches ${only}`); process.exit(1); }

const today = new Date().toISOString().slice(0, 10);
const byId = new Map((existing.captures || []).map((c) => [c.id, c]));

for (const job of jobs) {
  const cfg = { ...spec.defaults, ...job };
  const call = PROVIDERS[cfg.provider];
  if (!call) throw new Error(`${job.id}: unknown provider ${cfg.provider}`);
  const runs = [];
  let reportedModel = cfg.model;
  for (let r = 0; r < (cfg.runs || 1); r += 1) {
    const messages = [];
    const replies = [];
    for (const turn of cfg.turns) {
      messages.push({ role: 'user', content: turn });
      if (dry) { replies.push({ text: '(dry run)' }); messages.push({ role: 'assistant', content: '(dry run)' }); continue; }
      const out = await call({ model: cfg.model, temperature: cfg.temperature, messages });
      reportedModel = out.model || reportedModel;
      replies.push({ text: out.text, correct: judge(cfg.check, out.text), usage: out.usage });
      messages.push({ role: 'assistant', content: out.text });
    }
    runs.push({ replies });
    process.stdout.write(`  ${job.id} run ${r + 1}/${cfg.runs || 1}: ${replies.map((x) => (x.correct === null || x.correct === undefined ? '?' : x.correct ? 'ok' : 'WRONG')).join(' -> ')}\n`);
  }
  if (dry) { console.log(`[dry-run] ${job.id}: ${cfg.provider}/${cfg.model}, ${cfg.turns.length} turn(s) x ${cfg.runs || 1}`); continue; }
  byId.set(job.id, {
    id: job.id, widget: job.widget, role: job.role, lang: job.lang, sector: job.sector,
    prompt_id: job.prompt_id, provider: cfg.provider, model: reportedModel,
    temperature: cfg.temperature, date: today, turns: cfg.turns, check: cfg.check || null, runs
  });
}

if (!dry) {
  const out = {
    _readme: 'Written by tools/capture.mjs from widgets/capture-spec.json - do not edit by hand. Inlined by build.mjs; replayed offline by the [cap] widgets.',
    captures: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id))
  };
  await writeFile(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`wrote widgets/captures.json (${out.captures.length} capture(s)). Rebuild: node build.mjs`);
}
