// Render the public CV pages to the downloadable A4 PDFs, using the CV's own print stylesheet.
//
//   node scripts/build-cv-pdf.mjs          (then: npm run sync:root && npm run check)
//   node scripts/build-cv-pdf.mjs --edition <file.json>
//
// An edition is a copy of the PDFs for use elsewhere, written to its own folder; public/ and the manifest
// stay untouched. The JSON names the output folder and files, rewrites links (exact URL to URL) and text,
// drops links that start with given prefixes, and fails the build if a forbidden string is still rendered.
//   { "outDir": "...", "files": { "cv/index.html": "a.pdf" }, "links": { "https://...": "https://..." },
//     "text": { "old": "new" }, "dropLinks": ["https://..."], "forbid": "..." }
//
// Needs Playwright with a Chromium-based browser, and uv (for fontTools):
//   - Playwright: cd analytics && npm ci && npx playwright install chromium; or set PLAYWRIGHT_MODULE to a
//     playwright / playwright-core entry file and CHROME_PATH to a Chrome executable.
//   - Chrome writes variable web fonts into PDFs as Type 3 glyph outlines (large files that some CV parsers
//     read badly), so the build first renders static instances of the weights the print layout uses and
//     swaps them in for the PDF only. The site itself keeps the variable fonts.
// The page is served from public/ on a local port; every request to another host is blocked, so analytics
// never fires during a build. scripts/cv-pdf-manifest.json records a hash of each source page and of
// cv.css; check-site.mjs fails when the CV changes without a rebuild.

import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const publicRoot = path.resolve('public');
const manifestPath = path.resolve('scripts/cv-pdf-manifest.json');
const sharedSources = ['assets/css/cv.css'];
const documents = [
  { page: 'cv/index.html', route: '/cv/', pdf: 'cv/yang-liu-cv.pdf' },
  { page: 'zh/cv/index.html', route: '/zh/cv/', pdf: 'zh/cv/yang-liu-cv-zh.pdf' },
];
const staticPrefix = '/__static-fonts/';
const publicSite = 'https://sgyliu8.github.io';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json', '.pdf': 'application/pdf',
};

const instancer = `
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
for job in json.load(open(sys.argv[1], encoding='utf-8')):
    for weight in job['weights']:
        font = instantiateVariableFont(TTFont(job['source']), {'wght': weight})
        font.flavor = None
        name = font['name']
        ps = (name.getDebugName(6) or 'Font').split('-')[0]
        name.setName(f'{ps}-W{weight}', 6, 3, 1, 0x409)
        font.save(f"{job['out']}-{weight}.ttf")
`;

const sha256 = (data) => createHash('sha256').update(data).digest('hex');

// Line endings differ between Windows checkouts and CI, so sources are hashed as LF text.
export async function sourceHash(page) {
  const hash = createHash('sha256');
  for (const file of [page, ...sharedSources]) {
    const text = (await readFile(path.join(publicRoot, file), 'utf8')).replace(/\r\n/g, '\n');
    hash.update(`${file}\n${text}\n`);
  }
  return hash.digest('hex');
}

async function loadChromium() {
  const candidates = [
    process.env.PLAYWRIGHT_MODULE,
    path.resolve('analytics/node_modules/playwright/index.mjs'),
    path.resolve('node_modules/playwright-core/index.mjs'),
    path.resolve('node_modules/playwright/index.mjs'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      const module = await import(pathToFileURL(candidate).href);
      return module.chromium || module.default.chromium;
    } catch {
      // try the next location
    }
  }
  throw new Error('Playwright not found: run `cd analytics && npm ci && npx playwright install chromium`, or set PLAYWRIGHT_MODULE.');
}

function serve(fontDir) {
  const server = createServer(async (request, response) => {
    let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const base = pathname.startsWith(staticPrefix) ? fontDir : publicRoot;
    const file = path.join(base, pathname.startsWith(staticPrefix) ? pathname.slice(staticPrefix.length) : pathname);
    if (!file.startsWith(base)) {
      response.writeHead(403).end();
      return;
    }
    try {
      const body = await readFile(file);
      response.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function openPage(browser, origin, route, rewriteCss) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const fonts = new Set();
  page.on('request', (request) => {
    if (request.url().endsWith('.woff2')) fonts.add(new URL(request.url()).pathname);
  });
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (!url.startsWith(origin)) return route.abort();
    if (rewriteCss && /\/assets\/fonts\/[^/]+\/index\.css$/.test(new URL(url).pathname)) {
      const response = await route.fetch();
      return route.fulfill({ response, body: rewriteCss(new URL(url).pathname, await response.text()) });
    }
    return route.continue();
  });
  await page.emulateMedia({ media: 'print' });
  await page.goto(origin + route, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return { page, fonts };
}

// Split each variable @font-face that the page used into one static face per weight.
function staticFaces(weights, instanced) {
  return (cssPath, css) => css.replace(/@font-face\s*{[^}]*}/g, (block) => {
    const src = block.match(/url\("?\.\/([^")]+\.woff2)"?\)/)?.[1];
    const fontPath = src && path.posix.join(path.posix.dirname(cssPath), src);
    if (!fontPath || !instanced.has(fontPath)) return block;
    const stem = instanced.get(fontPath);
    return weights.map((weight) => block
      .replace(/font-weight:[^;]+;/, `font-weight: ${weight};`)
      .replace(/src:[^;]+;/, `src: url("${staticPrefix}${stem}-${weight}.ttf") format("truetype");`)).join('\n');
  });
}

// Apply an edition's rewrites in the page, then report anything forbidden that would still be printed.
function applyEdition(edition) {
  for (const link of document.querySelectorAll('a[href]')) {
    if (edition.dropLinks.some((prefix) => link.href.startsWith(prefix))) link.remove();
    else if (edition.links[link.href]) link.href = edition.links[link.href];
  }
  for (const block of document.querySelectorAll('.cv-project-links')) if (!block.children.length) block.remove();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const [from, to] of Object.entries(edition.text)) node.data = node.data.split(from).join(to);
  }
  const shown = [...document.querySelectorAll('body *')].filter((element) => element.getClientRects().length);
  const forbidden = (value) => value && value.toLowerCase().includes(edition.forbid.toLowerCase());
  return [
    forbidden(document.body.innerText) ? 'text' : '',
    ...shown.filter((element) => forbidden(element.getAttribute('href'))).map((element) => element.getAttribute('href')),
    ...shown.filter((element) => forbidden(element.getAttribute('aria-label')) || forbidden(element.getAttribute('title'))).map((element) => element.outerHTML.slice(0, 80)),
  ].filter(Boolean);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const editionArg = process.argv.indexOf('--edition');
  const edition = editionArg > 0 ? JSON.parse(await readFile(process.argv[editionArg + 1], 'utf8')) : null;
  const chromium = await loadChromium();
  const fontDir = await mkdtemp(path.join(tmpdir(), 'cv-pdf-fonts-'));
  const server = await serve(fontDir);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const entries = [];
  try {
    for (const doc of edition ? documents.filter((d) => edition.files[d.page]) : documents) {
      // Pass 1: which font files and weights does the print layout use?
      const probe = await openPage(browser, origin, doc.route);
      const weights = await probe.page.evaluate(() => {
        const used = new Set(['400']);
        for (const element of document.querySelectorAll('body *')) {
          const style = getComputedStyle(element);
          if (style.display === 'none' || ![...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())) continue;
          used.add(style.fontWeight);
        }
        return [...used].map(Number).sort((a, b) => a - b);
      });
      await probe.page.close();

      const instanced = new Map();
      const jobs = [...probe.fonts].map((fontPath, index) => {
        const stem = `f${index}-${path.posix.basename(fontPath, '.woff2')}`;
        instanced.set(fontPath, stem);
        return { source: path.join(publicRoot, fontPath), weights, out: path.join(fontDir, stem) };
      });
      const jobFile = path.join(fontDir, 'jobs.json');
      await writeFile(jobFile, JSON.stringify(jobs));
      execFileSync('uv', ['run', '--no-project', '--quiet', '--with', 'fonttools==4.60.1', '--with', 'brotli', 'python', '-c', instancer, jobFile], { stdio: 'inherit' });

      // Pass 2: the same page with static faces, printed to PDF. Site-relative links would otherwise
      // point at the local build server, so they are made absolute first.
      const { page } = await openPage(browser, origin, doc.route, staticFaces(weights, instanced));
      await page.evaluate((site) => {
        for (const link of document.querySelectorAll('a[href^="/"]')) link.href = site + link.getAttribute('href');
      }, publicSite);
      if (edition) {
        const left = await page.evaluate(applyEdition, { links: {}, text: {}, dropLinks: [], ...edition });
        if (left.length) throw new Error(`${doc.page}: "${edition.forbid}" still rendered: ${left.join(' | ')}`);
      }
      const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
      await page.close();

      const raw = pdf.toString('latin1');
      const pages = (raw.match(/\/Type\s*\/Page\b/g) || []).length;
      const type3 = (raw.match(/\/Subtype\s*\/Type3/g) || []).length;
      if (type3) throw new Error(`${doc.pdf}: ${type3} Type 3 fonts left; a variable font was not replaced`);
      if (raw.includes('127.0.0.1')) throw new Error(`${doc.pdf}: a link still points at the local build server`);
      if (edition) {
        await writeFile(path.join(edition.outDir, edition.files[doc.page]), pdf);
        console.log(`${edition.files[doc.page]}: ${pages} pages, ${Math.round(pdf.length / 1024)} KB (edition)`);
        continue;
      }
      await writeFile(path.join(publicRoot, doc.pdf), pdf);
      entries.push({ page: doc.page, pdf: doc.pdf, sourceSha256: await sourceHash(doc.page), pdfSha256: sha256(pdf), bytes: pdf.length, pages });
      console.log(`${doc.pdf}: ${pages} pages, ${Math.round(pdf.length / 1024)} KB, weights ${weights.join('/')}, ${jobs.length} font files`);
    }
    if (!edition) {
      const manifest = { renderer: `Chromium ${browser.version()}`, sources: ['<page>', ...sharedSources], documents: entries };
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    }
  } finally {
    await browser.close();
    server.close();
    await rm(fontDir, { recursive: true, force: true });
  }
}
