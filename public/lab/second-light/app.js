import { relighter } from './relight.js'
import { surface } from './surface.js'

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const zh = params.get('lang') === 'zh'
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const SIZE = 768
const ROUNDS = 6
const BEST_KEY = 'second-light-best'
const embed = document.documentElement.dataset.embed // set by embed.js

const TEXT = {
  en: {
    docTitle: 'Second Light | Yang Liu',
    docDesc: 'Some flaws only show under the right light. Move the light across real photographs of metal parts and find the flaw.',
    light: v => `Light ${v}`,
    round: (i, n) => `Part ${i} of ${n}`,
    rules: ['Drag to move the light', 'Tap the flaw', 'No flaw? Call it clean'],
    start: 'Play six parts',
    best: n => `Your best: ${n} of 600`,
    miss: 'Not there',
    found: 'Found it',
    foundIn: s => `in ${s} s`,
    wrongTaps: n => (n === 1 ? '1 wrong tap' : `${n} wrong taps`),
    missed: 'Here it was',
    notClean: 'Not clean. Here it was',
    cleanRight: 'Right, this part is clean',
    cleanGave: 'This part was clean',
    clearest: (b, w) => `Clearest under light ${b}. Almost invisible under light ${w}.`,
    glints: 'Bright glints along the edges are reflections, not flaws.',
    next: 'Next part',
    results: 'See results',
    total: 'Your score',
    outOf: 'of 600',
    flawsFound: (n, m) => `Flaws found: ${n} of ${m}`,
    cleanCalled: (n, m) => `Clean parts called: ${n} of ${m}`,
    review: (k, p) => `${k}, ${p} points. Open in Explore`,
    newBest: 'New personal best',
    again: 'Play again',
    kinds: { scratch: 'Scratch', damage: 'Damage', both: 'Scratch and damage', clean: 'Clean' },
    partLabel: (i, k) => `Part ${i}: ${k}`,
    noFlaw: 'No flaw is annotated on this part. Move the light anyway: the edges glint, the surface stays clean.',
    loadError: 'The photographs did not load. Check your connection and reload the page.',
    reload: 'Reload',
    from: l => `From light ${l}`,
    fromFour: 'From lights 5, 1, 3 and 7',
    flawError: e => `flaw error ${e} of 255`,
    alarms: { line: 'Detector with four photos: v2 missed it, v3 located it.', scratch: 'Detector with four photos: both versions missed it.', chip: 'Detector with four photos: both versions located it.' },
    unavailable: 'Image unavailable. Choose again.',
    pause: 'Pause the light',
    resume: 'Move the light',
    plus: n => `+${n}`,
    won: n => `+${n} points`,
    sentence: (...parts) => parts.map(s => s.replace(/\.$/, '') + '.').join(' ')
  },
  zh: {
    docTitle: '第二束光 | 刘杨',
    docDesc: '有些缺陷只在合适的光下才会显形。在真实的金属零件照片上移动光源，把缺陷找出来。',
    light: v => `光源 ${v}`,
    round: (i, n) => `第 ${i} / ${n} 件`,
    rules: ['拖动，移动光源', '点出缺陷', '没有缺陷？判为无缺陷'],
    start: '开始（共 6 件）',
    best: n => `个人最佳：${n} / 600`,
    miss: '不在这里',
    found: '找到了',
    foundIn: s => `用时 ${s} 秒`,
    wrongTaps: n => `误点 ${n} 次`,
    missed: '缺陷在这里',
    notClean: '并非无缺陷，它在这里',
    cleanRight: '判断正确，这件没有缺陷',
    cleanGave: '这件其实没有缺陷',
    clearest: (b, w) => `在光源 ${b} 下最清楚，在光源 ${w} 下几乎看不见。`,
    glints: '边缘的亮光是反光，不是缺陷。',
    next: '下一件',
    results: '查看成绩',
    total: '你的得分',
    outOf: '满分 600',
    flawsFound: (n, m) => `找到缺陷：${n} / ${m} 件`,
    cleanCalled: (n, m) => `判对无缺陷：${n} / ${m} 件`,
    review: (k, p) => `${k}，${p} 分。在浏览模式中查看`,
    newBest: '刷新个人最佳',
    again: '再玩一次',
    kinds: { scratch: '划痕', damage: '损伤', both: '划痕与损伤', clean: '无缺陷' },
    partLabel: (i, k) => `零件 ${i}：${k}`,
    noFlaw: '数据集中这件零件没有标注缺陷。移动光源看看：边缘会反光，表面依然干净。',
    loadError: '照片未能载入。请检查网络后刷新页面。',
    reload: '刷新页面',
    from: l => `输入灯位 ${l}`,
    fromFour: '输入灯位 5、1、3、7',
    flawError: e => `缺陷区误差 ${e} / 255`,
    alarms: { line: '四张实拍定位：v2 漏报，v3 找准。', scratch: '四张实拍定位：两个版本都漏报。', chip: '四张实拍定位：两个版本都找准。' },
    unavailable: '图片未能加载，请再选一次。',
    pause: '暂停光源',
    resume: '继续转动',
    plus: n => `+${n}`,
    won: n => `+${n} 分`,
    sentence: (...parts) => parts.map(s => s.replace(/。$/, '') + '。').join('')
  }
}

const STATIC_ZH = {
  skip: '跳到游戏', homeAria: '刘杨博士，CEng——首页', brand: '刘杨博士', navAria: '页面导航',
  playLink: '挑战', howLink: '原理', aiLink: '模型', portfolio: '作品集',
  title: '第二束光', lead: '有些缺陷只在合适的光下才会显形。移动光源，把它们找出来。', gameAria: '游戏',
  modeAria: '模式', play: '挑战', explore: '浏览', quit: '退出本局', showFlaw: '标出缺陷', magnifier: '放大镜',
  pointsUnit: '分', worthLabel: '可得',
  stageAria: '金属零件照片。点击缺陷所在位置。', loading: '正在载入照片…', lightAria: '光源',
  clean: '无缺陷', giveUp: '看答案', pickPart: '选择零件',
  keys: '键盘：方向键移动标记，回车确认，[ 和 ] 调节光源，C 判定无缺陷，M 开关放大镜。',
  fallback: '当前浏览器无法在线性光空间中混合照片，光源之间改为简单渐变。',
  playMore: '玩法与计分',
  play4: '5 秒内找到得 100 分，之后每秒少 2 分，最低 50 分。每次误点扣 15 分，答对至少得 20 分，点“看答案”得 0 分。',
  play5: '每局 6 件，其中 1 到 2 件无缺陷。',
  play3: '在触屏上长按即可放大。',
  play9: '每次作答后，光源轨上方的竖条估计缺陷在各灯位下有多醒目。',
  play8: '答案是数据集作者标注的缺陷轮廓。点在轮廓上或紧挨着轮廓都算找到。',
  howTitle: '原理',
  howLead: '检验员会移动灯光，因为光照不对时，缺陷可能完全看不见。相机也一样。',
  how1t: '真实照片', how1: '同一视角，十种照明。照片来自 M²AD，一个带缺陷标注的公开数据集。',
  how2t: '光可以叠加', how2: '两种照明之间，页面按真实光线的叠加方式在线性光空间中混合照片。中间位置是近似结果。',
  how3t: '为什么要移动光源', how3: '划痕是一道细小的沟槽，只有槽壁接住或挡住光线时才会显现。',
  opticsMore: '光学原理详解',
  optics1t: '为什么要在线性光空间中混合。', optics1: '图像文件按一条曲线存储亮度。只有先还原这条曲线，光才能直接相加。所以页面先把两张照片换算成线性数值，混合后再换算回来。直接混合存储值，中间位置会偏暗。',
  optics2t: '沟槽怎样改变光线。', optics2: '光线横穿划痕时，一侧槽壁被照亮，另一侧落入阴影，划痕就很明显。光线顺着划痕照射时，两侧槽壁亮度相近，划痕可能消失。',
  optics3t: '反光不是缺陷。', optics3: '抛光的边缘像一面面小镜子。灯、边缘和相机排成一线时就会闪亮，完好的零件也一样。',
  carveTitle: '刻一道你自己的划痕', carveLead: '在模拟金属板上画一道划痕，看它随光源绕行而浮现、隐去。',
  angle: '光源方向', pause: '暂停光源', clearPlate: '清空金属板', examplePlate: '显示示例', carveNote: '这是模拟，不是照片。',
  plateAria: '模拟金属板。拖动即可刻出划痕。',
  aiTitle: '换光后，缺陷还在吗？', aiLead: '在每种光照下都拍一遍很慢。我的网络预测零件在未提供的光照下的照片。缺陷还在吗？',
  aiHow: '把分界线拖过缺陷：左边实拍，右边预测。灯位 8 的崩边上，v3 比 v2 差。',
  feature: '选择缺陷', chip: '崩边', line: '划痕 A', hairline: '划痕 B', target: '目标灯位',
  tagReal: '实拍', tagGuess: '预测', compareAria: '拖动以对比实拍与预测',
  budget: '输入张数与模型', one: 'v2 单张', single: 'v3 单张', four: 'v2 四张',
  fact1t: '只用一张照片预测时，缺陷区的误差', fact1aria: 'v2：31.90。v3：10.41。',
  fact1: '与实拍的平均 RGB 差，范围 0 至 255。越低越好。',
  fact2t: '用四张实拍找准的金属缺陷', fact2aria: 'v2 找准 15 件中的 9 件。v3 找准 15 件中的 15 件。',
  fact2: '由独立的定位网络完成。17 件完好零件中的误报从 2 件降到 1 件。',
  blindResult: '还不是通用的检测器。在新的塑料零件上，它只找准了 20 件中的 7 件，细划痕只找准 7 件中的 2 件。',
  numbersMore: '这些数字的含义',
  num1: '误差是预测与实拍在数据集缺陷轮廓内的平均绝对 RGB 差（0–255），对 15 件金属 Holder 零件、9 个隐藏灯位取平均。“找准”指定位网络发出报警，且最高分点落在轮廓内；“误报”指在完好零件上报警。',
  num3: 'Holder 零件是复测，不是全新的盲测：v2 也在同一批零件上评过分。新的塑料零件在报警规则锁定后才开封。',
  num5: '划痕 A 来自复测集。划痕 B 和崩边未参与训练和计分。',
  num6: '样本量很小。15 件全部找准，真实找准率仍可能只有 80% 左右。',
  since0: '之后的两个检测器版本没有通过测试前锁定的发布检查，公开的仍是 v3。',
  modelLink: '模型卡与完整评估',
  credit1: '照片：', credit2: '（Holder 零件，', paper: '论文', credit3: '），依据', licence: 'Apache 2.0 许可', credit4: '使用；为本页做了裁剪和曝光调整。',
  homeFoot: '刘杨的工程作品集'
}

const tx = zh ? TEXT.zh : TEXT.en

function applyLanguage() {
  if (!zh) return
  document.documentElement.lang = 'zh-CN'
  document.title = tx.docTitle
  document.querySelector('meta[name=description]').content = tx.docDesc
  document.querySelectorAll('[data-i18n]').forEach(el => { if (STATIC_ZH[el.dataset.i18n]) el.textContent = STATIC_ZH[el.dataset.i18n] })
  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    const v = STATIC_ZH[el.dataset.i18nAria]
    if (v) { el.setAttribute('aria-label', v); if (el.title) el.title = v }
  })
  document.querySelectorAll('[data-i18n-alt]').forEach(el => { el.alt = STATIC_ZH[el.dataset.i18nAlt] })
  for (const id of ['home', 'homeCta', 'homeFoot']) $(id).href = '/zh/'
  const lang = $('lang')
  lang.href = './'
  lang.hreflang = 'en-GB'
  lang.setAttribute('aria-label', '切换至英文（English）')
  lang.innerHTML = '<span lang="en-GB">EN</span>'
  const menu = $('menuToggle')
  menu.dataset.openLabel = '打开导航'
  menu.dataset.closeLabel = '关闭导航'
  menu.querySelector('.sr-only').textContent = '打开导航'
}
applyLanguage()

// Inside another site's frame, links open in a new tab and the page's own profile links are left out.
if (embed) {
  document.querySelectorAll('a[href*="huggingface.co/sgyliu8"]').forEach(a => a.closest('p').remove())
  document.querySelector('a[href="LICENSE-M2AD.txt"]').href = 'https://www.apache.org/licenses/LICENSE-2.0'
  document.querySelectorAll('a[href]').forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer' })
}

// ---------- data ----------
const img = src => new Promise((resolve, reject) => {
  const im = new Image()
  im.decoding = 'async'
  im.onload = () => resolve(im)
  im.onerror = () => reject(new Error(src))
  im.src = src
})

async function maskOf(id) {
  const im = await img(`parts/${id}/mask.png`)
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(im, 0, 0, SIZE, SIZE)
  const d = g.getImageData(0, 0, SIZE, SIZE).data
  const m = new Uint8Array(SIZE * SIZE)
  for (let i = 0; i < m.length; i++) m[i] = d[4 * i] > 127 ? 1 : 0
  return m
}

const cache = new Map()
function loadPart(p) {
  if (!cache.has(p.id)) {
    const jobs = Array.from({ length: 10 }, (_, i) => img(`parts/${p.id}/${i + 1}.webp`))
    if (p.mask) jobs.push(maskOf(p.id))
    const job = Promise.all(jobs).then(r => ({ images: r.slice(0, 10), mask: p.mask ? r[10] : null, outline: null }))
    job.catch(() => cache.delete(p.id))
    cache.set(p.id, job)
    while (cache.size > 4) cache.delete(cache.keys().next().value)
  }
  return cache.get(p.id)
}

function dilate(m, r) {
  const N = SIZE, a = new Uint8Array(N * N), b = new Uint8Array(N * N)
  for (let y = 0; y < N; y++) {
    let run = 0
    const row = y * N
    for (let x = -r; x < N; x++) {
      if (x + r < N && m[row + x + r]) run++
      if (x - r - 1 >= 0 && m[row + x - r - 1]) run--
      if (x >= 0) a[row + x] = run > 0 ? 1 : 0
    }
  }
  for (let x = 0; x < N; x++) {
    let run = 0
    for (let y = -r; y < N; y++) {
      if (y + r < N && a[(y + r) * N + x]) run++
      if (y - r - 1 >= 0 && a[(y - r - 1) * N + x]) run--
      if (y >= 0) b[y * N + x] = run > 0 ? 1 : 0
    }
  }
  return b
}

function outlineOf(data) {
  if (data.outline) return data.outline
  const outer = dilate(data.mask, 6), inner = dilate(data.mask, 3)
  const im = new ImageData(SIZE, SIZE)
  for (let i = 0; i < outer.length; i++) {
    if (!outer[i]) continue
    const ring = !inner[i]
    im.data[4 * i] = 255; im.data[4 * i + 1] = 196; im.data[4 * i + 2] = 92
    im.data[4 * i + 3] = ring ? 255 : 64
  }
  return (data.outline = im)
}

function hit(mask, x, y, r) {
  const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(SIZE - 1, Math.ceil(x + r))
  const y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(SIZE - 1, Math.ceil(y + r))
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    if (mask[j * SIZE + i] && (i - x) ** 2 + (j - y) ** 2 <= r * r) return true
  }
  return false
}

// ---------- elements and state ----------
const stage = $('stage'), outlineCanvas = $('outline'), og = outlineCanvas.getContext('2d')
const R = relighter($('photo'), params.get('gl') !== '0')
if (R.kind !== 'webgl2') $('fallback').hidden = false

let parts = []
let mode = 'intro'          // intro | play | reveal | summary | explore
let light = 5
let current = null          // { part, data }
let loupeOn = matchMedia('(hover: hover) and (pointer: fine)').matches
let loupe = null
let game = null
let attract = 0
let dirty = true
let kbd = { on: false, x: SIZE / 2, y: SIZE / 2 }

const fmt = v => { const r = Math.round(v * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1) }

// Lamp rail: ten stops, one per photographed lighting setup. The two stops being mixed
// light up in proportion to their linear-light weights.
const stops = Array.from({ length: 10 }, (_, i) => {
  const li = el('li')
  li.style.setProperty('--i', i + 1)
  li.append(el('span', '', String(i + 1)))
  return li
})
$('stops').append(...stops)

function setLight(v) {
  light = Math.max(1, Math.min(10, v))
  const dial = $('dial')
  dial.style.setProperty('--x', ((light - 1) / 9) * 100 + '%')
  stops.forEach((s, i) => {
    s.style.setProperty('--w', Math.max(0, 1 - Math.abs(light - (i + 1))).toFixed(3))
    s.classList.toggle('is-near', Math.round(light) === i + 1)
  })
  dial.setAttribute('aria-valuenow', fmt(light))
  dial.setAttribute('aria-valuetext', tx.light(fmt(light)))
  $('lightRead').textContent = $('pill').textContent = tx.light(fmt(light))
  dirty = true
}

// After a reveal and in Explore, the stops grow into the local-contrast profile behind
// "clearest" and "almost invisible". Hidden while a round is being played.
function setProfile(part) {
  const v = part?.mask ? part.visibility.map(x => Math.max(0, x)) : null
  const top = v ? Math.max(...v) || 1 : 1
  stops.forEach((s, i) => {
    s.style.setProperty('--h', v ? (0.12 + 0.88 * v[i] / top).toFixed(3) : 0)
    s.classList.toggle('is-best', !!v && part.best === i + 1)
  })
}

function frame() {
  if (attract && mode === 'intro') {
    const t = (performance.now() - attract) / 1000
    setLight(5.5 - 4.5 * Math.cos((t * 2 * Math.PI) / 11))
  }
  if (game && mode === 'play') {
    const s = game.t0 ? Math.floor((performance.now() - game.t0) / 1000) : 0
    if (s !== game.shown) { game.shown = s; showWorth() }
  }
  if (dirty && current) { R.draw(light, loupe); dirty = false }
  requestAnimationFrame(frame)
}

let tweenId = 0
function tween(to, ms = 900) {
  const id = ++tweenId
  if (reduce.matches) { setLight(to); return Promise.resolve() }
  const from = light, t0 = performance.now()
  return new Promise(done => {
    const step = now => {
      if (id !== tweenId) return done()
      const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2
      setLight(from + (to - from) * e)
      k < 1 ? requestAnimationFrame(step) : done()
    }
    requestAnimationFrame(step)
  })
}

let showSeq = 0
async function show(part) {
  const seq = ++showSeq
  const swap = !!current && current.part !== part && !reduce.matches
  $('spinner').hidden = false
  const data = await loadPart(part)
  if (seq !== showSeq) return null // a later request (e.g. another thumbnail) won
  $('spinner').hidden = true
  if (swap) {
    stage.classList.add('is-swapping')
    await new Promise(done => setTimeout(done, 170))
    if (seq !== showSeq) return null
  }
  requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('is-swapping')))
  R.load(data.images)
  current = { part, data }
  og.clearRect(0, 0, SIZE, SIZE)
  stage.classList.remove('show-outline')
  $('marks').replaceChildren()
  dirty = true
  return data
}

function showOutline(on) {
  og.clearRect(0, 0, SIZE, SIZE)
  if (on && current?.data.mask) og.putImageData(outlineOf(current.data), 0, 0)
  stage.classList.toggle('show-outline', !!on)
}

function toast(text, x, y) {
  const t = $('toast')
  t.textContent = text
  // Keep the label inside the frame: clamp sideways by its own width, and drop it below taps near the top.
  const W = stage.clientWidth, half = t.offsetWidth / 2 + 8
  t.style.left = Math.min(W - half, Math.max(half, (x / SIZE) * W)) + 'px'
  t.style.top = (y / SIZE) * 100 + '%'
  t.classList.toggle('is-below', y / SIZE < 0.14)
  t.classList.remove('is-on')
  void t.offsetWidth
  t.classList.add('is-on')
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => t.classList.remove('is-on'), 1100)
}

function addMark(kind, x, y) {
  const m = document.createElement('span')
  m.className = 'mark mark-' + kind
  m.style.left = (x / SIZE) * 100 + '%'
  m.style.top = (y / SIZE) * 100 + '%'
  $('marks').append(m)
  if (kind === 'miss') setTimeout(() => m.remove(), 900)
}

function card(nodes, focusSel) {
  const c = $('card')
  c.replaceChildren(...nodes)
  c.hidden = false
  c.classList.remove('is-in')
  void c.offsetWidth
  c.classList.add('is-in')
  if (focusSel) c.querySelector(focusSel)?.focus({ preventScroll: true })
}
function hideCard() { $('card').hidden = true }

function el(tag, cls, text) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}
function button(cls, text, onclick) {
  const b = el('button', cls, text)
  b.type = 'button'
  b.onclick = onclick
  return b
}

// Numbers roll to their new value instead of jumping.
function countUp(node, to, { from = Number(node.dataset.n) || 0, ms = 650, format = String } = {}) {
  node.dataset.n = to
  if (reduce.matches || from === to) { node.textContent = format(to); return }
  const t0 = performance.now()
  const step = now => {
    if (Number(node.dataset.n) !== to) return
    const k = Math.min(1, (now - t0) / ms)
    node.textContent = format(Math.round(from + (to - from) * (1 - (1 - k) ** 3)))
    if (k < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

// Segmented controls: one pill slides to the pressed button.
function syncSeg(group) {
  const on = group.querySelector('button[aria-pressed="true"]')
  if (!on || !group.offsetParent) return
  group.style.setProperty('--seg-x', on.offsetLeft + 'px')
  group.style.setProperty('--seg-w', on.offsetWidth + 'px')
  group.classList.add('has-seg')
}
const syncAllSegs = () => document.querySelectorAll('.modes').forEach(syncSeg)

function burst(cls, text, x, y) {
  const f = el('p', cls, text)
  f.style.left = (x / SIZE) * 100 + '%'
  f.style.top = (y / SIZE) * 100 + '%'
  $('marks').append(f)
  setTimeout(() => f.remove(), 1300)
}

function shake() {
  if (reduce.matches) return
  stage.classList.remove('is-shake')
  void stage.offsetWidth
  stage.classList.add('is-shake')
}

function readBest() { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
function writeBest(n) { try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* private mode */ } }

// ---------- modes ----------
function setMode(m) {
  mode = m
  const inGame = m === 'play' || m === 'reveal'
  $('modes').hidden = inGame
  $('hudGame').hidden = !inGame
  $('hudExplore').hidden = m !== 'explore'
  $('actions').hidden = m !== 'play'
  $('strip').hidden = m !== 'explore'
  stage.dataset.mode = m
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === (m === 'explore' ? 'explore' : 'play'))))
  syncSeg($('modes'))
  if (m !== 'intro') attract = 0
  if (m !== 'reveal' && m !== 'explore') setProfile(null)
  setLoupe(null)
}

function setBusy(on) {
  $('cleanBtn').disabled = $('giveBtn').disabled = on
}

// The worth meter drains as the seconds pass and drops sharply on a wrong tap.
function showWorth(cut) {
  const s = game.t0 ? (performance.now() - game.t0) / 1000 : 0
  const w = points(Math.floor(s), game.wrong), meter = $('clock')
  meter.style.visibility = ''
  meter.classList.toggle('is-reset', w > (showWorth.last || 0))
  showWorth.last = w
  $('worthFill').style.setProperty('--k', w / 100)
  $('worthNum').textContent = w
  if (cut) { meter.classList.remove('is-cut'); void meter.offsetWidth; meter.classList.add('is-cut') }
}

const STEP_ICONS = [
  '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/>',
  '<circle cx="12" cy="12" r="9"/><path d="m8 12.4 2.8 2.8L16.2 9.8"/>'
]

async function intro() {
  if (!parts.length) return
  setMode('intro')
  game = null
  $('caption').textContent = ''
  const best = readBest()
  const list = el('ul', 'steps')
  tx.rules.forEach((r, i) => {
    const li = el('li')
    li.style.setProperty('--i', i)
    li.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${STEP_ICONS[i]}</svg>`
    li.append(el('span', '', r))
    list.append(li)
  })
  const nodes = [list]
  const row = el('div', 'card-actions')
  row.append(button('btn btn-primary', tx.start, startGame))
  nodes.push(row)
  if (best) nodes.push(el('p', 'card-note', tx.best(best)))
  card(nodes, null)
  const teaser = parts.find(p => p.id === '03') || parts[0]
  try { await show(teaser) } catch { return failed() }
  if (mode !== 'intro') return
  if (reduce.matches) setLight(5)
  else attract = performance.now()
}

function buildRounds() {
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const flawed = shuffle(parts.filter(p => p.mask)), clean = shuffle(parts.filter(p => !p.mask))
  const nClean = Math.random() < 0.5 ? 1 : 2
  const picked = flawed.slice(0, ROUNDS - nClean).sort((a, b) => Math.max(...b.visibility) - Math.max(...a.visibility))
  for (const c of clean.slice(0, nClean)) picked.splice(1 + Math.floor(Math.random() * picked.length), 0, c)
  return picked
}

function startGame() {
  game = { rounds: buildRounds(), i: -1, score: 0, results: [], t0: 0, wrong: 0, shown: -1 }
  $('scoreNum').dataset.n = 0
  $('scoreNum').textContent = '0'
  hideCard()
  // Bring the photo, the rail and the buttons into view together, just under the header.
  const top = document.querySelector('.app').getBoundingClientRect().top - (embed ? 16 : 64)
  if (Math.abs(top) > 8) scrollTo({ top: top + scrollY, behavior: reduce.matches ? 'auto' : 'smooth' })
  nextRound()
}

async function nextRound() {
  game.i++
  game.t0 = 0
  if (game.i >= game.rounds.length) return summary()
  const part = game.rounds[game.i]
  setMode('play')
  hideCard()
  $('caption').textContent = ''
  game.wrong = 0
  renderHud()
  showWorth()
  setBusy(true)
  setLight(typeof part.start === 'number' ? part.start : 5)
  try { if (!(await show(part)) || mode !== 'play' || !game) return } catch { return failed() }
  const next = game.rounds[game.i + 1]
  if (next) loadPart(next).catch(() => {})
  game.t0 = performance.now()
  game.shown = -1
  setBusy(false)
  stage.focus({ preventScroll: true })
}

function renderHud(pop) {
  const dots = $('dots')
  dots.replaceChildren(...game.rounds.map((_, i) => {
    const r = game.results[i]
    const d = el('li', r ? (r.points > 0 ? 'dot is-win' : 'dot is-loss') : i === game.i ? 'dot is-now' : 'dot')
    if (i === pop) d.classList.add('is-pop')
    return d
  }))
  $('round').textContent = tx.round(game.i + 1, game.rounds.length)
  countUp($('scoreNum'), game.score)
}

function points(sec, wrong) {
  const base = sec <= 5 ? 100 : Math.max(50, 100 - (sec - 5) * 2)
  return Math.max(20, Math.round(base - 15 * wrong))
}

function mark(x, y, radius) {
  if (mode !== 'play' || !game.t0) return
  const { data } = current
  if (data.mask && hit(data.mask, x, y, radius)) {
    addMark('hit', x, y)
    game.hitAt = { x, y }
    return reveal('found')
  }
  const sec = Math.floor((performance.now() - game.t0) / 1000), before = points(sec, game.wrong)
  game.wrong++
  const cost = before - points(sec, game.wrong)
  addMark('miss', x, y)
  toast(cost ? `${tx.miss} \u2212${cost}` : tx.miss, x, y)
  shake()
  showWorth(true)
}

async function reveal(outcome) {
  const { part } = current
  const sec = (performance.now() - game.t0) / 1000
  const win = outcome === 'found' || outcome === 'clean-right'
  const pts = win ? points(sec, game.wrong) : 0
  game.score += pts
  game.results[game.i] = { part, points: pts, outcome }
  setMode('reveal')
  renderHud(game.i)
  $('clock').style.visibility = 'hidden'
  setLoupe(null)
  if (outcome === 'found' && game.hitAt) burst('float', tx.plus(pts), game.hitAt.x, game.hitAt.y)
  game.hitAt = null
  const head = {
    found: tx.found, 'gave-up': part.mask ? tx.missed : tx.cleanGave,
    'clean-wrong': tx.notClean, 'clean-right': tx.cleanRight
  }[outcome]
  const won = el('p', 'card-points is-win')
  const nodes = win ? [won] : []
  nodes.push(el('h2', 'card-title', head))
  if (outcome === 'found') {
    const bits = [tx.foundIn(sec.toFixed(1))]
    if (game.wrong) bits.push(tx.wrongTaps(game.wrong))
    nodes.push(el('p', 'card-note', bits.join(zh ? '，' : ', ')))
  }
  const last = game.i === game.rounds.length - 1
  const row = el('div', 'card-actions')
  row.append(button('btn btn-primary', last ? tx.results : tx.next, nextRound))
  nodes.push(row)
  card(nodes, '.btn-primary')
  if (win) countUp(won, pts, { from: 0, format: tx.won })
  if (part.mask) {
    showOutline(true)
    setProfile(part)
    $('caption').textContent = tx.sentence(tx.kinds[part.kind], tx.clearest(part.best, part.worst))
    await tween(part.best)
  } else {
    $('caption').textContent = tx.glints
  }
}

function summary() {
  setMode('summary')
  game.t0 = 0
  const best = readBest(), score = game.score
  const isBest = score > best
  if (isBest) writeBest(score)
  const rs = game.results
  const flawed = rs.filter(r => r.part.mask), clean = rs.filter(r => !r.part.mask)
  const list = el('ol', 'tally')
  rs.forEach((r, i) => {
    const b = button(r.points > 0 ? 'is-win' : '', '', () => { $('showFlaw').checked = true; explore(r.part) })
    b.setAttribute('aria-label', tx.review(tx.kinds[r.part.kind], r.points))
    const t = el('img')
    t.src = `parts/${r.part.id}/thumb.webp`
    t.alt = ''
    t.width = t.height = 64
    b.append(t, el('span', '', r.points > 0 ? tx.plus(r.points) : '0'))
    const li = el('li')
    li.style.setProperty('--i', i)
    li.append(b)
    list.append(li)
  })
  const total = el('p', 'card-score'), totalNum = el('span', '', '0')
  total.append(totalNum, el('small', '', tx.outOf))
  const facts = el('ul', 'card-facts')
  facts.append(
    el('li', '', tx.flawsFound(flawed.filter(r => r.outcome === 'found').length, flawed.length)),
    el('li', '', tx.cleanCalled(clean.filter(r => r.outcome === 'clean-right').length, clean.length)))
  const nodes = [el('p', 'card-kicker', tx.total), total, facts]
  if (isBest && best) nodes.push(el('p', 'card-best', tx.newBest))
  nodes.push(list)
  const row = el('div', 'card-actions')
  row.append(button('btn btn-primary', tx.again, startGame))
  nodes.push(row)
  card(nodes, '.btn-primary')
  countUp(totalNum, score, { from: 0, ms: 1100 })
  $('caption').textContent = ''
  showOutline(false)
}

function failed() {
  setMode('summary')
  $('spinner').hidden = true
  const row = el('div', 'card-actions')
  row.append(button('btn btn-primary', tx.reload, () => location.reload()))
  card([el('p', 'card-note', tx.loadError), row], null)
}

// ---------- explore ----------
function buildStrip() {
  const strip = $('strip')
  parts.forEach((p, i) => {
    const b = el('button', 'thumb')
    b.type = 'button'
    b.dataset.id = p.id
    b.setAttribute('aria-label', tx.partLabel(i + 1, tx.kinds[p.kind]))
    b.setAttribute('aria-pressed', 'false')
    const t = el('img')
    t.src = `parts/${p.id}/thumb.webp`
    t.alt = ''
    t.width = t.height = 64
    t.loading = 'lazy'
    b.append(t)
    b.onclick = () => explore(p)
    strip.append(b)
  })
}

async function explore(part) {
  if (!parts.length) return
  game = null
  setMode('explore')
  hideCard()
  part = part || (current && current.part) || parts[0]
  document.querySelectorAll('#strip .thumb').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === part.id)))
  $('kind').textContent = tx.kinds[part.kind]
  $('showFlaw').disabled = !part.mask
  $('showFlaw').closest('.switch').classList.toggle('is-disabled', !part.mask)
  setLight(typeof part.start === 'number' ? part.start : 5)
  setProfile(part)
  try { if (!(await show(part))) return } catch { return failed() }
  showOutline($('showFlaw').checked && part.mask)
  $('caption').textContent = part.mask ? tx.clearest(part.best, part.worst) : tx.noFlaw
}

// ---------- input: stage ----------
const LOUPE_PX = 70, ZOOM = 2.6
function setLoupe(l) { loupe = l; dirty = true }

function toImage(e) {
  const r = stage.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE, w: r.width, h: r.height }
}

function loupeAt(p, lift) {
  const r = LOUPE_PX / p.w
  let dy = p.y / SIZE
  if (lift) dy = dy - (LOUPE_PX + 36) / p.h < r ? dy + (LOUPE_PX + 36) / p.h : dy - (LOUPE_PX + 36) / p.h
  setLoupe({ dx: p.x / SIZE, dy, sx: p.x / SIZE, sy: p.y / SIZE, r, zoom: ZOOM })
}

let drag = null
stage.addEventListener('pointerdown', e => {
  if (!current || e.target.closest('.card') || (e.pointerType === 'mouse' && e.button !== 0)) return
  kbd.on = false
  stage.classList.remove('kbd')
  const p = toImage(e)
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, l0: light, t0: performance.now(), mode: 'pending', type: e.pointerType }
  if (e.pointerType !== 'mouse') {
    drag.hold = setTimeout(() => { if (drag && drag.mode === 'pending') { drag.mode = 'loupe'; loupeAt(p, true) } }, 380)
  }
})

stage.addEventListener('pointermove', e => {
  const p = toImage(e)
  if (!drag) {
    if (e.pointerType === 'mouse' && loupeOn && (mode === 'play' || mode === 'explore')) loupeAt(p, false)
    return
  }
  if (e.pointerId !== drag.id) return
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0
  if (drag.mode === 'pending' && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) && mode !== 'reveal' && mode !== 'summary') {
    drag.mode = 'light'
    clearTimeout(drag.hold)
    stage.setPointerCapture(e.pointerId)
    stage.classList.add('is-dragging')
    attract = 0
    setLoupe(null)
  }
  if (drag.mode === 'light') {
    tweenId++
    setLight(drag.l0 + (dx / p.w) * 9 * 1.2)
  } else if (drag.mode === 'loupe') {
    loupeAt(p, true)
  } else if (Math.abs(dy) > 10) {
    clearTimeout(drag.hold)
    drag.mode = 'scroll'
  }
})

function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return
  clearTimeout(drag.hold)
  const wasTap = !cancelled && drag.mode === 'pending' && performance.now() - drag.t0 < 700
  const wasLoupe = drag.mode === 'loupe'
  drag = null
  stage.classList.remove('is-dragging')
  if (wasLoupe) setLoupe(null)
  if (wasTap) {
    const p = toImage(e)
    const radius = Math.max(20, (e.pointerType === 'mouse' ? 12 : 22) * (SIZE / p.w))
    mark(p.x, p.y, radius)
  }
}
stage.addEventListener('pointerup', e => endDrag(e, false))
stage.addEventListener('pointercancel', e => endDrag(e, true))
stage.addEventListener('pointerleave', e => { if (!drag && e.pointerType === 'mouse') setLoupe(null) })

stage.addEventListener('keydown', e => {
  if (e.target !== stage || !current) return
  const step = e.shiftKey ? 48 : 12
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
  if (moves[e.key] && (mode === 'play' || mode === 'explore')) {
    e.preventDefault()
    kbd.on = true
    kbd.x = Math.max(0, Math.min(SIZE - 1, kbd.x + moves[e.key][0]))
    kbd.y = Math.max(0, Math.min(SIZE - 1, kbd.y + moves[e.key][1]))
    placeCursor()
  } else if ((e.key === 'Enter' || e.key === ' ') && mode === 'play') {
    e.preventDefault()
    kbd.on = true
    placeCursor()
    mark(kbd.x, kbd.y, 24)
  } else if (e.key === '[' || e.key === ']') {
    e.preventDefault()
    attract = 0
    tweenId++
    setLight(light + (e.key === ']' ? 0.5 : -0.5))
  } else if ((e.key === 'c' || e.key === 'C') && mode === 'play') {
    e.preventDefault()
    callClean()
  } else if (e.key === 'm' || e.key === 'M') {
    toggleLoupe()
  }
})

function placeCursor() {
  const c = $('cursor')
  stage.classList.toggle('kbd', kbd.on)
  c.style.left = (kbd.x / SIZE) * 100 + '%'
  c.style.top = (kbd.y / SIZE) * 100 + '%'
  if (loupeOn && kbd.on) setLoupe({ dx: kbd.x / SIZE, dy: kbd.y / SIZE, sx: kbd.x / SIZE, sy: kbd.y / SIZE, r: LOUPE_PX / stage.clientWidth, zoom: ZOOM })
}
stage.addEventListener('blur', () => { stage.classList.remove('kbd'); if (kbd.on) setLoupe(null) })

// ---------- input: dial ----------
const dial = $('dial')
function dialFrom(e) {
  const r = dial.getBoundingClientRect()
  attract = 0
  tweenId++
  setLight(1 + ((e.clientX - r.left) / r.width) * 9)
}
dial.addEventListener('pointerdown', e => { dial.setPointerCapture(e.pointerId); dial.classList.add('is-active'); dialFrom(e) })
dial.addEventListener('pointermove', e => { if (dial.hasPointerCapture(e.pointerId)) dialFrom(e) })
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) dial.addEventListener(t, () => dial.classList.remove('is-active'))
dial.addEventListener('keydown', e => {
  const k = { ArrowLeft: -0.5, ArrowDown: -0.5, ArrowRight: 0.5, ArrowUp: 0.5, PageDown: -1, PageUp: 1 }[e.key]
  const to = k !== undefined ? light + k : e.key === 'Home' ? 1 : e.key === 'End' ? 10 : null
  if (to !== null) { e.preventDefault(); attract = 0; tweenId++; setLight(to) }
})

// ---------- buttons ----------
function callClean() {
  if (mode !== 'play' || !game.t0) return
  reveal(current.data.mask ? 'clean-wrong' : 'clean-right')
}
$('cleanBtn').onclick = callClean
$('giveBtn').onclick = () => { if (mode === 'play' && game.t0) reveal('gave-up') }
$('quit').onclick = () => intro()
document.querySelectorAll('#modes button').forEach(b => { b.onclick = () => (b.dataset.mode === 'explore' ? explore() : intro()) })
$('showFlaw').onchange = () => showOutline($('showFlaw').checked && current?.part.mask)
function toggleLoupe() {
  loupeOn = !loupeOn
  $('loupeBtn').setAttribute('aria-pressed', String(loupeOn))
  if (!loupeOn) setLoupe(null)
}
$('loupeBtn').onclick = toggleLoupe
$('loupeBtn').setAttribute('aria-pressed', String(loupeOn))
addEventListener('resize', () => { dirty = true; syncAllSegs() })
document.fonts?.ready.then(syncAllSegs)

// The title is lit by a lamp that follows the pointer.
if (!reduce.matches && matchMedia('(hover: hover)').matches) {
  const hero = document.querySelector('.hero'), title = $('title')
  hero.addEventListener('pointermove', e => {
    const r = title.getBoundingClientRect()
    title.style.setProperty('--lx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%')
  })
  hero.addEventListener('pointerleave', () => title.style.removeProperty('--lx'))
}

// ---------- carve your own (simulation) ----------
function carve() {
  const art = surface(), plate = $('plate'), g = plate.getContext('2d')
  const angleInput = $('angle'), orbitBtn = $('orbit')
  let angle = 40, orbit = !reduce.matches, visible = false, last = null, drawing = null, prev = 0
  const paint = () => g.drawImage(art.image((angle * Math.PI) / 180, 0.39), 0, 0)
  const label = () => {
    orbitBtn.setAttribute('aria-pressed', String(orbit))
    orbitBtn.textContent = orbit ? tx.pause : tx.resume
  }
  const at = e => { const r = plate.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1024, ((e.clientY - r.top) / r.height) * 1024] }
  plate.addEventListener('pointerdown', e => { plate.setPointerCapture(e.pointerId); drawing = at(e); art.line(drawing, drawing); paint() })
  plate.addEventListener('pointermove', e => { if (!drawing) return; const p = at(e); art.line(drawing, p); drawing = p; paint() })
  const stop = () => { drawing = null }
  plate.addEventListener('pointerup', stop)
  plate.addEventListener('pointercancel', stop)
  angleInput.oninput = () => { angle = Number(angleInput.value); orbit = false; label(); paint() }
  orbitBtn.onclick = () => { orbit = !orbit; label() }
  $('clearPlate').onclick = () => { art.reset(false); paint() }
  $('examplePlate').onclick = () => { art.reset(true); paint() }
  new IntersectionObserver(es => { visible = es[0].isIntersecting }).observe(plate)
  const tick = now => {
    if (orbit && visible && !document.hidden && now - prev > 33) {
      angle = (angle + ((now - (last || now)) / 1000) * 45) % 360
      angleInput.value = Math.round(angle)
      paint()
      prev = now
    }
    last = now
    requestAnimationFrame(tick)
  }
  label()
  paint()
  requestAnimationFrame(tick)
}

// ---------- compare slider ----------
function compare() {
  const range = $('compareRange'), frame = document.querySelector('.compare-frame')
  const set = () => {
    frame.style.setProperty('--pos', range.value + '%')
    $('tagReal').hidden = +range.value < 29
    $('tagGuess').hidden = +range.value > 63
  }
  range.oninput = set
  set()
  // Masked RGB MAE per target light in 8-bit units, before the display transform.
  const errors = {"scratch":{"2":{"1":39.08,"4":1.91,"new":5.98},"4":{"1":3.88,"4":2.61,"new":3.04},"6":{"1":16.88,"4":2.9,"new":2.81},"8":{"1":64.19,"4":2.56,"new":5.11},"9":{"1":54.63,"4":3.34,"new":3.64}},"chip":{"2":{"1":73.51,"4":4.68,"new":84.98},"4":{"1":11.14,"4":3.28,"new":12.06},"6":{"1":7.57,"4":2.67,"new":7.18},"8":{"1":67.29,"4":4.98,"new":77.66},"9":{"1":64.81,"4":6.37,"new":75.28}},"line":{"2":{"1":66.25,"4":1.68,"new":7.32},"4":{"1":3.95,"4":1.7,"new":2.29},"6":{"1":11.25,"4":2.33,"new":4.57},"8":{"1":76.5,"4":2.27,"new":4.55},"9":{"1":71.68,"4":1.96,"new":3.74}}}
  const modes = { one: '1', single: 'new', four: '4' }
  let mode = 'single', request = 0
  async function show() {
    const specimen = $('specimen'), light = $('target').value, id = ++request
    const subject = specimen.value, n = modes[mode]
    const src = k => 'media/' + (subject === 'line' || k === 'new' ? 'v3/' : 'v2/') +
      subject + '-' + light + '-' + k + '.webp'
    for (const button of Object.keys(modes)) $(button).setAttribute('aria-pressed', button === mode)
    syncSeg($('one').parentElement)
    $('localError').textContent = '…'
    $('caseAlarm').textContent = ''
    try {
      const [a, b] = await Promise.all([img(src('0')), img(src(n))])
      if (id !== request) return
      $('observed').src = a.src
      $('predicted').src = b.src
      const name = specimen.selectedOptions[0].text
      $('observed').alt = zh ? `${name}，光源 ${light}，${$('tagReal').textContent}` : `${name} under light ${light}, photographed`
      $('predicted').alt = zh ? `${name}，光源 ${light}，${$('tagGuess').textContent}（${$(mode).textContent}）` : `${name} under light ${light}, predicted by ${$(mode).textContent}`
      const score = errors[subject][light][n].toFixed(2)
      $('localError').textContent = (mode === 'four' ? tx.fromFour : tx.from(5)) + (zh ? '：' : ': ') + tx.flawError(score)
      $('caseAlarm').textContent = tx.alarms[subject]
      frame.style.visibility = ''
    } catch {
      if (id !== request) return
      frame.style.visibility = 'hidden'
      $('localError').textContent = tx.unavailable
    }
  }
  for (const id of Object.keys(modes)) $(id).onclick = () => { mode = id; show() }
  $('specimen').onchange = $('target').onchange = show
  show()
}

// ---------- start ----------
async function boot() {
  try {
    const res = await fetch('parts/parts.json')
    parts = (await res.json()).parts
  } catch {
    return failed()
  }
  buildStrip()
  setLight(5)
  requestAnimationFrame(frame)
  new IntersectionObserver(es => {
    if (mode !== 'intro') return
    if (!es[0].isIntersecting) attract = 0
    else if (!attract && !reduce.matches && current) attract = performance.now()
  }).observe(stage)
  params.get('mode') === 'explore' ? explore() : intro()
}

compare()
carve()
boot()
