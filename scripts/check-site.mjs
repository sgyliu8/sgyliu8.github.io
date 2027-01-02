import { access, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { createHash } from 'node:crypto';
import { sourceHash as cvPdfSourceHash } from './build-cv-pdf.mjs';
import { privateDetails } from './private-details.mjs';

const root = path.resolve('public');
const errors = [];

try {
  const deploymentWorkflow = await readFile(path.resolve('.github/workflows/static.yml'), 'utf8');
  if (!/path:\s*\.\/public\b/.test(deploymentWorkflow)) {
    errors.push('GitHub Pages must deploy the canonical public/ site tree');
  }
} catch (error) {
  errors.push(`Unable to verify the GitHub Pages deployment path: ${error.message}`);
}

try {
  const manifest = JSON.parse(await readFile(path.join(root, 'site.webmanifest'), 'utf8'));
  const expectedName = 'Yang Liu — Gas-Turbine Engine Performance & Industrial AI/ML';
  const expectedDescription = 'Gas-turbine engine performance, systems integration, experimental validation and deployable industrial AI/ML.';
  if (manifest.name !== expectedName) {
    errors.push(`site.webmanifest name must be: ${expectedName}`);
  }
  if (manifest.description !== expectedDescription) {
    errors.push(`site.webmanifest description must be: ${expectedDescription}`);
  }
} catch (error) {
  errors.push(`Unable to verify site.webmanifest positioning: ${error.message}`);
}

const prohibited = [
  ...privateDetails,
  // wording and files that were replaced: none of them may come back
  /GT2024-123937/i,
  /CN2058762433?U/i,
  /CENG/,
  /Turning\s+complex\s+measurements/i,
  /将复杂测量/,
  /\bvisual-profile\b/i,
  /avic\.svg/i,
  /siemens-energy\.svg/i,
  /2024\s*[—–-]\s*Now/i,
  /workload\s+distribution/i,
  /PhD\s*·\s*CEng\s*·\s*IMechE/i,
  /CEng\s+through\s+IMechE/i,
  /IMechE\s+(?:reviewed|professional review)|Professionally reviewed by the Institution of Mechanical Engineers|经\s*(?:英国机械工程师学会（IMechE）|IMechE)\s*专业评审/i,
  /Dr\s+Yang\s+Liu\s*,?\s*PhD|Yang\s+Liu\s*,\s*PhD\s*,\s*CEng|刘杨(?:博士)?\s*[，,·]\s*PhD/i,
  /Dr\s+Yang\s+Liu\s*·\s*Gas-turbine\s+R&D|刘杨博士\s*·\s*燃气轮机研发/i,
  /href=["']\/assets\/Curriculum_Vitae(?:_ZH)?\.pdf["']/i,
  /中国航空工业(?:集团)?（AVIC）/,
  /Step 02 establishes whether the data are fit for purpose|02 asks whether the data are fit for purpose|第\s*02\s*步确认数据是否适用于当前任务/,
  /engineering software and system architecture/i,
  /First Class Honours/,
  /\bXflow\b|\bXFoil\b/,
  /Proceedings of the IMechE, Part A/,
  /An Integrated PCA, Artificial Neural Network/,
  /Sep(?:tember)?\s+2021|2021\s*年\s*9\s*月/,
  /经\s*IMechE\s*注册/,
  /Engineering software architecture|工程软件架构/,
  /Three wins at Cranfield|Three university competition wins|三次在克兰菲尔德夺冠|三次大学纸飞机比赛夺冠/,
];

const requiredFiles = [
  'index.html',
  'cv/index.html',
  'zh/index.html',
  'zh/cv/index.html',
  '404.html',
  'assets/css/site.css',
  'assets/js/site.js',
  'assets/js/propeller-viewer.js',
  'assets/js/reheat-engine.js',
  'assets/css/reheat-engine.css',
  'assets/css/performance.css',
  'assets/img/engineering/reheat-engine-1108.webp',
  'assets/img/engineering/reheat-engine-1994.webp',
  'assets/img/engineering/reheat-engine-phone-1002.webp',
  'assets/fonts/inter/index.css',
  'assets/fonts/inter/LICENSE',
  'assets/fonts/inter/files/inter-latin-wght-normal.woff2',
  'assets/fonts/inter/files/inter-latin-ext-wght-normal.woff2',
  'assets/icons/favicon.svg',
  'assets/img/og-card.png',
  'assets/img/og-card-zh.png',
  'assets/img/logos/avic.png',
  'assets/img/logos/liverpool.svg',
  'assets/img/engineering/xag-p20-cfd-640.webp',
  'assets/img/engineering/xag-p20-cfd-928.webp',
  'assets/img/engineering/xag-p20-cfd-928.jpg',
  'assets/img/engineering/xag-evtol-study-public-414.png',
  'assets/img/engineering/xag-p20-propeller-3d.webp',
  'assets/models/xag-p20-propeller.p3d',
  'assets/img/engineering/polimi-gear-test-bench-640.webp',
  'assets/img/engineering/polimi-gear-test-bench-960.webp',
  'assets/img/engineering/polimi-gear-test-bench-1469.webp',
  'assets/img/engineering/polimi-gear-test-bench-1469.png',
  'assets/img/profile/yang-polimiride-family-640.webp',
  'assets/img/profile/yang-polimiride-family-960.webp',
  'assets/img/profile/yang-polimiride-family-1280.webp',
  'assets/img/profile/yang-polimiride-family-1600.webp',
  'assets/img/profile/yang-polimiride-family-1600.jpg',
  'assets/img/profile/yang-polimiride-family-2048.webp',
  'assets/img/profile/yang-polimiride-family-2048.jpg',
  'assets/img/profile/tennis-racket-collection-480.webp',
  'assets/img/profile/tennis-racket-collection-720.webp',
  'assets/img/profile/tennis-racket-collection-960.webp',
  'assets/img/profile/tennis-racket-collection-960.jpg',
  'assets/img/profile/tennis-racket-collection-1536.webp',
  'assets/img/profile/tennis-racket-collection-1536.jpg',
  'assets/css/home.css',
  'assets/js/second-light-teaser.js',
  'lab/second-light/index.html',
  'lab/second-light/app.css',
  'lab/second-light/app.js',
  'lab/second-light/relight.js',
  'lab/second-light/surface.js',
  'lab/second-light/parts/parts.json',
  'lab/second-light/og.jpg',
  'lab/second-light/media/real.webp',
  'lab/second-light/media/imagined.webp',
  'lab/second-light/LICENSE-M2AD.txt',
  'about.html',
  'robots.txt',
  'sitemap.xml',
];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  }));
  return nested.flat();
}

function relative(file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function collectIds(html) {
  return [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map((match) => match[1]);
}

function collectReferences(html) {
  const attributes = [...html.matchAll(/\b(?:href|src|poster)=["']([^"']+)["']/gi)].map((match) => match[1]);
  const sourceSets = [...html.matchAll(/\b(?:srcset|imagesrcset)=["']([^"']+)["']/gi)]
    .flatMap((match) => match[1]
      .split(',')
      .map((candidate) => candidate.trim().split(/\s+/)[0])
      .filter(Boolean));
  const refreshes = [...html.matchAll(/<meta\s[^>]*http-equiv=["']refresh["'][^>]*content=["'][^"']*url=([^"';\s>]+)[^"']*["']/gi)]
    .map((match) => match[1]);
  return [...attributes, ...sourceSets, ...refreshes];
}

function normaliseVisibleText(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&ndash;|&#(?:8211|x2013);/gi, '–')
    .replace(/&mdash;|&#(?:8212|x2014);/gi, '—')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(?:0*38|x0*26);/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFC');
}

function hasClass(html, className) {
  return [...html.matchAll(/\bclass=["']([^"']*)["']/gi)]
    .some((match) => match[1].split(/\s+/).includes(className));
}

function countClass(html, className) {
  return [...html.matchAll(/\bclass=["']([^"']*)["']/gi)]
    .filter((match) => match[1].split(/\s+/).includes(className))
    .length;
}

function classElementHtml(html, className, tag = '[a-z][\\w:-]*') {
  const pattern = new RegExp(
    "<(" + tag + ")\\b(?=[^>]*\\bclass=[\"'][^\"']*\\b"
      + className
      + "\\b[^\"']*[\"'])[^>]*>[\\s\\S]*?<\\/\\1>",
    'i',
  );
  return html.match(pattern)?.[0] || '';
}

function includesNormalisedPhrase(text, phrase) {
  return text.replace(/\s+/g, '').includes(phrase.replace(/\s+/g, ''));
}

function attributeValue(tag, attribute) {
  const pattern = new RegExp(`\\b${attribute}=["']([^"']*)["']`, 'i');
  return tag.match(pattern)?.[1] || '';
}

function metaContent(html, attribute, value) {
  const tag = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map((match) => match[0])
    .find((candidate) => attributeValue(candidate, attribute) === value);
  return tag ? attributeValue(tag, 'content').replace(/&amp;/gi, '&') : '';
}

function pageTitle(html) {
  return (html.match(/<title>([^<]+)<\/title>/i)?.[1] || '').replace(/&amp;/gi, '&');
}

function sectionSlice(html, id, followingIds = []) {
  const startPattern = new RegExp(`<section\\b[^>]*\\bid=["']${id}["'][^>]*>`, 'i');
  const start = html.search(startPattern);
  if (start === -1) return '';

  const candidates = followingIds
    .map((followingId) => html.slice(start + 1).search(new RegExp(`<section\\b[^>]*\\bid=["']${followingId}["'][^>]*>`, 'i')))
    .filter((index) => index !== -1)
    .map((index) => start + 1 + index);
  const end = candidates.length ? Math.min(...candidates) : html.length;
  return html.slice(start, end);
}

function structuredPerson(html, page) {
  const blocks = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block[1]);
      const records = Array.isArray(parsed?.['@graph']) ? parsed['@graph'] : [parsed];
      const person = records.find((record) => {
        const types = Array.isArray(record?.['@type']) ? record['@type'] : [record?.['@type']];
        return types.includes('Person');
      });
      if (person) return person;
    } catch (error) {
      errors.push(`${page} contains invalid JSON-LD: ${error.message}`);
    }
  }
  return null;
}

function requireOrderedText(page, text, phrases, label) {
  let offset = 0;
  for (const phrase of phrases) {
    const index = text.indexOf(phrase, offset);
    if (index === -1) {
      errors.push(`${page} is missing ${label}: ${phrase}`);
      return;
    }
    offset = index + phrase.length;
  }
}

function localTarget(reference) {
  if (/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(reference)) return null;

  const [withoutFragment, fragment = ''] = reference.split('#', 2);
  const cleanPath = withoutFragment.split('?')[0];
  return { cleanPath, fragment };
}

function resolvePublicPath(sourceFile, cleanPath) {
  let candidate;
  if (!cleanPath) {
    candidate = sourceFile;
  } else if (cleanPath.startsWith('/')) {
    candidate = path.join(root, cleanPath.slice(1));
  } else {
    candidate = path.resolve(path.dirname(sourceFile), cleanPath);
  }

  if (candidate.endsWith(path.sep) || path.extname(candidate) === '') {
    candidate = path.join(candidate, 'index.html');
  }

  return candidate;
}

function isInsidePublic(candidate) {
  const relativePath = path.relative(root, candidate);
  return relativePath === '' || (!relativePath.startsWith(`..${path.sep}`) && relativePath !== '..' && !path.isAbsolute(relativePath));
}

for (const file of requiredFiles) {
  try {
    await access(path.join(root, file));
  } catch {
    errors.push(`Missing required file: ${file}`);
  }
}

for (const stalePdf of ['assets/Curriculum_Vitae.pdf', 'assets/Curriculum_Vitae_ZH.pdf', 'public/assets/Curriculum_Vitae.pdf', 'public/assets/Curriculum_Vitae_ZH.pdf']) {
  try {
    await access(path.resolve(stalePdf));
    errors.push(`Stale static CV asset must be retired: ${stalePdf}`);
  } catch {
    // Expected: the retired hand-made PDFs stay gone; scripts/build-cv-pdf.mjs renders the CV PDFs from the pages.
  }
}

for (const image of ['assets/img/og-card.png', 'assets/img/og-card-zh.png']) {
  try {
    const png = await readFile(path.join(root, image));
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    if (width !== 1200 || height !== 630) errors.push(`${image} must be 1200×630`);
    if (png.byteLength > 250_000) errors.push(`${image} must remain below 250 KB`);
  } catch {
    // The required-file check above reports a missing asset.
  }
}

try {
  const mesh = await readFile(path.join(root, 'assets/models/xag-p20-propeller.p3d'));
  const signature = mesh.subarray(0, 8).toString('ascii');
  const vertexCount = mesh.length >= 16 ? mesh.readUInt32LE(8) : 0;
  const indexCount = mesh.length >= 16 ? mesh.readUInt32LE(12) : 0;
  const expectedLength = 16 + vertexCount * 3 * 2 + indexCount * 2;

  if (signature !== 'P3DMESH1') errors.push('P20 propeller mesh has an invalid signature');
  if (vertexCount !== 39_249 || indexCount !== 235_542 || indexCount % 3 !== 0) {
    errors.push('P20 propeller mesh must retain the validated 39,249-vertex / 78,514-triangle geometry');
  }
  if (mesh.byteLength !== expectedLength) errors.push('P20 propeller mesh byte length does not match its header');
  if (mesh.byteLength > 725_000) errors.push('P20 propeller mesh must remain below 725 KB');

  const indexOffset = 16 + vertexCount * 3 * 2;
  for (let offset = indexOffset; offset < mesh.length; offset += 2) {
    if (mesh.readUInt16LE(offset) >= vertexCount) {
      errors.push('P20 propeller mesh contains an out-of-range vertex index');
      break;
    }
  }
} catch {
  // The required-file check above reports a missing asset.
}

try {
  const poster = await readFile(path.join(root, 'assets/img/engineering/xag-p20-propeller-3d.webp'));
  if (poster.subarray(0, 4).toString('ascii') !== 'RIFF'
    || poster.subarray(8, 12).toString('ascii') !== 'WEBP') {
    errors.push('P20 propeller poster must be a valid WebP asset');
  }
  if (poster.byteLength > 50_000) errors.push('P20 propeller poster must remain below 50 KB');
} catch {
  // The required-file check above reports a missing asset.
}

const files = await walk(root);
const textFiles = files.filter((file) => /\.(?:html|css|js|json|xml|txt|svg)$/i.test(file));

if (files.some((file) => /\.stl$/i.test(file))) {
  errors.push('Raw STL files must not be shipped in the public site tree');
}

for (const file of files) {
  const mirroredFile = path.resolve(relative(file));
  try {
    const [canonical, mirrored] = await Promise.all([readFile(file), readFile(mirroredFile)]);
    if (!canonical.equals(mirrored)) {
      errors.push(`${relative(file)} differs from the root deployment mirror; run npm run sync:root`);
    }
  } catch {
    errors.push(`${relative(file)} is missing from the root deployment mirror; run npm run sync:root`);
  }
}

for (const retiredAsset of ['assets/img/logos/avic.svg', 'assets/img/logos/siemens-energy.svg']) {
  if (files.some((file) => relative(file) === retiredAsset)) {
    errors.push(`Retired logo asset must be removed: ${retiredAsset}`);
  }
}

for (const file of textFiles) {
  const content = await readFile(file, 'utf8');
  for (const rule of prohibited) {
    const [label, pattern] = Array.isArray(rule) ? rule : [`something that was replaced: ${rule}`, rule];
    if (pattern.test(content)) errors.push(`${relative(file)} contains ${label}`);
  }
}

try {
  const manifest = JSON.parse(await readFile(path.join(root, 'site.webmanifest'), 'utf8'));
  if (manifest.start_url !== '/') errors.push('site.webmanifest start_url must be /');
  if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) errors.push('site.webmanifest is missing icons');
} catch (error) {
  errors.push(`site.webmanifest is invalid JSON: ${error.message}`);
}

const cssFiles = files.filter((file) => file.endsWith('.css'));
for (const file of cssFiles) {
  const css = await readFile(file, 'utf8');
  for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    const target = localTarget(match[1]);
    if (!target) continue;
    const targetPath = resolvePublicPath(file, target.cleanPath);
    if (!isInsidePublic(targetPath)) {
      errors.push(`${relative(file)} references a path outside public/: ${match[1]}`);
      continue;
    }
    try { await access(targetPath); } catch { errors.push(`${relative(file)} has broken CSS reference: ${match[1]}`); }
  }
}

const htmlFiles = files.filter((file) => file.endsWith('.html'));
const pageHtml = new Map();

for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  pageHtml.set(relative(file), html);
  const ids = collectIds(html);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicateIds.length) {
    errors.push(`${relative(file)} has duplicate IDs: ${[...new Set(duplicateIds)].join(', ')}`);
  }

  if (!/<html\s[^>]*lang=["'][^"']+["']/i.test(html)) {
    errors.push(`${relative(file)} is missing a document language`);
  }

  if (!/<title>[^<]+<\/title>/i.test(html)) {
    errors.push(`${relative(file)} is missing a title`);
  }

  if (['index.html', 'cv/index.html', 'zh/index.html', 'zh/cv/index.html'].includes(relative(file))) {
    if (!/<meta\s+name=["']description["']/i.test(html)) {
      errors.push(`${relative(file)} is missing a meta description`);
    }
    if (!/<link\s+rel=["']canonical["']/i.test(html)) {
      errors.push(`${relative(file)} is missing a canonical URL`);
    }
    if (!/<meta\s+name=["']twitter:image["']/i.test(html)) {
      errors.push(`${relative(file)} is missing an explicit Twitter/X share image`);
    }
    if (!/<main\b[^>]*\bid=["']main-content["'][^>]*\btabindex=["']-1["']/i.test(html)
      && !/<main\b[^>]*\btabindex=["']-1["'][^>]*\bid=["']main-content["']/i.test(html)) {
      errors.push(`${relative(file)} must make the skip-link target programmatically focusable`);
    }
    if (!/hreflang=["']en-GB["']/i.test(html) || !/hreflang=["']zh-CN["']/i.test(html)) {
      errors.push(`${relative(file)} is missing bilingual hreflang links`);
    }
    if (!/assets\/fonts\/inter\/index\.css/i.test(html)) {
      errors.push(`${relative(file)} is missing the self-hosted Inter stylesheet`);
    }

    const navigation = html.match(/<nav class=["']primary-nav["'][\s\S]*?<\/nav>/i)?.[0] || '';
    const contentAnchors = [...navigation.matchAll(/href=["'](?:\/zh\/|\/)?#(?:about|expertise|work|experience|research|contact)["']/gi)];
    if (contentAnchors.length > 4) {
      errors.push(`${relative(file)} has more than four primary content anchors`);
    }
  }

  for (const reference of collectReferences(html)) {
    const target = localTarget(reference);
    if (!target) continue;

    const targetPath = resolvePublicPath(file, target.cleanPath);
    if (!isInsidePublic(targetPath)) {
      errors.push(`${relative(file)} references a path outside public/: ${reference}`);
      continue;
    }
    try {
      await access(targetPath);
    } catch {
      errors.push(`${relative(file)} has broken local reference: ${reference}`);
      continue;
    }

    if (target.fragment && targetPath.endsWith('.html')) {
      const targetHtml = targetPath === file ? html : await readFile(targetPath, 'utf8');
      const targetIds = new Set(collectIds(targetHtml));
      if (!targetIds.has(target.fragment)) {
        errors.push(`${relative(file)} links to missing fragment: ${reference}`);
      }
    }
  }
}

const primaryPages = ['index.html', 'cv/index.html', 'zh/index.html', 'zh/cv/index.html'];
const homePages = ['index.html', 'zh/index.html'];

const positioningRequirements = {
  'index.html': [
    'AI Consultant for Engineering',
    'AI4Engineering',
    'AI & Enterprise',
    'Core Engineering & Development',
    'Dr Yang Liu, CEng',
    'gas-turbine engine performance',
    'industrial AI/ML',
    'component matching',
    'off-design operability',
    'model–test correlation',
    'Senior Engineer – R&D',
    'Postdoctoral Researcher',
    'Researcher',
    'R&D Engineer',
    'Engine performance',
    'Industrial AI/ML',
    'Hypergears project profile',
  ],
  'zh/index.html': [
    'AI Consultant for Engineering',
    'AI4Engineering',
    'AI & Enterprise',
    'Core Engineering & Development',
    '刘杨博士，CEng',
    '燃气轮机整机性能',
    '工业 AI/ML',
    '部件匹配',
    '非设计工况与可运行性',
    '模型—试验关联',
    '高级工程师（研发）',
    '博士后研究员',
    '研究员',
    '研发工程师',
    'Hypergears 项目团队介绍',
  ],
  'cv/index.html': [
    'AI Consultant for Engineering',
    'AI4Engineering',
    'AI & Enterprise',
    'Core Engineering & Development',
    'Dr Yang Liu, CEng',
    'Chartered Engineer (CEng)',
    'Institution of Mechanical Engineers (IMechE)',
    'gas-turbine engine performance',
    'Senior Engineer – R&D',
    'Postdoctoral Researcher',
    'Researcher – Aero-Engine Performance & Diagnostics',
    'Gas-turbine engine performance & thermodynamics',
    'CEng · Gas Turbines · Industrial AI/ML',
    'Gas-turbine engine performance, systems integration, experimental validation, diagnostics, industrial imaging, AI/ML and research translation',
    'Lincoln, United Kingdom',
  ],
  'zh/cv/index.html': [
    'AI Consultant for Engineering',
    'AI4Engineering',
    'AI & Enterprise',
    'Core Engineering & Development',
    '刘杨博士，CEng',
    '英国特许工程师（CEng）',
    '英国机械工程师学会（IMechE）',
    '燃气轮机整机性能',
    '高级工程师（研发）',
    '博士后研究员',
    '航空发动机性能与诊断研究员',
    '燃气轮机整机性能与热力学',
    'CEng · 燃气轮机 · 工业 AI/ML',
    '燃气轮机整机性能、系统工程、试验验证、故障诊断、工业成像、AI/ML 与科研成果转化',
    '英国林肯',
  ],
};

for (const page of primaryPages) {
  const html = pageHtml.get(page) || '';
  const text = normaliseVisibleText(html);

  if (!hasClass(html, 'brand-avatar')) {
    errors.push(`${page} is missing the header brand-avatar`);
  }
  if (!text.includes('AVIC')) {
    errors.push(`${page} is missing the Cranfield–AVIC collaboration`);
  }
}

for (const [page, phrases] of Object.entries(positioningRequirements)) {
  const text = normaliseVisibleText(pageHtml.get(page) || '');
  for (const phrase of phrases) {
    if (!includesNormalisedPhrase(text, phrase)) errors.push(`${page} is missing required positioning copy: ${phrase}`);
  }
}

const homepageMetadata = {
  'index.html': {
    title: 'Dr Yang Liu, CEng | Gas-Turbine Engine Performance & Industrial AI/ML',
    description: 'Dr Yang Liu, CEng — AI Consultant for Engineering at Siemens Energy, leading AI4Engineering in AI & Enterprise, with expertise in gas-turbine performance and industrial AI/ML.',
    ogTitle: 'Dr Yang Liu, CEng | Engine Performance & Industrial AI/ML',
    ogDescription: 'AI Consultant for Engineering at Siemens Energy, leading AI4Engineering and connecting complex AI projects with gas-turbine performance, industrial imaging and engineering validation.',
  },
  'zh/index.html': {
    title: '刘杨博士，CEng | 燃气轮机整机性能与工业 AI/ML',
    description: '刘杨博士，英国特许工程师（CEng），现任西门子能源 AI Consultant for Engineering，在 AI & Enterprise 负责 AI4Engineering，融合燃气轮机工程背景与工业 AI/ML。',
    ogTitle: '刘杨博士，CEng | 整机性能与工业 AI/ML',
    ogDescription: '西门子能源 AI Consultant for Engineering、AI4Engineering 主要负责人，专注复杂工程 AI 项目，贯通燃气轮机性能、工业成像与工程验证。',
  },
};

for (const [page, expected] of Object.entries(homepageMetadata)) {
  const html = pageHtml.get(page) || '';
  const actual = {
    title: pageTitle(html),
    description: metaContent(html, 'name', 'description'),
    ogTitle: metaContent(html, 'property', 'og:title'),
    ogDescription: metaContent(html, 'property', 'og:description'),
  };
  for (const [field, value] of Object.entries(expected)) {
    if (actual[field] !== value) errors.push(`${page} ${field} must be: ${value}`);
  }
}

const structuredDataRequirements = {
  'index.html': {
    jobTitle: 'AI Consultant for Engineering',
    knowsAbout: [
      'Gas-turbine engine performance',
      'Thermodynamics and component matching',
      'Off-design performance and operability',
      'Gas-path diagnostics and prognostics',
      'Measurement design and model–test correlation',
      'Experimental measurement and wireless data acquisition',
      'Industrial AI and computer vision',
      'Scientific imaging and 3D reconstruction',
      'Engineering data curation and model evaluation',
      'Engineering software and systems architecture',
      'Technical leadership and research translation',
    ],
  },
  'zh/index.html': {
    jobTitle: 'AI Consultant for Engineering',
    knowsAbout: [
      '燃气轮机整机性能',
      '热力学与部件匹配',
      '非设计工况与可运行性',
      '气路诊断与状态预测',
      '测量方案设计与模型—试验关联',
      '试验测量与无线数据采集',
      '工业 AI 与计算机视觉',
      '科学成像与三维重建',
      '工程数据整理与模型评估',
      '工程软件与系统架构',
      '技术领导力与科研成果转化',
    ],
  },
};

for (const [page, expected] of Object.entries(structuredDataRequirements)) {
  const person = structuredPerson(pageHtml.get(page) || '', page);
  if (!person) {
    errors.push(`${page} is missing Person JSON-LD`);
    continue;
  }
  if (person.jobTitle !== expected.jobTitle) {
    errors.push(`${page} JSON-LD jobTitle must be: ${expected.jobTitle}`);
  }
  if (JSON.stringify(person.knowsAbout) !== JSON.stringify(expected.knowsAbout)) {
    errors.push(`${page} JSON-LD knowsAbout must use the approved ordered engine-performance and industrial AI/ML topics`);
  }
  if (person.worksFor?.name !== 'Siemens Energy') {
    errors.push(`${page} JSON-LD must retain Siemens Energy as the current employer`);
  }
  const alumni = Array.isArray(person.alumniOf) ? person.alumniOf.map((entry) => entry?.name) : [];
  for (const institution of ['Cranfield University', 'Imperial College London', 'University of Liverpool']) {
    if (!alumni.includes(institution)) errors.push(`${page} JSON-LD must retain ${institution}`);
  }
  if (!Array.isArray(person.sameAs) || !person.sameAs.includes('https://www.linkedin.com/in/yliu991/')) {
    errors.push(`${page} JSON-LD must retain the LinkedIn sameAs URL`);
  }
  if (!/^https:\/\/sgyliu8\.github\.io\/(?:zh\/)?$/.test(person.url || '')) {
    errors.push(`${page} JSON-LD must retain its canonical homepage URL`);
  }
  if (/Chief Engineer|总工程师/.test(person.jobTitle || '')) {
    errors.push(`${page} JSON-LD jobTitle differs from the expected one`);
  }
}

for (const page of ['cv/index.html', 'zh/cv/index.html']) {
  const html = pageHtml.get(page) || '';
  const printContact = classElementHtml(html, 'cv-print-contact', 'p');
  const printText = normaliseVisibleText(printContact);
  if (!printContact) {
    errors.push(page + ' is missing .cv-print-contact');
  }
  if (!/mailto:sgyliu@gmail\.com/i.test(printContact) || !printText.includes('sgyliu@gmail.com')) {
    errors.push(page + ' print contact must retain sgyliu@gmail.com');
  }
  const expectedPublicCvUrl = page === 'cv/index.html'
    ? 'https://sgyliu8.github.io/cv/'
    : 'https://sgyliu8.github.io/zh/cv/';
  const expectedPublicCvText = page === 'cv/index.html'
    ? 'sgyliu8.github.io/cv/'
    : 'sgyliu8.github.io/zh/cv/';
  if (!printContact.includes(`href="${expectedPublicCvUrl}"`)
    || !printText.includes(expectedPublicCvText)) {
    errors.push(page + ' print contact must link to its canonical Public CV URL');
  }
  if (/linkedin\.com/i.test(printContact)) {
    errors.push(page + ' must not include LinkedIn inside .cv-print-contact');
  }

  const locations = html.match(/\bclass=["'][^"']*\bcv-location\b[^"']*["']/gi) || [];
  if (locations.length !== 1) {
    errors.push(page + ' must contain exactly one .cv-location row');
  }

  const hero = classElementHtml(html, 'cv-hero', 'section');
  const heroOrder = ['cv-summary', 'cv-location', 'cv-print-contact'].map((className) => hero.indexOf(className));
  if (!hero || heroOrder.some((index) => index === -1)
    || !(heroOrder[0] < heroOrder[1] && heroOrder[1] < heroOrder[2])) {
    errors.push(page + ' must order summary, location and print contact consistently');
  }

  const entries = [...html.matchAll(/<article\s+class=["']cv-entry["'][^>]*>([\s\S]*?)<\/article>/gi)]
    .map((match) => match[1]);
  const bulletCounts = entries.map((entry) => (entry.match(/<li\b/gi) || []).length);
  if (entries.length !== 5 || bulletCounts.join(',') !== '3,4,3,3,2') {
    errors.push(page + ' must retain five Experience entries with bilingual bullet parity 3,4,3,3,2');
  }

  const expectedLanguageRoute = page === 'cv/index.html' ? '/zh/cv/' : '/cv/';
  const languageSwitch = [...html.matchAll(/<a\b(?=[^>]*\bclass=["'][^"']*\blanguage-switch\b[^"']*["'])[^>]*>/gi)][0]?.[0] || '';
  if (attributeValue(languageSwitch, 'href') !== expectedLanguageRoute) {
    errors.push(`${page} language switch must route to ${expectedLanguageRoute}`);
  }
}

const staleCvCopy = {
  'cv/index.html': [
    ['whole-engine design for gas turbines', /whole-engine design for gas turbines/i],
    ['Based in Lincoln, United Kingdom', /Based in Lincoln, United Kingdom/i],
    ['Senior Engineer — Digital Tools & Instrumentation (R&D)', /Senior Engineer\s*—\s*Digital Tools & Instrumentation \(R&D\)/i],
    ['Postdoctoral Researcher — Mechanical Engineering', /Postdoctoral Researcher\s*—\s*Mechanical Engineering/i],
    ['Gas-Turbine Performance & Diagnostics Researcher / Platform Developer', /Gas-Turbine Performance & Diagnostics Researcher\s*\/\s*Platform Developer/i],
    ['Built the PYTHIA test-data interface', /Built the PYTHIA test-data interface/i],
  ],
  'zh/cv/index.html': [
    ['专注燃气轮机总体设计', /专注燃气轮机总体设计/],
    ['现于英国林肯工作', /现于英国林肯工作/],
    ['高级工程师——数字工具与测量技术（研发）', /高级工程师——数字工具与测量技术（研发）/],
    ['机械工程博士后研究员', /机械工程博士后研究员/],
    ['燃气轮机性能与故障诊断研究员 / 平台开发工程师', /燃气轮机性能与故障诊断研究员\s*\/\s*平台开发工程师/],
    ['开发 PYTHIA 试验数据接口', /开发 PYTHIA 试验数据接口/],
  ],
};

const staleHomepageCopy = {
  'index.html': [
    ['Senior Engineer — Digital Tools & Instrumentation (R&D)', /Senior Engineer\s*[—-]\s*Digital Tools & Instrumentation\s*\(R&D\)/i],
    ['Postdoctoral Researcher — Mechanical Engineering', /Postdoctoral Researcher\s*[—-]\s*Mechanical Engineering/i],
    ['Gas-Turbine Performance & Diagnostics Researcher / Platform Developer', /Gas-Turbine Performance\s*&\s*Diagnostics Researcher\s*\/\s*Platform Developer/i],
    ['whole-engine design for gas turbines', /whole-engine design for gas turbines/i],
    ['Contributed performance, diagnostic and prognostic algorithms', /Contributed performance, diagnostic and prognostic algorithms/i],
  ],
  'zh/index.html': [
    ['高级工程师——数字工具与测量技术（研发）', /高级工程师\s*——\s*数字工具与测量技术（研发）/],
    ['机械工程博士后研究员', /机械工程博士后研究员/],
    ['燃气轮机性能与故障诊断研究员 / 平台开发工程师', /燃气轮机性能与故障诊断研究员\s*\/\s*平台开发工程师/],
    ['专注燃气轮机总体设计', /专注燃气轮机总体设计/],
  ],
};

for (const [page, patterns] of Object.entries(staleHomepageCopy)) {
  const html = (pageHtml.get(page) || '').replace(/&amp;/gi, '&');
  for (const [label, pattern] of patterns) {
    if (pattern.test(html)) errors.push(`${page} contains retired homepage copy: ${label}`);
  }

  const hero = sectionSlice(html, 'top', ['about']);
  const retiredPrimaryIdentity = page === 'index.html'
    ? 'Thermal Power & Propulsion Systems'
    : '热能动力与推进系统';
  if (includesNormalisedPhrase(normaliseVisibleText(hero), retiredPrimaryIdentity)) {
    errors.push(`${page} still uses ${retiredPrimaryIdentity} as a primary Hero identity`);
  }
}

for (const [page, patterns] of Object.entries(staleCvCopy)) {
  const html = (pageHtml.get(page) || '').replace(/&amp;/gi, '&');
  for (const [label, pattern] of patterns) {
    if (pattern.test(html)) errors.push(page + ' contains retired Public CV copy: ' + label);
  }

  const firstCapability = normaliseVisibleText(classElementHtml(html, 'cv-capability-card', 'article'));
  const retiredCapability = page === 'cv/index.html'
    ? 'Thermal power & propulsion systems'
    : '热能动力与推进系统';
  if (includesNormalisedPhrase(firstCapability, retiredCapability)) {
    errors.push(page + ' first Capability card still uses retired title: ' + retiredCapability);
  }
}

const pathwayRequirements = {
  'index.html': {
    ordered: ['acceptance criteria', 'Is the evidence fit for this decision?', 'Is the model supported by qualified evidence?', 'return to the relevant upstream stage'],
    outcome: ['uncertainty stated', 'monitored'],
  },
  'zh/index.html': {
    ordered: ['验收标准', '证据是否适用于这项决策', '模型是否得到合格证据的支持', '返回相应的上游阶段'],
    outcome: ['不确定性', '监测'],
  },
};

for (const [page, requirement] of Object.entries(pathwayRequirements)) {
  const html = pageHtml.get(page) || '';
  const framework = sectionSlice(html, 'framework', ['beyond']);
  const text = normaliseVisibleText(framework);
  requireOrderedText(page, text, requirement.ordered, 'the decision framework (question first, two independent checks, upstream return)');
  if (requirement.outcome.some((phrase) => !includesNormalisedPhrase(text, phrase))) {
    errors.push(`${page} decision framework must state that deployed results carry stated uncertainty and monitoring`);
  }
  if (/<ol\b/i.test(framework)) {
    errors.push(`${page} decision framework must state the two checks, not a step-by-step list`);
  }
}

const homepageStructure = {
  'index.html': {
    expertiseTitle: 'Gas-turbine engine performance',
    experienceOrder: ['AI Consultant for Engineering', 'Senior Engineer – R&D', 'Postdoctoral Researcher', 'Researcher', 'R&D Engineer'],
    researchHeadings: ['Selected publications', 'Patents and published applications'],
    contactCopy: ['Let’s solve a difficult engineering problem.', 'Chief Engineer, Principal Expert and senior R&D leadership opportunities'],
    languageRoute: '/zh/',
  },
  'zh/index.html': {
    expertiseTitle: '燃气轮机整机性能',
    experienceOrder: ['AI Consultant for Engineering', '高级工程师（研发）', '博士后研究员', '研究员', '研发工程师'],
    researchHeadings: ['精选论文', '专利与公开专利申请'],
    contactCopy: ['一起解决有挑战的工程问题。', '整机总工程师、首席专家及高级研发技术领导岗位'],
    languageRoute: '/',
  },
};

for (const name of ['1108', '1994', 'phone-1002']) {
  const picture = `assets/img/engineering/reheat-engine-${name}.webp`;
  const data = await readFile(path.join(root, picture)).catch(() => Buffer.alloc(0));
  if (!data.includes('刘杨 Yang Liu') || !data.includes('All rights reserved')) {
    errors.push(`${picture} has lost the copyright notice in its metadata`);
  }
}

for (const page of homePages) {
  const html = pageHtml.get(page) || '';
  const structure = homepageStructure[page];
  const sectionLabelCount = countClass(html, 'section-label');
  const hero = sectionSlice(html, 'top', ['about']);
  const expertise = sectionSlice(html, 'expertise', ['work']);
  const work = sectionSlice(html, 'work', ['experience']);
  const experience = sectionSlice(html, 'experience', ['research']);
  const research = sectionSlice(html, 'research', ['development', 'framework', 'beyond']);
  const framework = sectionSlice(html, 'framework', ['beyond']);
  const contact = sectionSlice(html, 'contact');
  const expertiseCards = [...expertise.matchAll(/<article\b(?=[^>]*\bclass=["'][^"']*\bexpertise-card\b[^"']*["'])[^>]*>[\s\S]*?<\/article>/gi)]
    .map((match) => match[0]);

  // The engine is not open source: its copyright line, its terms and the marks in its pictures have to stay.
  const engineCard = work.match(/<article\b[^>]*\bid=["']reheat-research["'][\s\S]*?<\/article>/i)?.[0] || '';
  if (!/©\s*2026–2027\s/.test(engineCard) || !/刘杨/.test(engineCard) || !/Yang Liu/.test(engineCard)
    || !/All rights reserved|保留所有权利/.test(engineCard)
    || !engineCard.includes('https://github.com/sgyliu8/sgyliu8/blob/main/LICENSE.md')) {
    errors.push(`${page} reheat engine must show its copyright line and link its terms of use`);
  }
  if (!/"copyrightNotice":\s*"© 2026–2027 刘杨 Yang Liu\. All rights reserved\."/.test(html)) {
    errors.push(`${page} structured data must carry the copyright notice of the reheat engine`);
  }

  if (sectionLabelCount !== 9) {
    errors.push(`${page} must expose exactly nine unnumbered main-section labels, including the engineering lab and framework`);
  }
  if (/\bcard-number\b/.test(html)) {
    errors.push(`${page} must not use decorative numbering in Expertise cards`);
  }
  if (expertiseCards.length !== 6) {
    errors.push(`${page} must retain exactly six Expertise cards`);
  }
  if (!expertiseCards[0] || !hasClass(expertiseCards[0], 'expertise-featured')
    || !includesNormalisedPhrase(normaliseVisibleText(expertiseCards[0]), structure.expertiseTitle)) {
    errors.push(`${page} first Expertise card must be the featured engine-performance capability`);
  }
  // Six questions, one shown at a time. Each leads to the matching view of the engine page, in the language of this page.
  const performance = expertiseCards[0] || '';
  const views = ['compare', 'grid', 'simulate', 'loading', 'diagnose', 'damage'];
  if ((performance.match(/<input type="radio" name="perf"/g) || []).length !== views.length || countClass(performance, 'perf-item') !== views.length
    || views.some((view) => !performance.includes(`/sgyliu8/#lang=${page.includes('zh') ? 'zh' : 'en'}&amp;of=${view}"`))) {
    errors.push(`${page} engine-performance card must offer its six questions and link each to the engine page`);
  }
  if (!/©\s*2026–2027\s/.test(performance) || !/All rights reserved|保留所有权利/.test(performance) || !performance.includes('https://github.com/sgyliu8/sgyliu8/blob/main/LICENSE.md')
    || !/not real engines or employer data|不是真实机型，也不含雇主数据/.test(performance)) {
    errors.push(`${page} engine-performance card must say what its numbers are and show its copyright line`);
  }
  if (countClass(expertise, 'leadership-band') !== 1 || countClass(expertise, 'leadership-strip') !== 0) {
    errors.push(`${page} Expertise must use one structured leadership band and no legacy leadership strip`);
  }
  const leadershipBand = classElementHtml(expertise, 'leadership-band', 'div');
  if ((leadershipBand.match(/<li\b/gi) || []).length !== 4) {
    errors.push(`${page} leadership band must contain exactly four scannable leadership capabilities`);
  }
  if (/class=["']section-index["'][^>]*>\s*0[1-7]\s*\//i.test(html)) {
    errors.push(`${page} still exposes numbered 01–07 main-section labels`);
  }
  if (countClass(hero, 'hero-strengths') !== 1) {
    errors.push(`${page} must contain exactly one .hero-strengths dual-strength card in the Hero`);
  }
  if (countClass(hero, 'strength-panel') !== 2) {
    errors.push(`${page} Hero dual-strength card must contain exactly two .strength-panel elements`);
  }
  if (countClass(work, 'work-org') !== 5) {
    errors.push(`${page} Selected Work must identify an organisation on all five project cards`);
  }
  if (countClass(experience, 'timeline-logo-slot') !== 4) {
    errors.push(`${page} Experience must use one fixed logo track for each of the four company groups`);
  }
  if (countClass(framework, 'gate-comparison') !== 1 || countClass(framework, 'approach-distinction') !== 0) {
    errors.push(`${page} Decision Framework must use the two-check comparison and no legacy distinction paragraph`);
  }
  if (/<span[^>]*>\s*0[1-4]\s*<\/span>/i.test(framework)) {
    errors.push(`${page} Decision Framework must not expose decorative step numbers`);
  }
  requireOrderedText(page, normaliseVisibleText(experience), structure.experienceOrder, 'equivalent Experience role order');
  if (countClass(research, 'research-group') !== 2) {
    errors.push(`${page} Research section must contain exactly two .research-group elements`);
  }
  requireOrderedText(page, normaliseVisibleText(research), structure.researchHeadings, 'Publications and Patents research groups');

  const researchIndex = html.search(/<section\b[^>]*\bid=["']research["']/i);
  const pathwayIndex = html.search(/\bclass=["'][^"']*\bdecision-framework\b/i);
  const beyondIndex = html.search(/<section\b[^>]*\bid=["']beyond["']/i);
  const journeyIndex = html.search(/\bclass=["'][^"']*\bjourney-section\b/i);
  if ([researchIndex, pathwayIndex, beyondIndex].some((index) => index === -1)
    || !(researchIndex < pathwayIndex && pathwayIndex < beyondIndex)) {
    errors.push(`${page} must place the engineering decision framework after Research and before Beyond Engineering`);
  }
  if (journeyIndex !== -1 && journeyIndex < researchIndex) {
    errors.push(`${page} must keep personal journey content after the professional Research evidence`);
  }
  for (const phrase of structure.contactCopy) {
    if (!includesNormalisedPhrase(normaliseVisibleText(contact), phrase)) {
      errors.push(`${page} Contact section is missing senior-role opportunity positioning: ${phrase}`);
    }
  }

  const languageSwitch = [...html.matchAll(/<a\b(?=[^>]*\bclass=["'][^"']*\blanguage-switch\b[^"']*["'])[^>]*>/gi)][0]?.[0] || '';
  if (attributeValue(languageSwitch, 'href') !== structure.languageRoute) {
    errors.push(`${page} language switch must route to ${structure.languageRoute}`);
  }
  if (hasClass(html, 'work-card-art') || hasClass(html, 'work-symbol')) {
    errors.push(`${page} must use real evidence assets instead of handcrafted work-card illustrations`);
  }
  if (hasClass(html, 'personal-story')) {
    errors.push(`${page} must keep personal-life imagery after the professional evidence sections`);
  }
  if (!/src=["']\/assets\/img\/logos\/avic\.png["']/i.test(html)) {
    errors.push(`${page} must use the official local AVIC PNG logo`);
  }
  if (!/src=["']\/assets\/img\/logos\/liverpool\.svg["']/i.test(html)) {
    errors.push(`${page} must reference the full University of Liverpool lockup`);
  }
  if (!/yang-cranfield-phd-graduation-\d+\.(?:webp|jpe?g)/i.test(html)) {
    errors.push(`${page} is missing the Cranfield graduation journey image`);
  }
  if (!/yang-manchester-model-aircraft-\d+\.(?:webp|jpe?g)/i.test(html)) {
    errors.push(`${page} is missing the Manchester model-aircraft journey image`);
  }
  for (const requiredImage of [
    'polimi-gear-test-bench-1469',
    'xag-p20-cfd-928',
    'xag-evtol-study-public-414',
    'xag-p20-propeller-3d',
    'yang-polimiride-family-2048',
    'tennis-racket-collection-1536',
  ]) {
    if (!html.includes(requiredImage)) errors.push(`${page} is missing required media placement: ${requiredImage}`);
  }
  if (!hasClass(html, 'journey-milestone') || !hasClass(html, 'beyond-gallery')) {
    errors.push(`${page} is missing the paper-aircraft milestone or Beyond the Lab gallery`);
  }

  const approvedEngineeringCopy = page === 'index.html'
    ? [
      'Propeller design, UAV aerodynamics and vibration control',
      'P20 propeller · original design',
      'RB211-524 variants powered Boeing 747 aircraft',
    ]
    : [
      '螺旋桨设计、无人机气动与振动控制',
      'P20 螺旋桨 · 原创设计',
      '其中 RB211-524 型曾为波音 747 提供动力',
    ];
  for (const phrase of approvedEngineeringCopy) {
    if (!includesNormalisedPhrase(normaliseVisibleText(html), phrase)) {
      errors.push(`${page} is missing approved bilingual propeller or RB211 copy: ${phrase}`);
    }
  }
  if (countClass(html, 'propeller-viewer') !== 1 || countClass(html, 'propeller-poster') !== 1) {
    errors.push(`${page} must contain one interactive P20 propeller viewer with one static fallback poster`);
  }
  if (!/data-model=["']\/assets\/models\/xag-p20-propeller\.p3d["']/i.test(html)) {
    errors.push(`${page} must load the validated local P20 propeller mesh`);
  }
  const propellerControls = [...html.matchAll(/<div\b(?=[^>]*\bclass=["'][^"']*\bpropeller-controls\b[^"']*["'])[^>]*>/gi)][0]?.[0] || '';
  if (attributeValue(propellerControls, 'role') !== 'group' || !attributeValue(propellerControls, 'aria-label')) {
    errors.push(`${page} propeller controls must expose an accessible labelled group`);
  }
}

// Second Light: a visible homepage entrance and a complete, bounded photograph set.
const secondLightRoutes = { 'index.html': '/lab/second-light/', 'zh/index.html': '/lab/second-light/?lang=zh' };
for (const [page, route] of Object.entries(secondLightRoutes)) {
  const html = pageHtml.get(page) || '';
  const linksTo = (fragment) => [...fragment.matchAll(/href=["']([^"']+)["']/gi)].some((match) => match[1] === route);
  const navigation = html.match(/<nav class=["']primary-nav["'][\s\S]*?<\/nav>/i)?.[0] || '';
  const heroIndex = html.search(/<section\b[^>]*\bid=["']top["']/i);
  const bandIndex = html.search(/<section\b[^>]*\bid=["']second-light["']/i);
  const aboutIndex = html.search(/<section\b[^>]*\bid=["']about["']/i);
  const band = sectionSlice(html, 'second-light', ['about']);
  if (!linksTo(navigation)) errors.push(`${page} navigation must link to Second Light (${route})`);
  if (bandIndex === -1 || !(heroIndex < bandIndex && bandIndex < aboutIndex) || !hasClass(band, 'sl-band') || !linksTo(band)) {
    errors.push(`${page} must show the Second Light band, linking to ${route}, between the Hero and Profile`);
  }
  if (!/src=["']\/assets\/js\/second-light-teaser\.js/i.test(html)) errors.push(`${page} must load the Second Light teaser script`);
}

try {
  const lab = path.join(root, 'lab/second-light');
  const { lights, parts } = JSON.parse(await readFile(path.join(lab, 'parts/parts.json'), 'utf8'));
  const flawed = (parts || []).filter((part) => part.mask);
  if (lights !== 10 || !Array.isArray(parts) || parts.length < 6 || flawed.length < 5 || flawed.length === parts.length) {
    errors.push('Second Light needs at least six parts (five or more flawed, at least one clean) under ten lights');
  }
  let bytes = 0;
  for (const part of parts || []) {
    const names = [...Array.from({ length: 10 }, (_, i) => `${i + 1}.webp`), 'thumb.webp', ...(part.mask ? ['mask.png'] : [])];
    for (const name of names) {
      try {
        bytes += (await stat(path.join(lab, 'parts', part.id, name))).size;
      } catch {
        errors.push(`Second Light part ${part.id} is missing ${name}`);
      }
    }
    if (part.mask && !(part.best >= 1 && part.best <= 10 && part.worst >= 1 && part.worst <= 10 && part.visibility?.length === 10)) {
      errors.push(`Second Light part ${part.id} needs best and worst lights and ten visibility scores`);
    }
  }
  if (bytes > 6_000_000) errors.push('Second Light part photographs must stay below 6 MB in total');
  for (let i = 1; i <= 10; i += 1) {
    try { await access(path.join(lab, 'teaser', `${i}.webp`)); } catch { errors.push(`Second Light teaser is missing ${i}.webp`); }
  }
} catch (error) {
  errors.push(`Unable to verify Second Light parts: ${error.message}`);
}

try {
  const liverpoolLogo = await readFile(path.join(root, 'assets/img/logos/liverpool.svg'), 'utf8');
  const viewBox = liverpoolLogo.match(/\bviewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
  if (!viewBox || Number(viewBox[1]) / Number(viewBox[2]) < 3) {
    errors.push('assets/img/logos/liverpool.svg must contain the full horizontal University of Liverpool lockup, not a crest-only mark');
  }
} catch {
  // The required-file check above reports the missing asset.
}

const chineseCv = await readFile(path.join(root, 'zh/cv/index.html'), 'utf8');
if (/>\s*Vibration damping component for a drone and drone with the same\s*</i.test(chineseCv)) {
  errors.push('zh/cv/index.html contains the untranslated UAV patent title');
}
if (/<a\s+class=["']brand["']\s+href=["']\/["']/i.test(chineseCv)) {
  errors.push('zh/cv/index.html brand must return to the Chinese homepage');
}
if (/<a\s+href=["']\/["']>个人主页<\/a>/i.test(chineseCv)) {
  errors.push('zh/cv/index.html contact link must return to the Chinese homepage');
}

// Downloadable CV PDFs: rendered from the CV pages by scripts/build-cv-pdf.mjs and kept in step with them.
try {
  const cvPdfManifest = JSON.parse(await readFile(path.resolve('scripts/cv-pdf-manifest.json'), 'utf8'));
  for (const page of ['cv/index.html', 'zh/cv/index.html']) {
    const entry = cvPdfManifest.documents.find((candidate) => candidate.page === page);
    if (!entry) {
      errors.push(`scripts/cv-pdf-manifest.json has no PDF for ${page}`);
      continue;
    }
    const pdf = await readFile(path.join(root, entry.pdf));
    if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-' || createHash('sha256').update(pdf).digest('hex') !== entry.pdfSha256) {
      errors.push(`${entry.pdf} does not match scripts/cv-pdf-manifest.json; run node scripts/build-cv-pdf.mjs`);
    }
    if (pdf.length > 1_500_000) {
      errors.push(`${entry.pdf} is ${Math.round(pdf.length / 1024)} KB; keep the CV PDF under 1.5 MB`);
    }
    if (/\/Subtype\s*\/Type3/.test(pdf.toString('latin1'))) {
      errors.push(`${entry.pdf} contains Type 3 fonts; rebuild with node scripts/build-cv-pdf.mjs`);
    }
    if (/127\.0\.0\.1|localhost/.test(pdf.toString('latin1'))) {
      errors.push(`${entry.pdf} links to a local build server; rebuild with node scripts/build-cv-pdf.mjs`);
    }
    if (await cvPdfSourceHash(page) !== entry.sourceSha256) {
      errors.push(`${entry.pdf} is older than ${page} or assets/css/cv.css; run node scripts/build-cv-pdf.mjs`);
    }
    const html = pageHtml.get(page) || '';
    const link = [...html.matchAll(/<a\b[^>]*\bdownload=["'][^"']+\.pdf["'][^>]*>/gi)].map((match) => match[0]);
    if (link.length !== 1 || attributeValue(link[0], 'href') !== `/${entry.pdf}`) {
      errors.push(`${page} must offer exactly one download link to /${entry.pdf}`);
    }
  }
} catch (error) {
  errors.push(`Unable to verify the downloadable CV PDFs: ${error.message}`);
}

if (errors.length) {
  console.error(`Site validation failed with ${errors.length} issue(s):`);
  errors.forEach((error) => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Site validation passed: ${htmlFiles.length} HTML files, ${files.length} public files, 0 broken internal references.`);
