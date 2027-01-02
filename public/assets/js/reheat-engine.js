/*! © 2026–2027 刘杨 Yang Liu. The engine shown here (3D model, pictures, cycle) is not open source.
    Terms: https://github.com/sgyliu8/sgyliu8/blob/main/LICENSE.md */
/* The reheat engine in the Cranfield card. Model, 3D view and cycle come from the engine's own page,
   /sgyliu8/, so there is one original that carries its copyright marks. No copy of it is kept here.
   Until it is there, and wherever it cannot be shown, the picture and the printed numbers stay. */

const WORDS = {
  en: {
    parts: { inlet: 'Inlet', compressor: 'Compressor', burner1: 'Main burner', hp: 'High-pressure turbine', burner2: 'Reheat burner', lp: 'Low-pressure turbine' },
    about: {
      inlet: (t) => `Air comes in at ${t} °C.`,
      compressor: (t) => `Sixteen stages compress the air to 30 bar. That alone heats it to ${t} °C.`,
      burner1: (t) => `Fuel burns here for the first time, up to ${t} °C. It needs an igniter only at the start.`,
      hp: (t) => `One stage takes out energy and halves the pressure. The gas leaves at ${t} °C.`,
      burner2: (t, lit) => lit ? `Fuel burns again and brings the gas back to ${t} °C. No igniter is needed: the gas is hot enough to light it.` : `Switched off. The gas passes through at ${t} °C.`,
      lp: (t) => `Four stages take out most of the remaining energy. The gas leaves at ${t} °C.`,
    },
    on: (work, points) => `The second flame adds ${work}% work to each kilogram of air, at the cost of ${points} points of efficiency.`,
    off: (work, points) => `One flame only. The second would add ${work}% work to each kilogram of air, at the cost of ${points} points of efficiency.`,
    canvas: '3D model of a reheat gas turbine by Yang Liu. Arrow keys turn it, plus and minus zoom, 0 goes back to the first view.',
    pause: 'Stop the movement', play: 'Start the movement',
    loading: 'Loading the 3D model…', none: 'The 3D model cannot be shown here. This is a picture of it.',
  },
  zh: {
    parts: { inlet: '进气', compressor: '压气机', burner1: '主燃烧室', hp: '高压涡轮', burner2: '再热燃烧室', lp: '低压涡轮' },
    about: {
      inlet: (t) => `空气从这里进来，${t} °C。`,
      compressor: (t) => `十六级叶片把空气压到 30 bar，光是压缩就让它升到 ${t} °C。`,
      burner1: (t) => `燃料在这里第一次燃烧，升到 ${t} °C。只有启动时才要点火。`,
      hp: (t) => `一级叶片取走能量，压力降到一半，出口 ${t} °C。`,
      burner2: (t, lit) => lit ? `燃料再烧一次，气流回到 ${t} °C。气流够热，燃料自己就会着火。` : `已熄火，气流以 ${t} °C 直接通过。`,
      lp: (t) => `四级叶片取走剩下的大部分能量，出口 ${t} °C。`,
    },
    on: (work, points) => `第二把火让每公斤空气多做 ${work}% 的功，代价是效率低 ${points} 个百分点。`,
    off: (work, points) => `现在只有一把火。第二把火能让每公斤空气多做 ${work}% 的功，代价是效率低 ${points} 个百分点。`,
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
const METAL = [223, 227, 232];

const SOURCE = new URL('/sgyliu8/', window.location.href);
const card = document.querySelector('.engine-card');
if (card) start(card);

function start(root) {
  const find = (name) => root.querySelector(`[data-engine-${name}]`);
  const words = WORDS[document.documentElement.lang.startsWith('zh') ? 'zh' : 'en'];
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stage = find('stage');
  const status = find('status');
  const tip = find('tip');
  const flame = find('flame');
  const full = find('full');
  const buttons = new Map([...root.querySelectorAll('[data-engine-part]')].map((b) => [b.dataset.enginePart, b]));
  const poses = [...root.querySelectorAll('[data-engine-pose]')];
  const hint = find('note').textContent;
  const fullAddress = full.href;

  let engine = null;     // the cycle
  let view = null;       // the 3D view
  let part = null;
  let second = 1;        // how strongly the second flame burns, 0 to 1
  let lost = 0;
  let step = 0;

  function gasColour(celsius) {
    const t = Math.min(Math.max(celsius, GAS[0][0]), GAS.at(-1)[0]);
    const i = Math.max(GAS.findIndex(([at]) => t <= at), 1);
    const [low, ...from] = GAS[i - 1];
    const [high, ...to] = GAS[i];
    return from.map((value, n) => Math.round(value + (to[n] - value) * (t - low) / (high - low)));
  }

  // ---- numbers, curve and words ----
  const height = (celsius) => 96 - celsius * 0.07;

  function draw() {
    if (!engine) return;
    const cycle = engine.solve({ ...CYCLE, second });
    const starts = engine.PARTS.map(([at]) => at);
    const points = [];
    const stops = [];
    for (let i = 0; i <= 120; i += 1) {        // every part gets one column, however long it is
      const column = Math.min(Math.floor(i / 20), 5);
      const celsius = engine.state(cycle, starts[column] + (i / 20 - column) * (starts[column + 1] - starts[column])).C;
      points.push(`${i * 5} ${height(celsius).toFixed(1)}`);
      if (i % 5 === 0) stops.push(`rgb(${gasColour(celsius)})`);
    }
    find('line').setAttribute('d', `M${points.join('L')}`);
    find('area').setAttribute('d', `M0 100L${points.join('L')}L600 100Z`);
    root.querySelectorAll('[data-engine-gas] stop').forEach((stop, i) => stop.setAttribute('stop-color', stops[i]));
    for (const [name, button] of buttons) {
      const celsius = leaves(cycle, name);
      button.querySelector('b').textContent = celsius;
      button.querySelector('i').style.setProperty('--y', (height(celsius) / 100).toFixed(3));
    }
    view?.paint((s) => gasColour(engine.state(cycle, s).C), second > 0.02);
  }
  const leaves = (cycle, name) => Math.round(engine.state(cycle, PARTS[name][1]).C);

  function tell() {        // says what the switch is set to, not what the flame is at while it changes
    find('name').textContent = part ? words.parts[part] : find('name').dataset.home;
    find('note').textContent = hint;
    if (!engine) return;
    const lit = flame.getAttribute('aria-checked') === 'true';
    const one = engine.solve({ ...CYCLE, second: 0 });
    const two = engine.solve({ ...CYCLE, second: 1 });
    if (part) find('note').textContent = words.about[part](leaves(lit ? two : one, part), lit);
    const numbers = [Math.round((two.work / one.work - 1) * 100), ((one.efficiency - two.efficiency) * 100).toFixed(1)];
    find('result').textContent = words[lit ? 'on' : 'off'](...numbers);
  }

  // ---- what the visitor does ----
  function pose(name) {
    poses.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.enginePose === name)));
    view?.pose(name);
  }

  function choose(name) {
    part = name;
    for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === part));
    full.href = part ? `${fullAddress}&part=${part}` : fullAddress;
    if (view) {
      if (part) pose('cut');
      if (part) view.look(PARTS[part][0], PARTS[part][2]); else view.home();
      view.probe(part ? PARTS[part][1] : 0, Boolean(part));
    }
    tell();
  }

  for (const [name, button] of buttons) button.addEventListener('click', () => choose(name === part ? null : name));
  poses.forEach((b) => b.addEventListener('click', () => { choose(null); pose(b.dataset.enginePose); }));

  flame.addEventListener('click', () => {
    const lit = flame.getAttribute('aria-checked') !== 'true';
    flame.setAttribute('aria-checked', String(lit));
    tell();
    cancelAnimationFrame(step);
    const from = second;
    const begin = performance.now();
    const move = (now) => {
      const k = still.matches ? 1 : Math.min(Math.max(now - begin, 0) / 600, 1);
      second = from + (Number(lit) - from) * k * k * (3 - 2 * k);
      draw();
      if (k < 1) step = requestAnimationFrame(move);
    };
    move(begin);
  });

  function showPlay() {
    const button = find('play');
    button.dataset.playing = String(Boolean(view?.playing));
    button.setAttribute('aria-label', view?.playing ? words.pause : words.play);
  }
  find('play').addEventListener('click', () => { view?.play(!view.playing); showPlay(); });
  find('out').addEventListener('click', () => view?.zoom(1.3));
  find('in').addEventListener('click', () => view?.zoom(0.77));
  find('home').addEventListener('click', () => { choose(null); pose('cut'); });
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
        engine = window.Engine;
        draw();
        root.dataset.numbers = '';
      }
      const { openView } = await import(new URL('view.js', SOURCE).href);
      for (const soft of hasChip() && lost < 2 ? [false, true] : [true, false]) {
        try { view = await open(openView, soft); break; } catch (error) { console.warn('3D engine:', error); }
      }
    } catch (error) { console.warn('3D engine:', error); }
    if (!view) { set('none'); return; }

    view.canvas.setAttribute('role', 'application');
    view.canvas.setAttribute('aria-label', words.canvas);
    view.clay(METAL);
    view.stage(['engine']);
    view.gas(true);
    view.veil(0, 1, 0.85);
    pose('cut');
    draw();
    choose(part);
    view.settle();
    view.show(true);
    await view.first();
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
      pick: (found) => choose(found ? partAt(found.s) : null),
      home: () => choose(null),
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
