# Dr Yang Liu — Gas-Turbine Engine Performance & Industrial AI/ML

Source for [sgyliu8.github.io](https://sgyliu8.github.io/), a lightweight static portfolio for Dr Yang Liu, CEng.

The site presents a public-facing record grounded in gas-turbine performance and thermodynamics, connecting measurement, industrial AI, computer vision and scientific software with engineering delivery. Since September 2026, the current role is AI Consultant for Engineering in Siemens Energy’s AI & Enterprise organisation, with primary responsibility for AI4Engineering; the preceding Senior Engineer role in Core Engineering & Development is retained. Both roles share one company group and logo in the homepage timeline, with separate dates and responsibilities; the public CV retains individual role entries. Public development examples show HyperLab and the SO101 learning lab with their current validation boundaries. The site replaces the former Academic Pages demo content and is intentionally dependency-free at runtime.

[Public profile context](docs/profile-context.md) maintains the career facts, capability map, editorial positioning, bilingual policy and evidence boundaries used in the October 2026 refresh.

## Structure

`public/` is the canonical authoring tree. Root-level HTML/assets form a branch-deployment compatibility mirror because the current Pages setup can publish either route. Never edit the mirror separately: run `npm run sync:root`, then `npm run check` before committing.

The downloadable CV PDFs (`public/cv/yang-liu-cv.pdf`, `public/zh/cv/yang-liu-cv-zh.pdf`) are rendered from the CV pages by `npm run build:cv-pdf` (Playwright with Chrome or Chromium, plus `uv` for fontTools). After any edit to a CV page or `assets/css/cv.css`, rebuild them before `sync:root`; `npm run check` fails while a PDF is older than its page. `node scripts/build-cv-pdf.mjs --edition <file.json>` writes a copy of the PDFs with rewritten or removed links to another folder, for use elsewhere; the format is described at the top of the script.

```text
public/
  index.html              English portfolio
  zh/index.html           Chinese portfolio
  cv/index.html           Printable English public CV
  zh/cv/index.html        Printable Chinese public CV
  assets/css/home.css     Homepage design system (December 2026 redesign)
  assets/css/site.css     Styles for the CV and other pages; print styles
  assets/js/site.js       Navigation and progressive enhancement
  assets/js/propeller-viewer.js
                           Local WebGL propeller viewer
  assets/js/second-light-teaser.js
                           Homepage Second Light teaser (ten real lighting setups)
  lab/second-light/       Second Light game: index.html, app.js, relight.js
                           (WebGL2 linear-light mix, 2D fallback), app.css,
                           parts/ (11 M²AD parts × 10 lights + masks), teaser/,
                           media/ (model comparison), img/ (v1 gallery kept for
                           the model card's replay instructions)
  assets/models/          Web-optimised engineering geometry
  assets/img/             Evidence imagery and social preview artwork
  404.html                Custom not-found page
scripts/
  check-site.mjs          HTML, link and privacy guardrails
  sync-root.mjs           Refresh the branch-deployment mirror from public/
docs/
  profile-context.md      Public career, capability and project-status baseline
  ui-audit-2026-07.md     UX, visual and accessibility decision record
  ui-audit-2026-07-round-2.md
                           Data-to-decision redesign and release QA record
  ui-audit-2026-07-round-3.md
                           Professional positioning, evidence imagery and bilingual QA
  ui-audit-2026-07-round-4.md
                           Engine-performance and industrial AI/ML positioning upgrade
.github/workflows/
  quality.yml             Pull-request validation
  static.yml              GitHub Pages deployment
```

## Local preview

From the repository root:

```bash
python3 -m http.server 8000 --directory public
```

Then open `http://localhost:8000`.

## Validation

```bash
npm run check
```

The check verifies required metadata, unique HTML IDs, local links and fragments, the P20 mesh header/geometry/resource budget, its static fallback, and a small denylist of sensitive or known-incorrect CV strings.

The interactive P20 propeller is derived from the supplied STL scan. It loads a 690 KiB local quantised mesh only when the viewer approaches the viewport, uses no third-party runtime, and retains a lightweight WebP fallback for browsers without WebGL or JavaScript.

## Deployment

Pushes to `master` validate the site, upload only `public/`, and deploy through GitHub Pages. The workflow uses current Node 24-compatible official Pages actions.

A merge is not treated as a release until the public URL passes the browser acceptance checks for the English homepage, Chinese switch, CV route and keyboard navigation.

The validator byte-compares every file under `public/` with its root counterpart. This prevents the branch-based Pages path from overwriting a newer Actions deployment with a stale mirror.

## Content boundary

The portfolio includes only public, independently developed or deliberately high-level professional information. It excludes private contact details, compensation, non-public internal organisation details, unpublished employer intellectual property, internal test evidence and private repositories.

Organisation names and the September 2026 role transition are included at the owner’s explicit request. The Siemens Energy start month is June 2024, consistent with the supplied CV and LinkedIn profile.

## Private visitor analytics

The optional visitor analytics implementation and deployment plan are in [analytics/README.md](analytics/README.md), with the current [verification record](analytics/VERIFICATION.md). The dedicated Cloudflare backend is deployed with owner-only Access; collection is configured for the four primary public pages. The public website adds no visible analytics UI.
