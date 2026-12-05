// Shows a part under the light dial. Between two neighbouring lighting setups the two real
// photographs are mixed in linear light (light adds up). WebGL2 when available, 2D canvas otherwise.
const VERT = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray img;
uniform float la, lb, lt, lr, lz, px;
uniform vec2 lc, ls;
in vec2 uv; out vec4 o;
vec3 enc(vec3 x){ x = clamp(x, 0., 1.); return mix(12.92 * x, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)); }
vec3 lit(vec2 q){ return mix(texture(img, vec3(q, la)).rgb, texture(img, vec3(q, lb)).rgb, lt); }
void main(){
  float d = distance(uv, lc);
  bool inside = lr > 0. && d < lr;
  vec3 c = enc(lit(inside ? ls + (uv - lc) / lz : uv));
  if (lr > 0.) {
    c = mix(c, vec3(1.), smoothstep(px * 2., 0., abs(d - lr)) * .85);
    if (!inside) c *= 1. - .45 * smoothstep(lr + px * 18., lr, d);
  }
  o = vec4(c, 1.);
}`

export function relighter(canvas, allowGL = true) {
  try {
    const gl = allowGL && canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false })
    if (gl) return webgl(canvas, gl)
  } catch (err) {
    // A canvas that already holds a WebGL context cannot switch to 2D: use a fresh one.
    const fresh = canvas.cloneNode()
    canvas.replaceWith(fresh)
    canvas = fresh
  }
  return flat(canvas)
}

function webgl(canvas, gl) {
  const shader = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  gl.useProgram(prog)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const u = {}
  for (const k of ['la', 'lb', 'lt', 'lr', 'lz', 'px', 'lc', 'ls']) u[k] = gl.getUniformLocation(prog, k)
  let tex = null, size = 0

  function load(images) {
    size = images[0].naturalWidth || images[0].width
    if (tex) gl.deleteTexture(tex)
    tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex)
    const levels = Math.floor(Math.log2(size)) + 1
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.SRGB8_ALPHA8, size, size, images.length)
    images.forEach((im, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, im))
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  function draw(light, loupe) {
    if (!tex) return
    fit(canvas)
    gl.viewport(0, 0, canvas.width, canvas.height)
    const a = Math.min(9, Math.floor(light) - 1), t = Math.min(1, light - 1 - a)
    gl.uniform1f(u.la, a)
    gl.uniform1f(u.lb, Math.min(9, a + 1))
    gl.uniform1f(u.lt, a === 9 ? 0 : t)
    gl.uniform1f(u.px, 1 / canvas.clientWidth)
    gl.uniform1f(u.lr, loupe ? loupe.r : 0)
    gl.uniform1f(u.lz, loupe ? loupe.zoom : 1)
    gl.uniform2f(u.lc, loupe ? loupe.dx : 0, loupe ? loupe.dy : 0)
    gl.uniform2f(u.ls, loupe ? loupe.sx : 0, loupe ? loupe.sy : 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  return { kind: 'webgl2', canvas, load, draw }
}

// Fallback: cross-fade the two neighbouring photographs (display space, not linear light).
function flat(canvas) {
  const g = canvas.getContext('2d')
  let imgs = []
  function layer(light, sx, sy, sw, dx, dy, dw) {
    const a = Math.min(9, Math.floor(light) - 1), t = a === 9 ? 0 : light - 1 - a
    g.globalAlpha = 1
    g.drawImage(imgs[a], sx, sy, sw, sw, dx, dy, dw, dw)
    if (t > 0.01) {
      g.globalAlpha = t
      g.drawImage(imgs[a + 1], sx, sy, sw, sw, dx, dy, dw, dw)
      g.globalAlpha = 1
    }
  }
  function draw(light, loupe) {
    if (!imgs.length) return
    fit(canvas)
    const W = canvas.width, S = imgs[0].naturalWidth
    layer(light, 0, 0, S, 0, 0, W)
    if (!loupe) return
    const r = loupe.r * W, cx = loupe.dx * W, cy = loupe.dy * W, sw = (2 * loupe.r * S) / loupe.zoom
    g.save()
    g.beginPath()
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.clip()
    layer(light, loupe.sx * S - sw / 2, loupe.sy * S - sw / 2, sw, cx - r, cy - r, 2 * r)
    g.restore()
    g.strokeStyle = 'rgba(255,255,255,.85)'
    g.lineWidth = 2 * (W / canvas.clientWidth)
    g.beginPath()
    g.arc(cx, cy, r, 0, Math.PI * 2)
    g.stroke()
  }
  return { kind: '2d', canvas, load: images => { imgs = images }, draw }
}

function fit(canvas) {
  const w = Math.min(1536, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)))
  if (w && canvas.width !== w) canvas.width = canvas.height = w
}
