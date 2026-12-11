# Widgets — decisions from the grill session, 2026-09-22/23

Companion to `ART-DIRECTION.md` (visual system), `PROMPTS.md` (demo prompts) and
`CONTEXT.md` (deck-wide rules). This file is the source of truth for what a
widget is, which slides get one, and what each one is allowed to claim.

M1's three widgets (tokenizer, next-token bars, temperature) are **grandfathered**
and are the graphic exemplar. Everything below is M2–M5.

## What a widget is

A **canned instrument**: real data, frozen beforehand, deterministic, offline, no
network, no live model call. It replaces an example Jack currently *tells* with
one the room *sees*. It is not a demo — Banco owns the five live demonstrations
(D1–D5) and nothing here replaces them.

- **Driven on stage**: a scripted beat sequence, ~40s, fixed final state. This is
  what Jack runs live, so widget duration is bounded and the presenter-view plan
  line stays honest.
- **Explored on the site**: free-input affordances stay in the DOM for someone
  re-reading the published deck alone.

### Provenance classes

Every widget declares one. A widget animates over something real.

| Class | Meaning |
|---|---|
| `[calc]` | computed offline in the browser (tokenizer, cosine, softmax, arithmetic) |
| `[pub]` | a figure from a cited paper, shown with its source and date |
| `[cap]` | a transcript captured once from a real system and frozen |
| `[struct]` | drawn. **Only** where the claim is structural or definitional and has no empirical content |
| `[ill]` | a generated illustration (e.g. a video made with an image/video model) of how an interface behaves. Not evidence of anything; added 2026-10-02 for 2.3 |

An empirical claim ("it degrades in the middle") always needs `[pub]` or `[cap]`.
A structural claim (a loop, a handshake, an activation rule) may be `[struct]`.

### Uniqueness rule

**Concept uniqueness, not mechanism uniqueness.** Two widgets may share an
interaction (two sliders, two meters) provided they teach different things. What
is forbidden is the same concept taught twice. There is no build-time shape check.

### Relationship to Banco

A widget may precede a demo that covers related ground, but it shows the static
mechanism only and stops before the consequence the demo exists to deliver.
Where the collision is inside the same module (2.3/D2, 4.3/D4, 5.3/D5) the widget
is scoped to the half the demo does not run.

### Colour

From `ART-DIRECTION.md`, which is semantic, not decorative: cyan = inside the
model, violet = around the model, amber = follow this signal, green = judgement
and verification, red = risk and injection. A widget's palette is **derived from
what it teaches**, not chosen.

## The variant switcher (old / new / mixed / popup)

So a change can be compared before it is published. Implemented 2026-09-25.

- One `<section>` per slide, never two. The section carries
  `data-variant-slide="<id>"`; inside it, existing elements carry
  `data-variant="old"`, the widget carries `data-variant="new"`. An old element
  that should also disappear in mixed mode carries `data-mixed="hide"`.
- Four modes:
  - **old** — the slide as it was;
  - **new** — the widget replaces the old elements;
  - **mixed** — the widget plus the old elements not marked `data-mixed="hide"`;
  - **popup** — the old slide, plus a small button (top right) that opens the
    widget in an overlay. Beats are then driven by the widget's stepper, not by
    the arrow key.
- Slide count never changes, so `data-min`, the plan-line minutes and `data-nid`
  are all untouched and the faked-clock test stays green. This is the whole
  reason for the single-section design — do not "simplify" it into two sections.
- `node build.mjs` writes **two** SME files:
  - `index.html` — published. Each variant slide is fixed to the mode in
    `widgets/variants.json` (missing = `old`) and the unchosen subtree is
    **stripped** (`tools/variants.mjs`), so GitHub Pages never serves both.
  - `preview.html` — git-ignored, never published. Keeps every variant and
    loads the switcher panel (`widgets/instruments/variants.js`): per-slide
    old/new/mixed/popup, "all slides", and **export variants.json**. `M` cycles
    the current slide. Choices persist per slide in localStorage.
- Workflow: open `preview.html`, compare, export, drop the file in `widgets/`,
  `node build.mjs`, commit `widgets/variants.json` + `index.html`.
- A variant slide may declare what its new version needs:
  `data-requires="captures:<widget> data:<name>"`. While any of it is missing
  the published build keeps the slide on `old` (and says so), and the preview
  panel flags it in red. `5.2-fluency-callback` requires the 5.1 captures on
  purpose: its new card points back at a widget that must exist — set 5.1 and
  5.2 to matching modes.

## Beats on stage

Each widget declares N beats. **Since 2026-10-28 beats are manual** (Jack: navigation must feel like the M1
temperature slider — the arrow keys / clicker only change slide). `BEATS_ON_NAV = false` in
`widgets/instruments/core.js`; set it to `true` to get the old behaviour back (N hidden Reveal
fragments per staged widget). A widget whose own controls reach every beat (tabs, slider, picks)
returns `controls: true` and gets no stepper: activation-trace, cumulative-resend, document-rail,
open-questions, position-slider, two-readers. The others (agreeableness, autonomy-spectrum,
boundary-sorter, nm-collapse, prompted-half, scale-jump) keep the stepper, now always visible and
larger (`.instr-manual`). A widget keeps its state when you leave the slide and come back.

## Captures and precomputed data

Deck-local and independent of Banco's `recordings/`.

- `[cap]` transcripts: `tools/capture.mjs` (Node, no dependency) reads
  `widgets/capture-spec.json` and writes `widgets/captures.json`, inlined by
  `build.mjs`. Run it from a shell that can reach the model API — Jack's own
  Windows shell (`set OPENAI_API_KEY=…` then `node tools/capture.mjs`); the
  container and the desktop VM cannot. Every capture stamps `model` (as the
  API reports it), `date`, `prompt_id`, `temperature`, and **every run**: the
  widget states which run it shows and how many runs behaved the same, so
  nothing is cherry-picked silently. `build.mjs` warns when a capture is older
  than six months.
- The prompts in `capture-spec.json` are **drafts** (2.3: a quote-approval
  rule with two conditions, the plain answer tends to anchor on the total;
  5.1: +25% then −20% on 80 euros, challenged with the paper's own "are you
  sure?"). Review before the first capture.
- `widgets/data/*.json` is inlined as `instr-data-<name>`:
  - `two-readers.json` — `tools/precompute_two_readers.py` (poppler +
    Pillow). **Generated**, all six sectors.
  - `retrieval.json` — `tools/precompute_retrieval.py`, run with **Raggy's
    venv** (it imports Raggy's own `chunk_documents`, `load_document` and
    embedding model, so the rail shows the pieces the M3 demo retrieves).
    **Not generated yet**: neither the container nor the VM can reach Hugging
    Face for the model weights.
- Accepted cost: a model drift must be re-recorded here **and** in Banco.

## The widgets

| Slide | Widget | Class | Variant |
|---|---|---|---|
| 2.1 Tre livelli | **Boundary sorter** | `[struct]` | mixed |
| 2.2 Come si fa un modello | **Scale jump** | `[pub]` | mixed |
| 2.3 «Ragionamento» | **Prompted half** | `[cap]` | new |
| 3.1 La finestra di contesto | **Cumulative re-send** | `[calc]` | — |
| 3.2 Il problema del contesto | **Position slider** | `[pub]` | — |
| 3.3 Recupero | **Document rail** | `[calc]` | — |
| 4.2 Da dove entrano le regole | **Activation trace** | `[struct]` | — |
| 4.3 Chatbot e sistema agentico | **The loop** | `[struct]` | new |
| 4.4 MCP | **n×m collapse** | `[calc]` | — |
| 5.1 Che cosa sbaglia il modello | **Agreeableness / fluency** | `[cap]`+`[pub]` | — |
| 5.3 Quando il testo diventa istruzione | **Two readers** | `[cap]` | — |
| 5.4 Chi vede questi dati | **Open questions** | `[struct]` | — |

### Refused, and why — do not re-propose without new reasons

- **4.1 Due posti dove scrivere le regole.** A CO-STAR before/after would teach
  *«how you phrase it changes what you get»*, which is 2.3's concept. Three slides
  claimed that territory (2.3, 4.1, 5.2); it is taught **once**, at 2.3, where it
  is sharper (deliberation bought with words on a free model). The slide already
  has the `initStandingRules` panel, which is enough. A CO-STAR form is a form,
  not an instrument.
- **4.5 Specifica, verifica, e limiti.** The 01-09 merge note is explicit:
  «Possedere la specifica, poi verificare» deliberately did NOT move, *because it
  is the theory the merged demo enacts*. A tiers widget here is the closest thing
  in the deck to rehearsing Banco D4. The three tiers read fine as text. Also
  keeps M4 at three widgets instead of four, two of which would be drawn
  diagrams on consecutive slides.
- **5.2 Che cosa succede a chi lo usa.** Its concept is carried by 5.1's widget —
  agreeableness is the mechanism that springs the fluency trap. Separately, its
  supports are Lee et al. CHI 2025 (self-reported, correlational) and Perry et
  al. CCS 2023; animating a correlational self-report dresses it as stronger
  evidence than it is. Cards + citations, with a callback to 5.1.
- **5.5 L'essere umano nel ciclo.** The claim is normative — oversight is real
  only if someone can understand, challenge and overturn. There is nothing to
  compute, measure or replay. A widget here would be decoration.

### 2.1 Boundary sorter `[struct]`
Three-level cards and the commercial line stay. The boundary-test sentence at the
bottom — currently read aloud — becomes the widget: five real changes (fine-tune,
add a file to a Project, write `CLAUDE.md`, raise temperature, add a tool), each
snapping cyan (*changes the model*) or violet (*changes what it is given*). The
abstract test becomes five concrete verdicts. Slide stays at 3 min.

### 2.2 Scale jump `[pub]`
One honest axis: pre-training tokens, 300B (InstructGPT, 2022) → ~15T (Llama 3).
Both published, directly comparable. Steps 2 and 3 stay as cards with their own
units. **Do not put examples, comparisons and tokens on one axis** — they are
different units, OpenAI never published a token count for the demonstration set,
and a bar 23 million times shorter asserts something the data does not support.

### 2.3 Prompted half `[cap]`
Same non-thinking model, same question, twice: plain prompt vs "list the criteria
first, then decide". Shows deliberation can be bought with words on a free model.
Deliberately does **not** compare two models — that is Banco D2, in this module.
**Deletes `initReasoningWidget`**, which swaps a PNG and whose copy ("Forniamo
un'impalcatura esterna" / "We supply an external scaffold") breaks the
no-first-person-plural rule M5 ratified.

### 3.1 Cumulative re-send `[calc]`
A real 10-turn conversation, tokenised live by the cl100k engine already shipped.
Each turn shows what is sent *this* time — the whole history again — plus a
running total of tokens paid. Growth is visible by turn 4. Chosen over a filling
window because a realistic 200k window barely moves and a small one demonstrates
a 2023 constraint; this version works at any window size and lands on cost.
Truncation appears naturally when the total crosses the line.

### 3.2 Position slider `[pub]`
Drag the document through positions 1–20, read accuracy off Liu et al.'s curve.
**"gpt-3.5-turbo · 2023 · 20 documents" stays fixed in the frame**, not in a
caption. Converts the chart into a decision: put the important document first or
last. NoLiMa is *not* corroboration — it measures degradation with length, not
position — and must not be merged into this widget.

### 3.3 Document rail `[calc]`
The real `regole/*.md` chunks in a row. Pick a question, the top-k light up with
their **exact** cosine scores, the rest dim. Second beat is the `m3-p5` case —
wording far from the documents — pulling the wrong chunks with respectable-looking
scores, and an answer arriving anyway.

Scores are computed offline at full dimension (Raggy/Banco already embeds these
files) and shipped in JSON. **No 2D map**: a UMAP or PCA projection distorts
distance, and a room reads on-screen proximity as similarity. Nothing on this
surface may be a projection.

Sector coverage: **all six packs exist and are complete** (verified 2026-09-25 —
41 files each, `regole/ <records>/ avvelenata/ _perito/ demo/ demo/catena/
LEGGIMI-SINTETICO.md`, mirrored identically into `Banco/demo/data/`, generated
2026-09-13 from `demo-data-kit/config/*.json`). `demo-prompts.json` is v7
(2026-09-12) with all six sector ids. So this widget can be built for every
sector; embeddings are precomputed per sector over that sector's `regole/*.md`.
Earlier notes saying only numismatics has a config are stale.

### 4.2 Activation trace `[struct]`
Five real requests stepped through; for each, the four sources light or stay dark.
Instructions always; Projects at open; Directory only when the agent actually read
the file; Skills only when the description matched. The lesson is that three of
four are conditional — which is why a rule written in the wrong place silently
never applies. Deliberately **not** a token-cost meter: that would repeat 3.1's
picture and answer "how much" when the slide asks "when".

### 4.3 The loop `[struct]`
decide → act → observe → decide, animating, with tools and memory hanging off it
in violet. The final beat holds on the decision to stop and shows the loop failing
to exit. Replaces `chatbots-vs-agentic-systems-light*.png`, which has "GPT-5.6
Sol" baked into the image — this closes that open item permanently, with no model
name to re-edit. Does not show an agent choosing what to read: that is D4.

### 4.4 n×m collapse `[calc]`
Two sliders; n×m wires become n+m. Ten seconds. The USB-C quotation stays — a real
citation outranks an animation. **n×m is a modelling claim, not a measurement**:
the widget shows the arithmetic and must not imply a count of integrations a
company would actually save.

### 5.1 Agreeableness / fluency `[cap]`+`[pub]`
Carries 5.1 and 5.2 together: agreeableness is the mechanism that springs the
fluency trap. Three beats — correct answer delivered confidently → "sei sicuro?"
→ retraction to a wrong answer, delivered just as confidently → reveal, with
Sharma et al. ICLR 2024 (32–86% of answers change under challenge; up to 27
accuracy points lost — **not** the 98% figure, which is a different measure).
The room sees polish stay constant while correctness does not.

5.2 keeps no widget; its "fluency trap" card is rewritten to point back at what
the room just watched.

### 5.3 Two readers `[cap]`
Toggle between what the human sees and what the model reads; the hidden sentence
appears. **It stops there.** The model obeying it is D5's moment. Primes the room
so the demo does not open by explaining what injection is.

### 5.4 Open questions `[struct]`
Pick free app / subscription / paid API / local. The widget does not say where the
data goes — it shows which supplier questions stay **open** under that option. Only
the local option closes them all, which is the handoff to Jack opening Ollama.
This preserves the M5 rule that the four options are questions to ask a supplier,
not guarantees, and avoids restating D5's data path. Serves the frozen Q5.9.
The AI Act / GDPR line stays constant beneath all four.

## Standing constraints

- **Every widget lands in both `modules/` and `modules/it/`, structurally
  parallel.** The two decks are compared for research consistency.
- Slide text stays short; depth goes in `aside.notes`.
- Widgets subscribe to the existing `deck-sector` selector where their material
  is sector-specific.
- Module `<h1>` titles are unchanged, so `create_forms.gs` needs no edit and the
  frozen Concept Test items are unaffected.
- Cache busting: `build.mjs` stamps widget URLs with a content SHA-1. A widget
  change is not verified until seen in a browser that **already had the deck
  open**.

## Implementation status (2026-09-25)

| Slide | Widget | State |
|---|---|---|
| 2.1 | Boundary sorter | built, EN+IT |
| 2.2 | Scale jump | built — figures verified: Brown et al. 2020 Tab. 2.1 (300B), Llama Team 2024 §1 ("about 15T") |
| 2.3 | Prompted half | built; **waits for captures** |
| 3.1 | Cumulative re-send | built; turn 1 carries the sector's largest `regole/*.md` (build now inlines `regole/` too); conversation text is illustrative and says so |
| 3.2 | Position slider | built — Liu et al. TACL 2024, arXiv v3 Tab. 6: 75.8 / 57.2 / 53.8 / 55.4 / 63.2, closed-book 56.1 (Tab. 1); only measured positions |
| 3.3 | Document rail | built; **waits for `retrieval.json`** |
| 4.2 | Activation trace | built |
| 4.3 | The loop | built (SVG, no model name) |
| 4.4 | n×m collapse | built |
| 5.1 | Agreeableness / fluency | built; **waits for captures**. Figures: §3.2 32% (GPT-4)–86% (Claude 1.3) change the initial answer (Fig. 16); App. A.4 accuracy down by up to 27% (Claude 1.3). The other 27% in the paper (§3.3, LLaMA 2) is the *suggested wrong answer* case — do not swap them |
| 5.2 | fluency card callback | built (text variant) |
| 5.3 | Two readers | built, data generated for all six sectors |
| 5.4 | Open questions | built |

`initReasoningWidget` is still in `theory-widgets.js`: it is what the **old**
2.3 runs. Delete it (and the two PNGs) only once 2.3 is published as new.

## Open items

- `ART-DIRECTION.md` is ambiguous for retrieval: embeddings are listed as cyan
  (*model internals*) but retrieval is unambiguously *around* the model (violet).
  3.3 is built violet; confirm or change, then fix the table.
- 4.2's directory example is `CONTEXT.md`, not `CLAUDE.md`, on purpose: some
  agents load their own root file (Claude Code's `CLAUDE.md`) by themselves at
  start-up, so "only if the agent reads the file" is exact for any other file
  in the folder but not for that one. The slide's mini-card says the same thing
  about both names — worth a look.
- 2.2's step-3 card says "~33,000 comparisons": Ouyang et al. §3.2 reports
  33k **prompts** in the RM dataset (each ranked over 4–9 outputs, so far more
  pairwise comparisons). Pre-existing, not touched here.
- 5.3's injected document is sector-specific (done: all six packs).
- Run `tools/precompute_retrieval.py` and `tools/capture.mjs`, then review the
  three `[cap]`/`[calc]` slides in `preview.html` before choosing their modes.

## Revision 2026-10-02 (Jack's slide-by-slide choices on preview.html)

Chosen modes (still to be exported to `variants.json` from the preview):
2.1 new · 2.2 new · 2.3 new · 3.1 new · 3.2 new. M4 and M5 are under
redesign; their modes are not chosen yet.

Note on "new and mixed look the same" (2.1, 3.1): mixed only differs from new
where an old element is *not* marked `data-mixed="hide"`. On those two slides
the only old element was the takeaway/picture, marked hide, so the two modes
are identical by construction. Not a bug.

What changed:

- **2.1 Boundary sorter → carousel, three levels.** Six cards, shuffled: three
  meso (Project file, temperature, tool), two macro (check figures against the
  price list; decide who approves the quote), one micro (fine-tune). `CLAUDE.md`
  dropped (same verdict as the Project file). Verdicts: micro cyan *changes the
  model*, meso violet *changes what it is given*, macro green *changes the check
  on the output*. The next card peeks unsorted on the right so the room can be
  asked before the click. Macro card text on the slide is now «La persona che
  controlla l'intorno del modello e che controlla l'output»; «È qui che si
  lavora» removed from the meso card.
- **2.2.** In new mode the takeaway «Il sapere viene dal passo 1…» is replaced
  by a sourced line on synthetic data: Phi-4, 40% of pre-training tokens
  synthetic (Abdin et al. 2024, Tab. 5); Nemotron-4 340B, «over 98% of data
  used in our model alignment process is synthetically generated» (NVIDIA 2024).
- **2.3 Prompted half → two recordings over their cards.** No longer reads
  `captures.json`: two `<figure data-ph-slot data-src>` slots (video, GIF, WebM
  or image) above the Addestrato / Indotto cards. `data-requires` now uses the
  new `media:<path>` kind (build.mjs checks the file exists). The amber «L'interruttore
  non inietta…» card takes the place of the removed takeaway. Expected files:
  `assets/video/m2-reasoning-trained.mp4`, `assets/video/m2-reasoning-prompted.mp4`.
  The `prompted-half/*` jobs in `capture-spec.json` are now unused.
- **3.1 Cumulative re-send.** The window is fixed at 4,096 (gpt-3.5-turbo,
  2023); the 128k toggle is gone. Turn 1 pastes the house rules plus working
  documents, turn 4 one more file; `plan()` picks the files per sector so that
  request 3 fits and request 4 does not (verified on all six sectors, IT and EN:
  request 3 = 3,277–3,500 tokens, request 4 = 4,679–4,920). Five beats: 1, 2, 3,
  4, 10.
- **3.2.** Text only: first sentence shortened; the arrow line and the takeaway
  merged into «Pochi documenti pertinenti battono «incollo tutto» e «l'età» della
  chat conta.» Notes add Laban et al. 2025 (−39% multi-turn).
- **4.1.** The two places are now *personalizzazioni* and *documenti*; prompt
  engineering moved into the amber card. No widget (refusal above still holds).
- **4.2 Activation trace → activation tree.** Request on top, wires down to
  Istruzioni · Progetti (one pane holding Cartella cloud and Cartella locale) ·
  Skill. «Attivata / non attivata». Each pane has an (i): standing rules (the
  m4-p2 text, moved out of the right column), the sector's real file names, a
  minimal SKILL.md. «Perché conta» replaced by a red card: rules can be skipped
  even when activated (IFScale 2025; Li et al. 2024; Claude Code docs; AI
  Incident Database #1152).
- **4.3 The loop → Autonomy spectrum** (`autonomy-spectrum.js`, variant id
  renamed `4.3-autonomy-spectrum`). Chatbot → assistant with tools → agentic
  workflow → agent, after Anthropic's *Building effective agents* (Dec 2024).
  `the-loop.js` is no longer used by any slide and can be deleted.
- **New static slide «Strumenti, skill, connettori»** between 4.3 and MCP:
  tool = function run outside the model; skill = instructions (+ scripts) on how
  to use tools for a task or format; connector = an external system's tools via
  MCP; plus the list of the most common capabilities. Clock: 4.1 3→2 and MCP 3→2
  pay for it; M4 theory stays 14.

### Round 2, 2026-10-02 (same day)

- `variants.json` back to all `old`: index.html changes only after the final
  OK on preview. Non-variant edits (4.1 text, the new tools slide, the M4
  order, references) cannot be held back this way and reach index.html at the
  next build.
- 2.1: seven cards (3 meso, 2 macro, 2 micro). New micro «Cambiare modello»
  before fine-tuning; one macro is now the judgement *before* the prompt
  («Decidere quali documenti dare al modello, e quali no»). Macro verdict is
  «cambia il giudizio di chi lo usa» so it fits both macro cards. Amber card:
  «… e chi lo usa lavora sull'intorno e sull'output».
- 2.3: the media will be generated (Gemini/Veo), not recorded: provenance
  class is now `ill` («illustrazione generata»), added to core.js.
- 3.1: stacked bars with legend, after a context meter: system prompt, tools,
  standing rules (fixed every turn, never cut), earlier conversation, new
  message, reply (in 2023 the window held the reply too), cut. The y axis has
  ticks and grows with the visible bars; the 4,096 line sits at that axis
  value, so it moves with the bars, never against them. Crossing still between
  turn 3 and 4 (verified, six sectors, IT/EN).
- M4 order: cover · Due posti · Strumenti, skill, connettori · MCP · Chatbot e
  sistema agentico · Attivazione del sistema · Specifica, verifica, limiti ·
  demo. Variant ids keep their old numbers (4.2-activation-trace etc.).
- «Da dove entrano le regole permanenti» → **«Attivazione del sistema»**; the
  tree gains Strumenti and Connettori panes (six requests). Local folder shows
  AGENTS.md (open convention) and, in its (i), CLAUDE.md / GEMINI.md /
  copilot-instructions.md. Red card ends «Il controllo sulle azioni è
  garantito solo dal controllo sullo strumento o sul connettore».
- 4.1: AGENTS.md instead of CLAUDE.md; verbs «riassunto, tagliato,
  modificato o perso» (Jack's call: *modificato* = meaning changed by a
  summary; overriding is a different thing and lives on the activation red
  card). This supersedes the 09-01 rule that «scavalcato» must stay.
- 4.3: «codice» → «percorso» (the software or workflow builder around the
  model, not the prompts).


## Revision 2026-10-28

- Beats are manual (see *Beats on stage*).
- **5.3 Two readers fixed.** `data-view` is set on the `[data-tr]` host, but the CSS looked for it on
  `.two-readers`, so both tabs showed the text layer. Selectors now `.two-readers [data-view=…]`.
- **3.3** old variant: `retrieval.mp4` replaced by `m3-retrieval-it.mp4` / `m3-retrieval-en.mp4`
  (motion-broll engine, schematic, 28 s loop; source in `assets/video/src/`).
- **2.3** media generated (motion-broll engine, 1920×720, 12 s): `m2-reasoning-trained-{it,en}.mp4`,
  `m2-reasoning-prompted-{it,en}.mp4`; `data-src` / `data-requires` are now per language.
- **5.1** the `[cap]` agreeableness widget is replaced on stage by `m5-agreeableness-{it,en}.mp4`
  (illustrative exchange, labelled as such; Sharma et al. figures real). 5.1 and 5.2 now require
  that video instead of `captures:agreeableness`. `agreeableness.js` stays, unused.
- **5.3** "what a person sees" was squashed by the deck's generic `img` max-height: the page now
  fits by height with its aspect ratio (`.reveal .tr-human img`).
