/*! © 2026–2027 刘杨 Yang Liu. The engine shown here (3D model, pictures, cycle) is not open source.
    Terms: https://github.com/sgyliu8/sgyliu8/blob/main/LICENSE.md */
/* The reheat engine in the Cranfield card. Model, 3D view and cycle come from the engine's own page,
   /sgyliu8/, so there is one original that carries its copyright marks. No copy of it is kept here.
   Until it is there, and wherever it cannot be shown, its picture stays. */

const WORDS = {
  en: {
    parts: { inlet: 'Inlet', compressor: 'Compressor', burner1: 'Main burner', hp: 'High-pressure turbine', burner2: 'Reheat burner', lp: 'Low-pressure turbine' },
    about: {
      inlet: (t) => `Air comes in at ${t} °C.`,
      compressor: (t) => `Sixteen stages compress the air to 30 bar. That alone heats it to ${t} °C.`,
      burner1: (t) => `Fuel burns here for the first time and heats the gas to ${t} °C.`,
      hp: (t) => `One stage takes out energy and halves the pressure. The gas leaves at ${t} °C.`,
      burner2: (t) => `Fuel burns again, up to ${t} °C. No igniter is needed: the gas is hot enough to light it.`,
      lp: (t) => `Four stages take out most of the remaining energy. The gas leaves at ${t} °C.`,
    },
    next: { first: 'Follow the air', more: 'Next part', last: 'Whole engine' },
    scenes: {
      cycle: ['Why burn fuel twice?', {
        on: (more) => `The second flame heats the gas again, so every kilogram of air does ${more}% more work.`,
        off: (more, less) => `Without the second flame the gas behind it cools down, and every kilogram of air does ${less}% less work.`,
      }],
      load: ['How do you take the load down?', {
        full: () => 'Full load: the guide vanes are open and both flames burn at their hottest. Move the slider.',
        vanes: () => 'The guide vanes close first. Less air flows, and the exhaust stays hot for the steam turbine behind.',
        reheat: () => 'The vanes are at their stop. Now the second flame goes down.',
        off: () => 'The second flame is out. The main burner does the rest.',
      }],
      cooling: ['Why do the blades survive?', {
        on: () => 'About a fifth of the air bypasses the flames. It cools the blades and keeps the hot gas off the discs.',
        off: () => 'Without cooling air the engine would give more power, but the first blades would soften and break.',
      }],
      worn: ['Which part has worn?', {
        compressor: () => 'A worn compressor gives less air and less pressure. The gauges show it without opening the engine.',
        hp: () => 'A worn high-pressure turbine is hard to find: the gauges behind the compressor drop only a little.',
        lp: () => 'A worn low-pressure turbine shows in one place: the exhaust gets hotter.',
      }],
    },
    canvas: '3D model of a reheat gas turbine by Yang Liu. Arrow keys turn it, plus and minus zoom, 0 goes back to the first view.',
    pause: 'Stop the movement', play: 'Start the movement',
    loading: 'Loading the 3D model…', none: 'The 3D model cannot be shown here. This is a picture of it.',
  },
  zh: {
    parts: { inlet: '进气', compressor: '压气机', burner1: '主燃烧室', hp: '高压涡轮', burner2: '再热燃烧室', lp: '低压涡轮' },
    about: {
      inlet: (t) => `空气从这里进来，${t} °C。`,
      compressor: (t) => `十六级叶片把空气压到 30 bar，光是压缩就让它升到 ${t} °C。`,
      burner1: (t) => `燃料在这里第一次燃烧，燃气升到 ${t} °C。`,
      hp: (t) => `一级叶片取走能量，压力降到一半，出口 ${t} °C。`,
      burner2: (t) => `燃料再烧一次，回到 ${t} °C。燃气够热，燃料自己就会着火。`,
      lp: (t) => `四级叶片取走剩下的大部分能量，出口 ${t} °C。`,
    },
    next: { first: '跟着空气走', more: '下一个部件', last: '看整机' },
    scenes: {
      cycle: ['为什么烧两次燃料？', {
        on: (more) => `第二把火把燃气再加热一次，每公斤空气多做 ${more}% 的功。`,
        off: (more, less) => `熄掉第二把火，后面的燃气就凉了，每公斤空气少做 ${less}% 的功。`,
      }],
      load: ['怎样把负荷降下来？', {
        full: () => '满负荷：导叶全开，两把火都最旺。拖动滑块试试。',
        vanes: () => '先关导叶：空气少了，排气仍然热，后面的汽轮机还能用。',
        reheat: () => '导叶已关到底，再减第二把火。',
        off: () => '第二把火已经熄灭，剩下的靠主燃烧室。',
      }],
      cooling: ['叶片为什么烧不坏？', {
        on: () => '约五分之一的空气绕过火焰，去冷却叶片，并把燃气挡在轮盘外面。',
        off: () => '没有冷却空气，功率会更高，但前几排叶片会变软、断裂。',
      }],
      worn: ['哪个部件磨损了？', {
        compressor: () => '压气机磨损：空气少了，压力也低了。不用开缸，仪表就能看出来。',
        hp: () => '高压涡轮磨损：很难发现，只有压气机出口的压力和温度略微下降。',
        lp: () => '低压涡轮磨损：只在一处看得出来，排气变热了。',
      }],
    },
    canvas: '刘杨制作的再热燃气轮机三维模型。方向键转动，加减键缩放，按 0 回到初始视角。',
    pause: '停止转动', play: '继续转动',
    loading: '正在加载三维模型…', none: '这里无法显示三维模型，先看它的图片。',
  },
};

// Where the camera goes for each part, and where the gas leaves that part (share of the engine's length).
const PARTS = {
  inlet: [0.1, 0, { zoom: 0.45, yaw: -52, pitch: 12 }],
  compressor: [0.23, 0.412, { zoom: 0.44, y: 0.1, yaw: -24, pitch: 14 }],
  burner1: [0.48, 0.532, { zoom: 0.24, y: 0.98, yaw: -22, pitch: 8 }],
  hp: [0.572, 0.59, { zoom: 0.24, y: 0.7, yaw: -30, pitch: 12 }],
  burner2: [0.645, 0.708, { zoom: 0.24, y: 0.98, yaw: -16, pitch: 8 }],
  lp: [0.8, 0.883, { zoom: 0.4, y: 0.1, yaw: 12, pitch: 12 }],
};
const NAMES = Object.keys(PARTS);
const CYCLE = { ratio: 30, fire: 1250 };
const GAS = [[15, 47, 111, 179], [575, 138, 106, 156], [1030, 209, 85, 43], [1250, 232, 138, 0]];   // °C and its colour
const METAL = [74, 82, 94];
const RED = [255, 59, 48];

// The blades and vanes of each part, and the camera for it when it is worn.
const ROWS = {
  compressor: (q) => q.s < 0.425 && /^blade$|variable vane|^vane$/.test(q.kind),
  hp: (q) => q.s > 0.545 && q.s < 0.606 && /blade|vane$/.test(q.kind),
  lp: (q) => q.s > 0.717 && q.s < 0.885 && /^blade$|vane$/.test(q.kind),
};
const WORN = {
  compressor: [0.2, { zoom: 0.62, y: 0.35, yaw: -30, pitch: 16 }],
  hp: [0.575, { zoom: 0.3, y: 0.8, yaw: -20, pitch: 12 }],
  lp: [0.8, { zoom: 0.44, y: 0.5, yaw: 24, pitch: 16 }],
};
const CAMERA = {
  load: [0.37, { zoom: 0.7, y: 0.25, yaw: -28, pitch: 14 }],
  cycle: [0.64, { zoom: 0.5, y: 0.45, yaw: -20, pitch: 12 }],
  cooling: [0.58, { zoom: 0.44, y: 0.35, yaw: -22, pitch: 12 }],
};

const SOURCE = new URL('/sgyliu8/', window.location.href);
const card = document.querySelector('.engine-card');
if (card) start(card);

function start(root) {
  const find = (name) => root.querySelector(`[data-engine-${name}]`);
  const all = (name) => [...root.querySelectorAll(`[data-engine-${name}]`)];
  const words = WORDS[document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'];
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stage = find('stage');
  const status = find('status');
  const tip = find('tip');
  const full = find('full');
  const title = find('name');
  const note = find('note');
  const home = [title.textContent, note.textContent];
  const fullAddress = full.href;

  let engine = null;     // the cycle
  let plant = null;      // the whole engine at part load
  let view = null;       // the 3D view
  let scene = 'look';
  let part = null;
  let lit = true;        // the second flame
  let second = 1;        // how strongly it burns while it changes, 0 to 1
  let share = 100;       // the load, % of full load
  let cooled = true;
  let worn = 'compressor';
  let lost = 0;
  let step = 0;

  function gasColour(celsius) {
    const t = Math.min(Math.max(celsius, GAS[0][0]), GAS.at(-1)[0]);
    const i = Math.max(GAS.findIndex(([at]) => t <= at), 1);
    const [low, ...from] = GAS[i - 1];
    const [high, ...to] = GAS[i];
    return from.map((value, n) => Math.round(value + (to[n] - value) * (t - low) / (high - low)));
  }
  const between = (s, a, b) => Math.min(Math.max((s - a) / (b - a), 0), 1);

  // ---- the engine at part load: where its controls stand, and how hot the gas is along the way ----
  function atLoad() {
    const levers = plant.autopilot('standard', plant.full('standard') * share / 100);
    const [air, cold, first, behind, again, exhaust] = plant.at('standard', levers).t.map((t) => t - 273.15);
    const heat = (s) => {
      if (s < 0.425) return air + (cold - air) * engine.stage(s) / 16;
      if (s < 0.6) return cold + (first - cold) * between(s, 0.435, 0.53) + (behind - first) * between(s, 0.55, 0.585);
      return behind + (again - behind) * between(s, 0.61, 0.705) + (exhaust - again) * between(s, 0.72, 0.866);
    };
    return { ...levers, heat };
  }

  // ---- what the 3D view shows ----
  function paint() {
    if (!view) return;
    if (scene === 'load') {
      const now = atLoad();
      view.paint((s) => gasColour(now.heat(s)), now.second > 0.005);
      view.vanes(1 - (now.vanes - 0.6) / 0.4, now.vanes);
      view.flames({ show1: 0.5 + 0.5 * (now.first - 945) / 300, show2: now.second > 0.005 ? 0.35 + 0.65 * now.second : 0 });
      return;
    }
    const cycle = engine.solve({ ...CYCLE, second: scene === 'cycle' ? second : 1 });
    view.paint((s) => gasColour(engine.state(cycle, s).C), scene !== 'cycle' || second > 0.02);
    view.vanes(0, 1);
    view.flames();
  }

  function show() {
    if (!view) return;
    paint();
    const cooling = scene === 'cooling';
    view.gas(!cooling);
    view.veil(0, 1, cooling ? 0.35 : 0.85);
    view.currents(cooling && cooled ? (line) => (line.set === 'engine' && line.flow === 'cooling' ? { from: [64, 170, 255], wide: 0.04, dash: 0.4, show: 1 } : null) : undefined, cooling ? 0.8 : 0.2);
    view.dim({ cooling: (q) => /air pipe|blade|vane/.test(q.kind) && q.s > 0.3, worn: ROWS[worn] }[scene] || null);
    view.tint((q) => {
      if (scene === 'worn') return ROWS[worn](q) && [...RED, 0.6];
      return cooling && !cooled && (ROWS.hp(q) || (ROWS.lp(q) && q.s < 0.78)) && [...RED, 0.7];
    });
    view.only(cooling ? 24 : 0);       // of the many lines around the engine, those in the opening
    view.probe(part ? PARTS[part][1] : 0, Boolean(part));
  }

  function aim() {
    if (!view) return;
    if (part) view.look(PARTS[part][0], PARTS[part][2]);
    else if (scene === 'worn') view.look(...WORN[worn]);
    else if (CAMERA[scene]) view.look(...CAMERA[scene]);
    else view.home();
  }

  function tell() {
    if (scene === 'look') {
      title.textContent = part ? words.parts[part] : home[0];
      const cycle = engine?.solve({ ...CYCLE, second: 1 });
      note.textContent = part && cycle ? words.about[part](Math.round(engine.state(cycle, PARTS[part][1]).C)) : home[1];
      find('next').querySelector('span').textContent = words.next[!part ? 'first' : part === NAMES.at(-1) ? 'last' : 'more'];
      return;
    }
    const [question, answers] = words.scenes[scene];
    title.textContent = question;
    let state = worn;
    if (scene === 'cycle') state = lit ? 'on' : 'off';
    if (scene === 'cooling') state = cooled ? 'on' : 'off';
    if (scene === 'load') {
      const now = atLoad();
      state = 'off';
      if (now.second > 0.005) state = now.vanes < 0.6005 ? 'reheat' : 'vanes';
      if (share === 100) state = 'full';
    }
    const [one, two] = [0, 1].map((on) => engine.solve({ ...CYCLE, second: on }).work);
    note.textContent = answers[state](Math.round((two / one - 1) * 100), Math.round((1 - one / two) * 100));
  }

  // ---- what the visitor does ----
  function pose(name) {
    all('pose').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.enginePose === name)));
    view?.pose(name);
  }

  function go(name, which = null) {
    scene = name;
    part = which;
    root.dataset.scene = scene;
    all('scene').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.engineScene === scene)));
    full.href = part ? `${fullAddress}&part=${part}` : fullAddress;
    if (!engine) return;
    pose('cut');
    show();
    aim();
    tell();
  }

  function wear(name) {
    worn = name;
    all('worn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.engineWorn === worn)));
    go('worn');
  }

  // Press a part: in the scene of the worn part that one wears, everywhere else the camera goes there.
  const pick = (name) => { if (scene === 'worn' && ROWS[name]) wear(name); else go('look', name); };

  all('scene').forEach((b) => b.addEventListener('click', () => go(b.dataset.engineScene)));
  all('pose').forEach((b) => b.addEventListener('click', () => { go('look'); pose(b.dataset.enginePose); }));
  all('worn').forEach((b) => b.addEventListener('click', () => wear(b.dataset.engineWorn)));
  find('next').addEventListener('click', () => go('look', part ? NAMES[NAMES.indexOf(part) + 1] || null : NAMES[0]));

  // The topics of the Expertise card open the same scenes.
  document.querySelectorAll('[data-engine-go]').forEach((link) => link.addEventListener('click', () => go(link.dataset.engineGo)));

  const flip = (button) => { const on = button.getAttribute('aria-checked') !== 'true'; button.setAttribute('aria-checked', String(on)); return on; };
  find('cooling').addEventListener('click', (event) => { cooled = flip(event.currentTarget); show(); tell(); });
  find('flame').addEventListener('click', (event) => {
    lit = flip(event.currentTarget);
    tell();
    cancelAnimationFrame(step);
    const from = second;
    const begin = performance.now();
    const move = (now) => {
      const k = still.matches ? 1 : Math.min(Math.max(now - begin, 0) / 600, 1);
      second = from + (Number(lit) - from) * k * k * (3 - 2 * k);
      paint();
      if (k < 1) step = requestAnimationFrame(move);
    };
    move(begin);
  });
  find('load').addEventListener('input', (event) => {
    share = Number(event.currentTarget.value);
    find('percent').textContent = `${share}%`;
    event.currentTarget.style.setProperty('--at', `${(share - 21) / 0.79}%`);
    paint();
    tell();
  });

  function showPlay() {
    const button = find('play');
    button.dataset.playing = String(Boolean(view?.playing));
    button.setAttribute('aria-label', view?.playing ? words.pause : words.play);
  }
  find('play').addEventListener('click', () => { view?.play(!view.playing); showPlay(); });
  find('out').addEventListener('click', () => view?.zoom(1.3));
  find('in').addEventListener('click', () => view?.zoom(0.77));
  find('home').addEventListener('click', () => go('look'));
  still.addEventListener('change', () => { view?.calm(still.matches); showPlay(); });

  const partAt = (s) => {
    const name = engine.partAt(s);
    return NAMES.includes(name) ? name : 'lp';       // the exhaust belongs to the last turbine here
  };
  function hover(found, x, y) {
    tip.hidden = !found;
    if (!found) return;
    tip.textContent = words.parts[partAt(found.s)];
    const half = tip.offsetWidth / 2 + 8;
    tip.style.left = `${Math.min(Math.max(x, half), stage.clientWidth - half)}px`;
    tip.style.top = `${Math.max(y - 16, 40)}px`;
  }

  // ---- loading ----
  function set(state) {
    root.dataset.state = state;
    status.textContent = { loading: words.loading, none: words.none }[state] || '';
  }

  const script = (name) => new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    Object.assign(tag, { src: new URL(name, SOURCE).href, onload: resolve, onerror: () => reject(new Error(`${name} did not load`)) });
    document.head.append(tag);
  });
  async function file(name) {
    const answer = await fetch(new URL(name, SOURCE), { cache: 'no-cache' });
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    return answer.arrayBuffer();
  }

  // The graphics chip draws. Where the browser gives none, or only imitates one, the processor is faster.
  function hasChip() {
    try {
      const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      const name = gl ? String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'software';
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    } catch { return false; }
  }

  async function load() {
    set('loading');
    try {
      if (!engine) {
        await script('engine.js');
        await script('reheat-data.js');
        await script('plant.js');
        engine = window.Engine;
        plant = window.Plant;
      }
      const { openView } = await import(new URL('view.js', SOURCE).href);
      for (const soft of hasChip() && lost < 2 ? [false, true] : [true, false]) {
        try { view = await open(openView, soft); break; } catch (error) { console.warn('3D engine:', error); }
      }
    } catch (error) { console.warn('3D engine:', error); }
    if (!view) { set('none'); return; }

    const mine = view;
    try {
      mine.canvas.setAttribute('role', 'application');
      mine.canvas.setAttribute('aria-label', words.canvas);
      mine.clay(METAL);
      mine.stage(['engine']);
      if (scene === 'worn') wear(worn); else go(scene, part);
      mine.settle();
      mine.show(true);
      await mine.first();
    } catch (error) {
      console.warn('3D engine:', error);
      if (view !== mine) return;
      view = null;
      mine.canvas.remove();
      set('none');
      return;
    }
    if (view !== mine) return;       // lost on the way: `back` starts again
    set('live');
    showPlay();
  }

  const open = (openView, soft) => openView({
    host: find('canvas'),
    model: 'engine.glb',
    file,
    casing: engine.casing,
    hub: engine.hub,
    still: still.matches,
    soft,
    room: () => (stage.clientWidth < 560 ? [30, 52] : [34, 30]),
    on: {
      hover,
      pick: (found) => { if (found) pick(partAt(found.s)); else if (part) go('look'); },
      home: () => go('look'),
      slow: showPlay,
      lost: () => { view = null; lost += 1; tip.hidden = true; set('loading'); },
      back: () => { if (lost < 4) load(); else set('none'); },
    },
  });

  // About 1 MB to transfer, so only when the card comes near, and only on request where the visitor saves data.
  const ask = find('ask');
  const near = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    near.disconnect();
    if (navigator.connection?.saveData) ask.hidden = false; else load();
  }, { rootMargin: '500px 0px' });
  ask.addEventListener('click', () => { ask.hidden = true; load(); });
  near.observe(root);
}
