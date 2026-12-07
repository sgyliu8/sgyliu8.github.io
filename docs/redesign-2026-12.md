# December 2026 redesign — homepage and Second Light

Owner request (5 December 2026): make the homepage simple, clear and
Apple-like; give Second Light a visible entrance; redesign Second Light so that
visitors find it fun; retrain the model if the current result is weak.

## Audit (before)

| Area | Finding |
| --- | --- |
| Homepage hero | Headline competes with a two-panel card, a fact strip, two buttons and five pill links. "Play Second Light" is one small pill among private-access links. |
| Homepage body | Nine sections share one visual weight; dense paragraphs; decorative grids, glows and fade-in on every block. |
| Second Light | Three modes, a ten-lamp dial, a loupe, three AI toggles, a contrast bar chart and a metrics block compete on one screen. Copy uses lab jargon (I05, A120, strict hit, macro pixel AP). |
| Second Light media | 57 lossless 1024² WebP files, about 49 MB; one part needs about 11 MB before relighting is smooth. |
| Second Light model | Model card result: 0/38 strict localisations for both learned and fixed light choice. The predicted relit images can erase the mark. |

## Decisions

### Model: no retraining in this change

The weak result comes from the task formulation (20 intact training parts,
synthetic marks, predicting nine unseen lights from one photograph), not from
an unlucky checkpoint. Re-running the same notebook would reproduce it.
The game therefore does not depend on a model: it scores players against the
dataset's reference masks. The model stays on the page as an honest lab note,
including a comparison where the model's imagined light erases a real scratch.
A different method (for example a multi-light photometric baseline evaluated on
the held-out split) is a separate research task; it needs its own evaluation
before any claim reaches the site.

### Design tokens (homepage)

| Token | Value | Use |
| --- | --- | --- |
| Ink | `#1d1d1f` | Text on light |
| Graphite | `#6e6e73` | Secondary text |
| Paper | `#ffffff` | Base |
| Mist | `#f5f5f7` | Alternate section and tile background |
| Black | `#000000` | Second Light band, Lab, Contact |
| Link | `#0066cc` / `#2997ff` on black | Links and primary buttons |

Type: self-hosted Inter (Latin) and Noto Sans SC (Chinese). Headlines 600–700
weight with tight tracking; 17 px body; sentence case throughout; no
uppercase eyebrows or monospace labels. Text column 980 px, tiles 1180 px.
Headings and the hero are centred; reading text stays left aligned.
Motion: one orchestrated moment only — the live relit metal part in the
Second Light band. No per-section fade-ins.

### Homepage structure

```
[nav: Yang Liu | Work Experience Research Lab | lock 中文 CV]
HERO (white, centred)      name · headline · one-line role · [See my work] CV ›
                           two-column strengths (foundation | current focus)
SECOND LIGHT (black)       one real part sweeping through its ten lighting
                           setups (display-space cross-fade); pointer takes
                           over the light dial; [Play Second Light]
PROFILE (white)            focus statement + three short paragraphs
EXPERTISE (mist)           six tiles, first one wide; leadership row
SELECTED WORK (white)      five project cards, media where public
EXPERIENCE (mist)          logo timeline + education
RESEARCH (white)           publications and patents
LAB (black)                Second Light, HyperLab, SO101
FRAMEWORK (mist)           four-stage line + two independent checks
BEYOND (white)             photo gallery
CONTACT (black)            one sentence, two actions, private access links
FOOTER (mist)
```

All owner-approved facts, phrases, images and the P20 viewer are retained; the
content contract in `scripts/check-site.mjs` remains authoritative.
The private workspace and Opportunity Radar entries move from the hero to the
navigation lock icon and the Contact section.

### Second Light game

One idea: some flaws only appear when the light is just right.

- **Light model: a light dial.** M²AD photographs every view under ten
  lighting setups, but the paper does not document where the lights are.
  The page therefore makes no direction claims: a dial runs through
  "Light 1" to "Light 10". Between two neighbouring setups the two real
  photographs are mixed in linear light (light adds up), so the dial moves
  smoothly; an in-between position is an approximation, not a measurement.
  Rendered with WebGL2; without it the nearest photographs are cross-faded.
- **Play.** Six parts per game (four or five flawed, one or two clean), easier
  flaws first. Each flawed part starts under its least revealing light. Drag
  across the photograph or use the dial to change the light, tap the flaw, or
  choose "It's clean". Up to 100 points per part (full marks within 5 s,
  falling to 50 at 30 s), minus 15 per wrong tap. Each reveal swings the dial
  to the light where the flaw shows best and outlines the dataset's reference
  mask. Best score is kept in `localStorage`.
- **Which light is "best".** For each light, a local-contrast score: mean
  high-pass energy (|image − 11 px median|) inside the mask, minus the mean in a
  ring around it, divided by the ring's spread. Best = highest, worst = lowest.
  This is a display heuristic, not an inspection metric.
- **Explore.** Pick any part, move the light, toggle the flaw outline.
- **Carve your own.** The existing procedural surface, with an orbiting light.
- **How it works.** Dataset, light superposition, and the model's negative
  result with the imagined-versus-real comparison.

Media: eleven parts (eight flawed, three clean), each cropped to the object,
exposure-scaled in linear light, stored as ten 768² WebP files at quality 86
(chosen so that hairline scratches survive) plus a mask PNG; about 3.8 MB in
total, loaded one part at a time. The v1 lossless gallery in `img/` stays,
because the model card's replay instructions reference it.
Additional parts come from the public M²AD Holder test split
(Apache 2.0), read by HTTP range requests from the pinned dataset revision
without downloading the 17 GB archive.

## Round 2 — owner follow-up (5 December 2026)

Request: finish the redesign without stopping, deploy it to the live homepage,
make the homepage simpler, clearer and more beautiful in the manner of
apple.com, and remove "AI-homogeneous" content.

### What "deploy" means here

Push to `master` → `.github/workflows/static.yml` runs `check-site.mjs`, the
analytics unit tests and the Playwright browser test (`analytics/test/browser.mjs`:
one `h1`, no dialogs, no cookies or storage on public pages, 390 px menu toggle
and Escape, no page errors) → GitHub Pages publishes `./public`. A failing
check blocks the deploy; the live site is then unchanged. After the push the
live URLs are fetched to confirm the new build is served.

### What counts as AI-homogeneous, and the rule applied

| Tell | Rule |
| --- | --- |
| Slogan headlines that could sit on any profile ("From physical understanding to working engineering tools") | Replace with a specific statement grounded in an existing fact, or remove |
| Eyebrow kickers and tracked labels above every heading | Only the nine validator section labels remain, rendered as quiet sentence-case product names |
| Strings joined with middle dots ("Cycle design · Matching · …") | Rewrite as a plain sentence or a comma list |
| Gradient text, glows, decorative grids, status dots | Remove; solid colour only |
| Identical rounded cards with soft shadows everywhere | Tiles only where media leads (work, lab, gallery); text sections are plain columns |
| Arrow glyphs appended to links | Apple-style chevron links only for "learn more" actions |
| Repeated superlatives and buzzwords | Plain verbs; facts unchanged |

Facts, roles, dates, publications, patents, images and every phrase the
validator protects stay as they are.

### Layout and space

- Global bar 48 px, translucent; links 12–13 px.
- Bands alternate full-bleed white, `#f5f5f7` and black; each band carries one idea.
- Type scale 80 / 56 / 40 / 28 / 21 / 17 / 14 px; reading measure ≤ 680 px;
  tiles on a 1180 px grid, 20–24 px gutters.
- Vertical rhythm in multiples of 8; band padding 120–160 px desktop, 80–96 px mobile.
- One motion moment: the Second Light teaser. Nothing fades in on scroll.

### Applied in round 2

| Section | Before | After |
| --- | --- | --- |
| Profile | An engineer who connects the whole problem. | From propellers to gas turbines to engineering AI. |
| Expertise | The skills behind an engineering result. | What I bring to a project. |
| Selected work | Engineering work, from research to usable tools. | Five projects, newest first. |
| Experience | Connecting physics, measurement, models and decisions. | Since 2015, in China, the UK and Italy. |
| Research | Published research and intellectual property. | Papers and patents. |
| Lab | Scientific tools and hands-on AI. | Three public projects. |
| Framework | How I turn evidence into engineering decisions. | From question to decision, in four steps. |

Chinese headings were changed in step. Other changes: hero lead cut from
two long sentences to two short ones; generic section subtitles removed
(Work, Research, Framework, Profile focus line) or replaced with a concrete
line (Lab, Beyond); middle-dot strings reduced from 40 to 8 per page (the
remaining ones are citations, organisation pairs and the protected
"P20 propeller · original design"); gradient text on "4×", the gradient
glow on the featured Expertise tile and the gradient timeline rule replaced
with solid colour; Expertise grid now fills 3 × 3 on desktop and 2 × 3 on
tablet. Mobile fix: the P20 viewer forced a 427 px minimum width
(`aspect-ratio` with `min-height`), which widened the 390 px layout; the
stage is now `width: 100%` and its drag hint is hidden below 760 px, where
it collided with the zoom controls.

## Verification plan

- `npm run check` (static content contract, links, mirror) — must pass.
- Browser: English and Chinese homepage at 1440 px and 390 px; nav, menu,
  language switch, P20 viewer, Second Light band.
- Browser: Second Light game loop (start, drag light, tap, clean call, reveal,
  summary, replay), Explore, Carve, both languages, desktop and mobile widths,
  keyboard operation, reduced motion, WebGL fallback.
- No model run on this machine: model numbers are quoted from the published
  model card, not re-measured.

### Results before the round-2 push (5 December 2026)

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` (16 HTML, 407 files, mirror byte-equal) | PASS | static check |
| `node --test analytics/test/*.test.mjs` (22 tests) | PASS | unit test |
| Playwright `npm run test:browser` | NOT_RUN locally (Playwright not installed); runs in CI on push | — |
| EN/ZH homepage at 320, 390, 768, 1024, 1440 px: no horizontal overflow, one `h1`, no cookies or storage, no console errors | PASS | local browser (Chromium pane) |
| 390 px menu opens full height, Escape closes it | PASS after fix (the header's backdrop filter had clipped the fixed menu to 60 px) | local browser |
| Second Light: start a game, HUD, light dial, no console errors | PASS | local browser |
| Reduced-motion rendering | NOT_RUN (code path only) | — |
| Independent audit: page numbers vs `model.json` and the model card, M²AD revision and licence, part set, EN/ZH parity, confidentiality, secrets | PASS; two wording overclaims on the model result corrected | static review by a separate agent |

Deployed as `2aed155`; the Pages workflow (including the Chromium browser
test) passed and the live URLs served the new build.

### Follow-up checks after deployment (5 December 2026)

Run locally against `public/` in the installed Chrome, headless, driven by
playwright-core 1.56.1 (script kept outside the repository): 25 of 25 passed.

| Check | Status | Evidence class |
| --- | --- | --- |
| `prefers-reduced-motion: reduce`: homepage teaser holds still, game intro light holds still, carve-plate orbit starts paused | PASS | local headless browser |
| Same three with motion allowed: teaser sweeps, intro light sweeps, orbit runs | PASS (control) | local headless browser |
| 390 px touch device, English: drag moves the light, a wrong tap leaves a miss mark, six parts completed (four flaws tapped, two clean calls), summary shown, best score stored | PASS | local headless browser, touch emulation |
| 390 px touch device, Chinese: one round, Chinese card text | PASS | local headless browser, touch emulation |
| No page errors in any of the above; no horizontal overflow at 390 px | PASS | local headless browser |
| Play on a physical phone | NOT_RUN (owner) | — |

The flaw taps were placed on the dataset mask by a test-only hook injected
at request time; the shipped `app.js` is unchanged.

### Handoff

- Live: `2aed155` and the follow-up docs commit on `master`; nothing else is
  pending in the working tree.
- Open: a play-through on a real phone; any new Second Light model claim
  needs its own held-out evaluation before it reaches the page.
- Model: not retrained (see "Decisions"). Page numbers are quoted from
  `model.json` and the public model card.

### Owner decisions (5 December 2026)

- Keeping "AI & Enterprise", "AI4Engineering" and the private-workspace host
  name on the public pages: approved.
- Second Light keeps the player's best score in `localStorage`
  (`second-light-best`, a single number, never sent anywhere): approved.
  The homepage, CV and their Chinese versions still use no storage or
  cookies, as the CI browser test requires.

## Round 3 — portrait, shorter copy, Siemens Energy logo (5 December 2026)

The owner reviewed the live page and raised three problems: the portrait
was low resolution, the page carried too much prose, and the Siemens Energy
logo in the experience timeline was invisible (a white logo on a white
card).

### Portrait

- Source: the owner's studio photograph supplied in chat (2000 × 1331 JPEG,
  white backdrop, SHA-256
  `3206802483dad5ffca7e06c9ae26e10ad5fe9b3ae13ca58d7bb7ef612d7cd6f5`).
  The original is not committed; only the derived sizes are.
- Processing (Pillow, NumPy, SciPy; mild by design, no retouching of face or
  skin):
  - head-and-shoulders square crop, box (550, 90, 1370, 910);
  - backdrop matte from near-white pixels connected to the frame edge,
    1.4 px feather; the white studio sweep is replaced by the site's light
    grey (`#f5f5f7` to `#e6e6eb`, faint central glow);
  - highlight roll-off above 0.80 (slope 0.78), slight midtone contrast,
    red channel × 0.985;
  - soft key-light falloff centred at (0.47 w, 0.40 h).
- Output in `assets/img/profile/`: `yang-headshot-96/192/384/640.webp` and
  `yang-headshot-192/640.jpg`. The hero serves 192w/384w/640w through
  `srcset`, so a 2× or 3× screen gets the 384 px file for a 136 px (112 px on
  phones) circle. The nav avatar on the homepage and both CV pages uses
  96/192.
- Share cards (`og-card.png`, `og-card-zh.png`, 1200 × 630): redrawn to
  mirror the homepage hero instead of the pre-redesign dark card. White
  background, round `yang-headshot-640.jpg` portrait (152 px), name, the
  two-line hero headline in Inter 700 (Noto Sans SC for Chinese) and one
  role line in graphite ("AI Consultant for Engineering at Siemens Energy" /
  "西门子能源工程 AI 顾问"). No grid, rings, orange accents or uppercase
  footer. The SVGs are the source; the PNGs are Chrome renders of them with
  the site's self-hosted fonts loaded. Image URLs moved to `?v=20261206b`.
  A centre-square crop (as some messengers use) clips the headline edges;
  the 1.91:1 previews on LinkedIn, X, Slack and Facebook show the whole card.
- Removed as orphans of this round: `yang-avatar-96/192.webp`,
  `yang-avatar-192.jpg` (old nav avatar), `yang-portrait-640.jpg` (old
  share-card portrait) and `yang-headshot-card.jpg` (interim share-card
  crop). `yang-portrait-320/640.webp` were already unused
  before this redesign and are left as they were.

### Siemens Energy logo

- New `assets/img/logos/siemens-energy-colour.png`: the approved white PNG
  recoloured to the brand's two colours, "SIEMENS" in petrol `#009999` and
  "energy" in purple `#641E8C` (values from the public-domain logo on
  Wikimedia Commons; no file was downloaded). The white original is kept.
- All eight timeline and education logos were checked to load and show on
  the light cards.
- Observed: siemens-energy.com now redirects to a page announcing a combined
  brand, Omterra. Owner decision (5 December 2026): keep the "Siemens Energy"
  name in all copy and keep the existing Siemens Energy logo; do not add
  Omterra. Recorded in `docs/profile-context.md`.

### Shorter copy with Details disclosures

- Rule: each block shows a heading and one key line; the longer text sits
  behind a native `<details class="more">` with a "Details" / "详情" label
  and a + icon that turns into ×. No script, no dialog, keyboard operable,
  44 px target, reduced-motion and print rules included.
- Ten disclosures per page (six expertise cards, four work cards). Profile
  became one lead paragraph; experience, research, lab, framework, beyond
  and contact copy were shortened; HyperLab and SO101 now show a
  "Tested" / "Not yet" pair.
- Text shown at load (`main`, closed disclosures): English 1,694 → 1,220
  words (−28 %); Chinese 3,272 → 2,336 characters plus Latin words (−29 %).
- All validator-protected phrases are kept; English and Chinese changed
  together.

### Round-3 checks (5 December 2026, before push)

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` (16 HTML, 414 public files, 0 broken references; 411 after the share-card follow-up) | PASS | static check |
| Analytics unit tests, 22/22 | PASS | unit test |
| EN and ZH at 1440 px (2×) and 390 px (3×, touch): sharp portrait file chosen, all logos load, Siemens Energy logo visible, 10 Details closed at load, open/close by click, Enter and Space, 44 px target, no overflow with all open, one `h1`, no dialog, no storage, no cookies, menu open and Escape (390 px), no 4xx/5xx, no console errors — 42/42 | PASS | local headless browser |
| Screenshot review of portrait, logo, expertise, work, lab, framework, about | PASS | agent visual review of local screenshots (owner review pending) |
| Share cards: 1200 × 630, under 250 KB (64 KB each), Inter and Noto Sans SC loaded at render time | PASS | static check + local headless browser |
| Share-card preview on LinkedIn/WeChat etc. | NOT_RUN (platform caches) | — |
| Physical phone | NOT_RUN (owner) | — |

## Public CV redesign (5 December 2026)

Owner request: make the public CV (`/cv/`, `/zh/cv/`) clear and attractive,
use the homepage colours and format, and fill out the text. English and
Chinese changed together.

### Structure and styling

- Both CV pages now load `home.css` plus a new `assets/css/cv.css`
  (`?v=20261206a`) and use the homepage header, footer and dark contact
  band. `site.css` is no longer loaded by the CV pages; it is still used by
  `404.html` and `emc/`.
- Colours and type are the homepage tokens (ink `#1d1d1f`, graphite
  `#6e6e73`, mist `#f5f5f7`, line `#d2d2d7`, link `#0066cc`, button
  `#0071e3`; Inter and Noto Sans SC; radius 28/20/14). No new colours.
- Order: centred hero (portrait, title, role, summary, location, print
  contact, Print/Email buttons, four-item facts strip) → Profile (lead line,
  paragraph, three pillars) → Experience (five entries with logos, tags,
  public links, confidentiality note) → Education and qualifications (four
  tiles with logos) → Capabilities (featured dark tile, five tiles,
  technical-leadership pills) → How I work (four steps, two gates) →
  Research (publications and patents with year column) → Engineering lab
  (Second Light, HyperLab, SO101 with "Tested" / "Not yet") → Tools and
  methods → Additional → contact band.
- Sections use a 200 px label rail at desktop width and collapse to one
  column at 1020 px; experience entries stack logo, date, body at 760 px.

### Content added and where each fact comes from

- Hero summary, facts strip, profile lead and pillars: wording from the
  public homepage and `docs/profile-context.md` (AI4Engineering since
  September 2026; PhD at Cranfield; UK, Italy and China). "10+ years" is
  counted from the dated roles on the page (October 2015 onward).
- PhD tile: thesis scope and the two derived publications already listed in
  Research (ASME Turbo Expo 2024; Proc. IMechE Part A, 2025).
- Experience links: the published PCT application and Hypergears profile
  (Polimi), the ASME GT2020-15740 DOI (Cranfield/AVIC), the granted utility
  model CN205872433U and the homepage P20 model (XAG).
- Capabilities, How I work and Tools: homepage expertise cards, framework
  and toolkit copy.
- Engineering lab: Second Light numbers are copied from the public lab page
  (mean error 0.072 against 0.117 inside annotated flaws; 0 of 38 held-out
  flaws located). HyperLab and SO101 use the homepage "Tested" / "Not yet"
  pairs.
- Outside engineering: the existing CV line (RC aircraft, paper-aircraft
  wins, cycling, tennis).
- Nothing new about Siemens Energy internal work, team size, budgets or
  reporting lines; the confidentiality note stays.
- Text in `main`: English 1,220 → 1,730 words; Chinese 2,014 → 2,959 CJK
  characters (Latin words 289 → 329).

### Validator contract kept

Five `<article class="cv-entry">` entries with 3, 4, 3, 3, 2 bullets (the
second Siemens Energy role uses `data-continued`, not an extra class, so the
exact-class rule still matches); `cv-summary` → `cv-location` →
`cv-print-contact` in the hero; one `.cv-location`; all required EN/ZH
phrases; ZH brand links to `/zh/`.

### Print

A4, 13/14 mm margins, no backgrounds. The hero becomes a portrait-plus-text
row; sections are single column; tiles get a thin border; bullets are text
"•". Hidden in print: header, Print/Email buttons, tags, How I work, project
kickers, tool descriptions, contact band and footer. Long experience entries
may break between bullets, never inside one; Additional stays on one page.
Result in local Chrome: English 5 pages, Chinese 5 pages.

### CV checks (5 December 2026, before push)

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` (16 HTML, 411 public files, 0 broken references) | PASS | static check |
| Analytics unit tests, 22/22 | PASS | unit test |
| EN and ZH at 1440 px and 390 px: no overflow, all images load, one `h1`, no dialog, no storage, no cookies, nav anchor clears the sticky header (1440), menu open and Escape (390), no 4xx/5xx, no console errors — 24/24 | PASS | local headless browser |
| Screenshot review of every section, EN and ZH, both widths | PASS | agent visual review of local screenshots (owner review pending) |
| Print to PDF, A4, EN and ZH page review | PASS | local headless Chrome PDF + agent visual review |
| Real printer, Safari/Firefox print | NOT_RUN | — |
| Physical phone | NOT_RUN (owner) | — |

## Public CV, round 2 — scan in ten seconds (5 December 2026)

Owner feedback: the numbered "How I work" steps read as AI-generated; the CV
is rich but cluttered; a reader should get the point at once. Tools and
methods were singled out as good and are unchanged.

### Diagnosis

- The first screen showed generic numbers ("10+ years", "3 countries") and
  no evidence.
- One message appeared five times: hero summary, profile paragraph, three
  pillars, six capability cards, research themes, leadership pills.
- Template patterns: numbered four-step method, stats strip, tags on every
  role, seven different card styles, a dark feature card.
- Stale fact: the Second Light lab page changed today (79ce32f), but the CV
  still quoted the old 0.072/0.117 and "0 of 38" results.

### Changes (English and Chinese together)

- Hero: the stats strip is replaced by four highlights in one tinted panel,
  each a claim with its evidence: primary lead for AI4Engineering (with the
  2024 → 2026 Siemens Energy path); gas-turbine performance and diagnostics
  (Cranfield PhD, Cranfield–AVIC platform); measurement on rotating hardware
  (Polimi, published PCT application); publications and patents.
- "How I work" removed. Its one substantive idea, checking evidence fitness
  and model support separately, is now one sentence in the profile.
- Removed as duplicates: profile pillars, experience tags, the
  technical-leadership pills (now in the profile sentence), the standalone
  "Research themes" block (now the first line of Research, keeping the
  required phrase).
- Education and Engineering lab use the same logo/name · body · date row
  layout as Experience; Expertise is a two-column list with hairlines.
  Tinted surfaces are left only on the highlights panel and the tool tiles.
- Order: highlights → profile → experience → education → research →
  expertise → tools and methods → engineering lab → additional. Navigation:
  Experience, Education, Research, Expertise, Lab.
- Second Light now quotes the current lab page: with four photos, mean
  absolute RGB error inside the flaw marks 9.19 (fitted linear mix) → 2.36
  (network), 0–255 scale, 15 Holder parts, five hidden lights; a separate
  detector located 9 of 15 flaws with false alarms on 2 of 17 intact parts.
- Not changed: all five experience entries and bullets (3, 4, 3, 3, 2),
  publications, patents, Tools and methods, contact band.
- Page height at 1440 px: English 11,240 → 9,729 px; Chinese 10,040 →
  8,845 px. Print: English 5 pages, Chinese 4 pages.

### Round-2 CV checks (5 December 2026, before push)

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` (16 HTML, 441 public files, 0 broken references) | PASS | static check |
| EN and ZH at 1440 px and 390 px — 24/24 (overflow, images, one `h1`, no storage/cookies, nav anchor, menu, no 4xx/5xx, no console errors) | PASS | local headless browser |
| Screenshot and A4 PDF review, EN and ZH | PASS | agent visual review (owner review pending) |
| External links: patents, GitHub, Hugging Face, Hypergears return 200; three DOIs registered (doi.org handle API responseCode 1; publisher sites return 403 to scripts) | PASS | live HTTP check |
| LinkedIn link | NOT_RUN (LinkedIn returns 999 to scripts) | — |
| Physical phone, real printer | NOT_RUN | — |

## Homepage decision framework simplified (5 December 2026)

Owner request: apply the CV fix to the homepage, where the same four-step
"From question to decision" timeline read as AI-generated.

- The four-step timeline (`ol.approach`) is removed. The section is now
  "How I work" / 工作方法: one headline ("Two checks before a model informs
  a decision." / 模型支撑决策之前，先过两道检查。), one sentence that keeps
  the question-first start, acceptance criteria, stated uncertainty and
  monitoring, then the two existing checks as white cards on the mist
  section, and the upstream-return line. The outer white panel and the
  "Two independent engineering checks" subheading are gone.
- `scripts/check-site.mjs`: the four ordered step names are no longer
  required. The framework section must now contain, in order, "acceptance
  criteria", both check questions and "return to the relevant upstream
  stage" (Chinese equivalents), mention uncertainty and monitoring, and must
  not contain an `<ol>` step list. Negative test: inserting an `<ol>` fails
  validation as intended.
- `home.css` (`?v=20261206b` on all four pages): `.approach*` rules and the
  panel/heading rules removed; check cards use `--paper`; the Chinese
  headline breaks at its comma (`word-break: keep-all` with
  `overflow-wrap: anywhere`, no overflow at 320 px).
- Section order, the nine section labels and the `decision-framework` class
  are unchanged.

## Homepage Second Light card updated (5 December 2026)

The engineering-lab card still said the model "cannot pick the revealing
light yet", from the lab page before 79ce32f. It now follows the current lab
page: with four photos the network's error inside the flaw marks is about a
quarter of a fitted linear mix's (2.36 against 9.19, ratio 0.26), and a
separate detector finds 9 of 15 flaws, so the game is scored against the
dataset's own annotations. The secondary link now opens the model results
(`/lab/second-light/#ai`) instead of "How it works". The Second Light band
under the hero did not quote results and is unchanged. Checks: `npm run
check` PASS (static check); homepage 42/42 PASS (local headless browser);
`#ai` anchor present and both card links return 200.

## Second Light guidance and model status (5 December 2026)

Codex pushed the v3 lab section (12d00f5) after the homepage card update,
so the homepage card and the CV still quoted the v2 detector (9 of 15).
Detector versions v4 and v5 were trained and tested afterwards and both
failed release checks fixed before testing; the public model stays v3
(Hugging Face commit 135a80d before this change). Source records:
Codex `outputs/second-light-v{3,4,5}/验收.md`; every number published
below was checked against the raw JSON (`Motor-result/metrics.json`,
`Car-result/metrics.json`, `usb/summary.json`, `gear/summary.json`,
`fork/summary.json`, `fork/drift.json`).

- Lab page: short visible copy, details behind native `<details>` (dark
  variant of the homepage `.more` pattern). Under the game, "How to play
  and score" lists the rules, the scoring formula from `points()`,
  Explore, keyboard and the annotation source. "How it works" gains a
  one-line reason (a flaw can vanish under the wrong light; each extra
  lighting setup costs time) and "More on the optics" (linear-light
  mixing, groove walls, glints, where answers come from). The model
  section now states why relighting matters, how to use the slider, two
  headline results and one honest limit, with "What the numbers mean" and
  "Retrained since v3, not released" (v4 and v5 aggregates, the release
  blocker and the next data need) as disclosures. A "The model" link joins
  the bar. Assets `?v=20261205-sl4`. `.ai-layout` aligns to the top so
  opening a disclosure does not move the slider.
- Restricted data: v5 used Real-IAD and Real-IAD D³ (gated, CC BY-NC-SA
  4.0) and CSEM-MISD (CC BY-NC-ND 4.0). Only aggregate counts are
  published; no images, crops or weights.
- Homepage card and CV development entry now quote v3: one-photo flaw
  error 31.90 → 10.41, Holder retest 15 of 15 with 1 false alarm on 17,
  new plastic parts 7 of 20 and 2 of 7 fine scratches, two later versions
  not published.

## Second Light interface, round 2 (6 December 2026)

Owner brief: concise, efficient information; complete interaction; colour,
layout and spatial states; button and drag details; nothing that reads as
generic AI output.

### Audit (captures at 1440 × 900 and 390 × 844, every game state)

| Problem | Where |
| --- | --- |
| Intro and result cards cover the lower 45% of the photograph, sometimes the flaw itself, exactly when the player should look at it. | Intro, reveal, summary |
| At 1440 × 900 the light dial, "It's clean" and "Show me" sit below the fold; the header uses 230 px before the photo. | Intro, play |
| The HUD swaps from Play/Explore to ×, dots, "Part n of 6", clock, score and a white loupe disc; the loudest element is the loupe. | Play |
| "0 s" says nothing about scoring; a wrong tap's −15 is invisible. | Play, miss |
| The "Not there" toast is clipped at the stage edge. | Miss near a corner |
| Ranks ("Light whisperer") replace facts the player wants: which flaws were found. | Summary |
| Glows on the knob and hit ring, a "↔" glyph on the compare handle, "→" and "·" strings in captions and buttons break this document's own rules. | Dial, compare |
| Amber means light, flaw, selected comparison and detector verdict at once. | Dial, outline, compare |
| Two "big number, small label" facts hide the sample size (15 parts). | Model facts |

### Tokens

| Token | Value | Meaning, and only this |
| --- | --- | --- |
| Black | `#000` | Page and stage |
| Carbon | `#1d1d1f` | Controls at rest |
| Graphite | `#3a3a3c` | Tracks, pressed segments, empty units |
| Smoke | `#86868b` | Secondary text |
| Cloud | `#f5f5f7` | Primary text, current result |
| Lamp | `#ffc45c` | Light, and what light reveals: lit stops, flaw outline, a found flaw, points won |
| Action | `#0071e3` / `#2997ff` | Things you can do: primary button, links, focus |

Inter and Noto Sans SC as on the homepage; console scale 48 / 21 / 17 / 15 / 13;
tabular figures for every changing number.

### Layout: an inspection bench

```
≥ 960 px                                    < 960 px
┌ console 340 ─────┬ instrument ──────────┐ ┌ head (centred) ───┐
│ Second Light     │                      │ │ instrument        │
│ lead             │   photograph,        │ │  photo            │
│ [Play|Explore]   │   never covered      │ │  lamp rail        │
│ state panel      │                      │ │ panel (left)      │
│ (changes by      ├──────────────────────┤ └───────────────────┘
│  state)          │ lamp rail   Light 5 ⌕│
└──────────────────┴──────────────────────┘
```

The photograph and the light belong to the instrument; every decision and
every message belongs to the panel, so state changes happen in one place and
the photo never moves or hides. At 1440 × 900 the photo (640 px), the rail and
the panel are all above the fold.

### Spatial states

| State | Photograph | Lamp rail | Panel |
| --- | --- | --- | --- |
| Intro | Light sweeps (the page's one automatic motion) | Follows the sweep | Three rules, Play six parts, Explore all parts, best score |
| Loading | Centred "Loading the photographs…" | Live | Buttons disabled |
| Play | Crosshair; drag sideways shows a light pill on the photo | Live | Part n of 6 with dots, "Worth 96 now", score, It's clean, Show me, Quit |
| Wrong tap | Ring and "Not there" kept inside the frame | — | Worth drops by 15 at once |
| Reveal | Outline | Swings to the clearest light; ten bars show how clearly the flaw stands out under each light | Points, verdict, time, caption, Next part (focused) |
| Summary | Last part | — | Score of 600, flaws found n of m, clean calls n of m, six result tiles that open the part in Explore, Play again |
| Explore | Outline on request | Bars for flawed parts | Kind, Show the flaw, eleven tiles, caption |

### The one bold element: the lamp rail

Ten stops, one per photographed lighting setup. Between two setups the page
mixes two photographs in linear light; the two neighbouring stops light up in
proportion to their mixing weights, so the rail shows what is being blended.
After a reveal (and in Explore) the stops grow into a profile of the local
contrast score already used for "clearest" and "almost invisible" (a display
heuristic, not an inspection metric). During play the profile stays hidden.

### Details

- Buttons: primary blue pill, ghost pill, text link; all 44 px; `:active`
  darkens, `:disabled` fades to 40% and stops pointer events.
- Drag: photo drag shows a pill with the light value; dial and photo drag
  both use `ew-resize`; marking stays `crosshair` in play only.
- Compare handle: a 32 px disc with two grip lines, centred vertically; mode
  buttons read "v2, one photo", "v3, one photo", "v2, four photos"; pressed
  segments use graphite, not lamp.
- Model facts: bar pair for the flaw error (31.90, 10.41) and a fifteen-unit
  row per version for located flaws (9, 15), so the sample size is visible.
- Removed: glows, "↔", "→", middle-dot strings, rank titles.

### Plan review against the generic defaults

- Black page with one warm accent is a common default. Kept because the
  subject is lamp light on brass and the accent is semantic only; everything
  actionable stays blue and decoration uses neither.
- "Big number, small label" facts replaced by charts that show n.
- Rank titles replaced by counts the player can check.
- No cards, eyebrows, numbered markers or per-section motion were added.

### Verification (6 December 2026, local preview, headless Chrome)

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` | PASS | Static validator |
| Lab interaction checks (34: disclosures, compare modes, game start, links, errors) | PASS | Browser automation, EN/ZH, 1440 and 390 |
| Round-2 checks (64: rail weights, fold fit, no card over the photo, profile hidden in play, −15 on a wrong tap, toast inside the frame, toast and ring clear, photo-drag pill, rail pressed state, reveal swing, light movable after reveal, summary counts and review tiles, clean part without profile, no "→ ↔ ·", no overflow, no errors) | PASS | Browser automation, EN/ZH, 1440 and 390, reduced motion |
| Homepage checks (42) | PASS | Browser automation |
| Bench layout at 1280 × 720, 1024 × 768, 960 × 640; stacked at 820 × 1180 | PASS | Screenshot review |
| Touch drag and long-press loupe on a real phone | NOT_RUN | Needs a device |

## Public CV: contact icons and a downloadable PDF (6 December 2026)

### What was wrong

- Printing depended on the window. Chrome's PDF engine lays print out on the
  page box, but phones and some exporters lay it out at the window width, so
  the narrow-screen rules (one column, hidden continued logo, date above the
  body) leaked into the printed CV.
- No ready-made PDF. Visitors had to print the page themselves.
- The contact line wrote out the email and URL on screen; the request was
  icons.
- Details: English date ranges used em dashes; "Energy" could fall alone onto
  the last line of the role on phones; the printed CV had no page numbers;
  the CEng row was pushed alone onto page 3 because `break-after: avoid` on a
  last child propagated up to the Education section.

### What changed

- Hero: four 44 px round icon links (email, website, LinkedIn, GitHub) under
  the location, each with an accessible name and a small label on hover or
  keyboard focus (no hover labels on touch screens). The written-out email and
  CV address are now print-only, with small icons.
- Actions: "Download PDF" (primary, `download` attribute with a readable file
  name) and "Print" (secondary). "Email me" was removed from the hero because
  the email icon and the contact band already cover it.
- Print CSS restates every rule the narrow-screen media queries change
  (highlights, entry grid areas, continued logo, expertise, additional,
  capability borders, body width), so print is the same A4 layout at any
  window width. Page footers come from CSS page-margin boxes: name on the
  left, "Page n of N" (Chinese: 第 n 页，共 N 页) on the right.
- `scripts/build-cv-pdf.mjs` (`npm run build:cv-pdf`) serves `public/`
  locally, blocks every other host (so analytics never fires), and prints
  both CV pages to A4. Chrome writes variable fonts into PDFs as Type 3 glyph
  outlines, which made the Chinese PDF 2.5 MB and is harder for CV parsers to
  read; the build therefore renders static instances (fontTools via `uv`) of
  the weights the print layout uses and swaps them in for the PDF only.
  Result: English 4 pages, 290 KB; Chinese 4 pages, 479 KB; embedded subset
  TrueType fonts, clickable email and CV links, a heading outline and tagged
  structure.
- `scripts/cv-pdf-manifest.json` records a hash of each CV page plus
  `cv.css` and of each PDF. `npm run check` fails when either PDF is missing,
  altered, over 1.5 MB, contains Type 3 fonts, or is older than its page, and
  when a page does not offer exactly one download link to its own PDF.

### Verification (6 December 2026, local preview, headless Chrome 158)

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` (including the new PDF rules) | PASS | Static validator |
| Stale-PDF guard: appending to `cv.css` makes the check fail for both PDFs; restoring it passes | PASS | Static validator, negative test |
| Analytics unit tests (22) | PASS | Unit test |
| CV round-2 checks (48: icon targets, names and 44 px size, no written address at rest, hover and focus labels, no hover labels on touch, download link, served PDF matches the manifest, download file name, print layout at 1440 and 390 equals the A4 layout, no overflow, en dashes, "Siemens Energy" kept together, no errors) | PASS | Browser automation, EN/ZH, 1440 and 390 |
| Earlier CV checks (24: overflow, images, one h1, no storage, menu, anchors, no 4xx, no errors) | PASS | Browser automation, EN/ZH, 1440 and 390 |
| Browser print from windows 1440, 1024, 800 and 390 px gives the same pages and text | PASS | PDF text comparison (4 pages each language) |
| PDF pages, fonts, footers and page breaks; all 16 links absolute (site-relative links are rewritten to sgyliu8.github.io before printing), no local paths | PASS | PyMuPDF inspection and rendered-page review |
| Printing from Safari on iOS, Firefox, and Chrome's own print dialog on paper | NOT_RUN | Needs those browsers or a printer |
| Parsing by a real applicant-tracking system | NOT_RUN | Text extraction with PyMuPDF only |


## Second Light: homepage header, motion and a shorter page (6 December 2026)

### What was wrong

- The live header was squashed to 12 px: the model chart's `.bar` class also styled the header bar.
- The page had its own small bar instead of the site navigation, and its title and lead were smaller than the homepage hero, so the top read as compressed.
- Feedback was mostly text. A wrong tap, a hit and a new part looked much the same.
- Copy had piled up: nine play notes, four optics paragraphs, six notes on the numbers, a five-paragraph "Retrained since v3" fold, and an Explore button in three places.

### What changed

- **Header.** The homepage `.site-header` markup and `site.js`, in this page's dark palette:
  - sticky, 48 px high; 26 px avatar and name; 13.5 px links; 1180 px wide; blue Portfolio button;
  - full-screen menu at 1020 px and below;
  - links: Play, How it works, The model, 中文 / EN; the current section is highlighted.
- **Hero.** The homepage sizes: title `clamp(46px, 8.2vw, 96px)`, lead `clamp(19px, 2.1vw, 24px)`, centred. The page's one bold element is the title, lit by a lamp that sweeps across once on load and then follows the pointer. The bench, sections and footer sit on the homepage grid (1180 px, gutter `clamp(20px, 4vw, 40px)`).
- **Motion that answers an action.**
  - A hit sends a spark ring and a shockwave from the tap; the points rise from the flaw; the score and the card's points roll up; that part's dot pops.
  - A wrong tap shakes the photo, and the toast shows the real cost: −15, or less at the 20-point floor.
  - The worth meter drains with the seconds and refills at once for a new part.
  - The photo crossfades between parts. One pill slides between choices in both segmented controls. Intro steps and summary tiles stagger in.
  - Under reduced motion all of this is off and numbers land at once.
- **Shorter.**
  - The intro is three icon steps and one button.
  - The extra Explore buttons are gone; the Play / Explore control already does this.
  - Play notes 9 → 5; optics 4 → 3; number notes 6 → 4.
  - "Retrained since v3" is now one sentence above the model card link.

### Verification (6 December 2026, local preview, headless Chrome)

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` | PASS | Static validator |
| Analytics unit tests (22) | PASS | Unit test |
| Header against the homepage: 48 px high, 13.5 px links, 1180 px inner width at 1440, 350 px at 390, brand text in EN and ZH | PASS | Browser automation, home / EN / ZH, 1440 and 390 |
| Lab interaction checks (34, now expecting three disclosures) | PASS | Browser automation, EN/ZH, 1440 and 390 |
| Round-2 checks (64, including the toast staying inside the photo with the longer "Not there −15") | PASS | Browser automation, EN/ZH, 1440 and 390 |
| Motion and feedback checks (92: title sweep and pointer lamp, sliding pill in both selectors, intro steps and single button, Play brings the bench under the header, meter full and refilled without an animation, wrong-tap shake and real cost, hit ring, rising points and popping dot, rolling score and card, crossfade, summary roll-up and staggered tiles, no overflow, no errors) | PASS | Browser automation, EN/ZH, 1440 and 390; reduced-motion run at 1440 EN |
| Hero, play, hit, miss and ZH menu captures | PASS | Screenshot review |
| `npm run test:browser` (analytics pages in Chromium) | NOT_RUN locally | Runs in CI on push |
| Touch drag, long-press loupe and the new feedback on a real phone | NOT_RUN | Needs a device |

## Second Light embed mode and CV editions (7 December 2026)

- **Embed mode.** `?embed=game` shows only the game; `?embed=model` shows only the model comparison. This is for framing one part of Second Light inside another page.
  - A small `embed.js` in the head sets the mode before first paint, so the header never flashes.
  - In embed mode, links open in a new tab and the model-card link is left out.
  - The dataset credit stays, with its licence linked to the Apache 2.0 text.
  - The normal page is unchanged.
- **CV editions.** `node scripts/build-cv-pdf.mjs --edition <file.json>` renders a copy of the CV PDFs with links rewritten or removed, into a folder named in the file. `public/` and the manifest are untouched. The build fails if a string the edition forbids is still rendered in text, links or labels.

| Check | Status | Evidence class |
| --- | --- | --- |
| `npm run check` | PASS | Static validator |
| Embed mode inside a cross-origin frame (45: game/model only, no header or hero, no outbound profile links, every link in a new tab, credit kept, game starts with the bench at the top, no overflow, no errors; normal page unchanged) | PASS | Browser automation, EN/ZH, 1440 and 390 |
| Lab, round-2 and motion checks after the change | PASS | Browser automation |
| Edition PDFs: 4 pages each, no Type 3 fonts, forbidden string absent from text, links and metadata | PASS | PyMuPDF inspection |
