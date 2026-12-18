// Draws the front page: one full-screen shader, no library. There is one object in it: a drop of clear glass.
// On the opening it lies over a drum covered in how the projects are made: code, data, workflows. The glass shows the finished screens in the same places. At a project it holds the next one. Opening it takes you there.
// Lengths are in window heights, measured from the top left corner.
// It can also draw only the drop, on a small see-through canvas, only the light on the walls, or only the drum, as plain flat screens, which is a fraction of the work: layers.ts puts those together where the whole would be slow.

export type Rect = [x: number, y: number, halfWidth: number, halfHeight: number];
/** One picture of the page. Place 0 is the opening, 1 to n are the projects, n + 1 is the opening again, dim, behind the list. */
export type View = {
  from: number; to: number;
  /** The drum: where its middle is, and how large it is drawn. */
  orbit: [x: number, y: number, size: number];
  /** The drop: where its middle is, its radius, and how far it has opened (0 to 1). */
  drop: [x: number, y: number, r: number]; open: number;
  /** Below 1 the next place fades in over this one, for those who asked for less motion. */
  fade?: number;
  /** How far the glass has emptied (0 to 1), and how bright its rim still is. */
  clear?: number; ghost?: number;
  /** Between these heights it empties by itself, over the text of the opening. */
  spin: number; time: number; pointer: [number, number]; arrive: number; speed: number;
  /** Where each project's picture is. A negative width leaves the picture out and draws the room alone. */
  rects: Rect[];
  glass: Rect[];
};

/** The drum: its radius, how far off the camera is, the screens in one row, and how far each row is turned and moved on from the last. */
export const DRUM = { radius: 2.6, eye: 5.2, around: 18, each: 6, step: 2, lean: 0.37, gap: 0.022 }; // `each`: how many different pictures a row has. The rows above and below it have others, so none is seen twice at once

/** How far the water on the walls has moved when a room is first seen. Its still picture shows this moment: see scripts/light.mjs. */
export const START = 3;

const VERTEX = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }`;

/** `all` is the whole page, `drop` the glass alone, `light` the room without its picture, and `wall` the drum alone. */
type Part = "all" | "drop" | "light" | "wall";
/**
 * What a small canvas has to show: the drum through the glass (`NEAR`), a project (`NEXT`), the drum out of focus (`HALL`), or only the rim.
 * A graphics chip skips what it doesn't need. Without one all of a shader is worked out for every pixel, so each of these is a shader of its own.
 */
export type Kind = "NEAR" | "NEXT" | "HALL" | "RIM" | "WHOLE";
const fragment = (part: Part, kind: Kind) => `#version 300 es
#define ${part.toUpperCase()}
#define ${kind}
precision highp float;
precision highp sampler2DArray;
out vec4 color;
uniform vec2 size;       // of the canvas, in window heights
uniform float tall;      // the canvas in pixels, from top to bottom
uniform float px;        // one pixel
uniform vec2 corner;     // where the canvas starts
uniform float time, spin, open, fade, arrive, speed, ghost;
uniform int slots[${DRUM.around}], inside[${DRUM.around}]; // which picture hangs in each place of a row, and which screen the glass shows there
uniform vec2 pointer;
uniform vec3 drop, orbit;
uniform float clear;     // how far the glass has emptied
uniform ivec2 place;     // the one around the drop and the one inside it; 0 is the drum
uniform bvec2 closing;   // whether the drum is there for the last time, behind the list
uniform vec3 groundA, groundB, room;
uniform vec4 rectA, rectB;
uniform vec4 glass[4];
uniform vec4 nameRect;
uniform sampler2D picA, picB, name;
uniform sampler2DArray ring;

const float PI = 3.14159265;
const float R = ${DRUM.radius.toFixed(3)}, D = ${DRUM.eye.toFixed(3)}, AROUND = ${DRUM.around.toFixed(1)};
vec2 split = vec2(0);         // how far red and blue come apart, where glass is steep
float frost = 0.;
bool focus = false;
float opened() { return fade < 1. ? 0. : open; }

float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec2 slope(vec2 p, vec2 b, float r) { // which way is out
  vec2 q = abs(p) - b + r, s = vec2(p.x < 0. ? -1. : 1., p.y < 0. ? -1. : 1.);
  return s * (q.x > 0. && q.y > 0. ? normalize(q) : q.x > q.y ? vec2(1, 0) : vec2(0, 1));
}

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// The opening: rows of pictures on a great drum, at u from its middle. Every other row turns the other way.
vec3 drum(vec2 u, float zoom) {
  float pitch = pointer.y * .12 + arrive * .35, s = sin(pitch), c = cos(pitch), fp = px / orbit.z * zoom;
  vec3 eye = D * vec3(0, s, c), v = normalize(vec3(u.x, -u.y * c, u.y * s) - eye);
  float A = dot(v.xz, v.xz), B = dot(eye.xz, v.xz), q = B * B - A * (dot(eye.xz, eye.xz) - R * R);
  if (q <= 0.) return room;
  float t = (-B - sqrt(q)) / A, across = fp * t / (D - R);
  vec3 h = eye + v * t;
  float face = max(-dot(h.xz, v.xz) / R, .06), wide = 2. * PI * R / AROUND, high = wide / 1.6;
  float y = h.y / high + .5, row = floor(y), way = mod(row, 2.) * 2. - 1.;
  float turn = (atan(h.x, h.z) + (spin + row * ${DRUM.lean}) * way) / (2. * PI) * AROUND, id = floor(turn);
  vec2 b = vec2(wide, high) * .5 - ${DRUM.gap}, at = vec2(fract(turn) - .5, fract(y) - .5) * vec2(wide, high);
  float d = box(at, b, .011), e = across / face, soft = exp2(frost * 1.5 - .85); // the smaller copy the chip would pick by itself looks soft
  vec2 uv = at / b * .5 + .5;
  int place_ = int(mod(id + row * ${DRUM.step.toFixed(1)}, ${DRUM.each.toFixed(1)}) + ${DRUM.each.toFixed(1)} * mod(row, ${(DRUM.around / DRUM.each).toFixed(1)})), slot = focus ? inside[place_] : slots[place_];
#ifdef ALL
  vec3 pic = textureGrad(ring, vec3(uv.x, 1. - uv.y, slot), vec2(e / b.x * .5, 0) * soft, vec2(0, across / b.y * .5) * soft).rgb;
#else
  vec3 pic = texture(ring, vec3(uv.x, 1. - uv.y, slot), frost * 1.5 - .85).rgb; // the size it works out by itself is wrong only between two pictures, where it is dark. Saying the size costs three times as much in software
#endif
  float light = smoothstep(.08, .8, face);
  pic += smoothstep(.006, .0, -d) * .14;
  return room + (mix(room, pic, light * .96) - room) * smoothstep(e, -e, d);
}

// Slow water, as a slope.
vec2 water(vec2 p, float t) {
  vec2 g = vec2(0);
  float f = 2.1, a = 1.;
  for (int i = 0; i < 4; i++) {
    float th = float(i) * 2.4 + .7;
    vec2 d = vec2(cos(th), sin(th));
    float w = cos(dot(p, d) * f + t * (.5 + .2 * float(i)) + 1.7 * sin(dot(p, d.yx) * f * .55 + t * .3));
    g += d * w * a;
    p += g * .06; f *= 1.75; a *= .62;
  }
  return g;
}

vec3 take(sampler2D t, vec2 uv, vec2 s, float lod) {
  if (dot(s, s) < 1e-9) return textureLod(t, uv, lod).rgb;
  return vec3(textureLod(t, uv + s, lod).r, textureLod(t, uv, lod).g, textureLod(t, uv - s, lod).b);
}

// A project's place: its screen is a slab of glass, in a room lit by that same screen through water.
vec3 project(vec2 p, sampler2D pic, vec4 rect, vec3 ground, float zoom) {
  const float rim = .012;
  vec2 b = abs(rect.zw) + rim, c = rect.xy, tilt = vec2(-pointer.x, pointer.y) * vec2(.16, .12) + vec2(sin(time * .31), cos(time * .23)) * .012;
  float E = 2.1;
  // the slab turns to face the pointer
  vec3 nx = vec3(cos(tilt.x), 0, sin(tilt.x)), ny = vec3(-sin(tilt.x) * sin(tilt.y), cos(tilt.y), cos(tilt.x) * sin(tilt.y)), n = cross(nx, ny);
  vec3 ray = vec3(p - c, -E);
  vec3 h = vec3(0, 0, E) + ray * (-n.z * E / dot(ray, n));
  vec2 l = vec2(dot(h, nx), dot(h, ny));
  float round_ = .011, d = box(l, b, round_), fp = px * zoom;
  vec2 texels = vec2(textureSize(pic, 0));
  float lod = log2(max(texels.x * fp / (2. * b.x), 1e-4)) - .75, haze = log2(texels.x) - (size.x < 1. ? 4.2 : 5.4); // too soft to read anything in

  vec2 g = water(p * 1.15 + vec2(0, time * .03), time * .5);
  vec2 far = (p - c) / b * .5;                     // the picture, large, on the wall behind
  vec2 uv = far * .42 + .5 + g * .055;
  vec3 wall = textureLod(pic, uv, haze).rgb;
  float l0 = dot(wall, vec3(.3, .59, .11)), ridge = pow(max(0., 1. - abs(g.x * .6 + g.y * .5)), 7.);
  float pale = smoothstep(.28, .42, dot(ground, vec3(.3, .59, .11))); // pale rooms carry dark words, so they stay light
  vec3 col = ground * (mix(.74, 1.02, pale) + mix(.42, .1, pale) * l0) + (wall - l0) * .1 + ground * ridge * mix(.43, .2, pale) + ridge * .03;
  float fall = min(length((p - size * .5) / vec2(size.x, 1.)), 1.);
  col *= 1.06 - mix(.38, .14, pale) * fall * fall;
#ifndef LIGHT
  if (rect.z < 0.) return col; // the room alone
  // the slab's shadow in two layers, as real light falls: a tight one where it meets the wall and a faint wide one.
  // Sized by the shorter side of the window, so a phone's narrow picture gets the same shadow as a desktop's.
  float m = min(size.x, 1.);
  float contact = max(box(p - c - vec2(0, .005 * m), b, .02 * m), 0.) / m, ambient = max(box(p - c - vec2(0, .03 * m), b * .97, .05 * m), 0.) / m;
  col *= (1. - mix(.26, .18, pale) * exp(-contact * 70.)) * (1. - mix(.2, .14, pale) * exp(-ambient * mix(11., 22., pale)));

  if (d < fp) {
    // a rim of clear glass round the picture, which bends the wall behind it
    vec2 o = slope(l, b, round_);
    float t = clamp(1. + d / rim, 0., 1.), k = t * t, inner = box(l, b - rim, .003);
    vec3 s = textureLod(pic, uv - o * (.12 + .3 * k) * (1. - t * .4), haze - 1.).rgb;
    s = mix(col * 1.12, s * .55 + ground * .4, .5);
    float shine = dot(o, normalize(vec2(-.55, -.85) + pointer * .8));
    s += k * k * (.1 + .5 * pow(max(shine, 0.), 3.) + .26 * pow(max(-shine, 0.), 4.)) + (1. - t) * .05;
    if (inner < fp) {
      vec2 u = l / (b - rim) * .5 + .5;
      vec4 c4 = textureLod(pic, u, max(lod, 0.) + frost);
      vec3 c = take(pic, u, split / b * .5, max(lod, 0.) + frost) + ground * .8 * (1. - c4.a);
      // a soft reflection slides over the glass as it turns
      float sheen = l.x * .8 + l.y * .5 + pointer.x * .9 - .1;
      c += .03 * smoothstep(.16, 0., abs(sheen)) + .02 * smoothstep(.03, 0., abs(sheen - .24));
      s = mix(s, c, smoothstep(fp, -fp, inner));
    }
    col = mix(col, s, smoothstep(fp, -fp, d));
  }
#endif
  return col;
}

vec3 world(int i, vec2 p, bool a, float zoom) {
#ifndef NEXT
  if (i == 0) {
    bool dim = a ? closing.x : closing.y; // out of focus, except through the glass
    float f = frost;
    if (dim && !focus) frost = max(frost, 2.6);
    vec3 col = drum((p - orbit.xy) / orbit.z, zoom);
    frost = f;
    if (dim) return room + (col - room) * (focus ? .4 : .17);
    // the screens sink into the dark towards the words
    col = mix(col, room, smoothstep(nameRect.y - nameRect.w * 1.5, nameRect.y - nameRect.w * .1, p.y) * .97 * (1. - smoothstep(0., .3, opened())));
    vec2 uv = (p - nameRect.xy) / nameRect.zw * .5 + .5, s = split / nameRect.zw * .5;
    if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return col;
    float lod = log2(zoom), seen = smoothstep(.2, .04, opened());
    vec3 ink = vec3(textureLod(name, uv + s, lod).a, textureLod(name, uv, lod).a, textureLod(name, uv - s, lod).a);
    return mix(col, vec3(.945, .937, .918), ink * seen);
  }
#endif
#if defined(NEAR) || defined(HALL)
  return room;
#elif defined(LIGHT)
  return project(p, picA, rectA, groundA, zoom);
#elif defined(DROP)
  return project(p, picB, rectB, groundB, zoom);
#else
  return a ? project(p, picA, rectA, groundA, zoom) : project(p, picB, rectB, groundB, zoom);
#endif
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, tall - gl_FragCoord.y) * px + corner, p0 = p;
#ifdef LIGHT
  color = vec4(world(place.x, p, true, 1.) + (hash(gl_FragCoord.xy * .37) - .5) / 255., 1);
#else
#ifdef ALL
  float shine = 0., tint = 0., lift = 1.; // lift is the shadow the header's glass lays on the wall
  for (int i = 0; i < 4; i++) {
    vec4 g = glass[i];
    if (g.z <= 0.) continue;
    const float corner = .0105;
    float d = box(p0 - g.xy, g.zw, corner), w = g.w * .55;
    // in two layers, like the pictures': a tight one where it meets the wall and a softer one a little lower
    lift *= (1. - .18 * exp(-max(box(p0 - g.xy - vec2(0, .0011), g.zw, corner), 0.) / .0012)) * (1. - .45 * exp(-max(box(p0 - g.xy - vec2(0, .009), g.zw - .011, corner), 0.) / .006));
    if (d > px) continue;
    float in_ = smoothstep(px, -px, d), t = clamp(1. + d / w, 0., 1.);
    vec2 o = slope(p0 - g.xy, g.zw, w);
    p -= o * t * t * t * g.w * 1.15 * in_;
    split += o * t * t * .0035 * in_;
    frost = 2.6 * in_;
    float s = dot(o, normalize(vec2(-.5, -.85)));
    shine += in_ * smoothstep(-.0034, -.0004, d) * (.09 + .62 * pow(max(s, 0.), 2.) + .32 * pow(max(-s, 0.), 3.)) + in_ * pow(t, 3.) * .1;
    tint = max(tint, in_);
  }
#endif

  vec2 v = p - drop.xy;
  float angle = atan(v.y, v.x), r = drop.z * (1. + speed * .05 * (sin(angle * 3. + time * 2.1) + .6 * sin(angle * 5. - time * 2.7))), d = length(v), s = d / max(r, 1e-5);
  float edge = px * 1.2;
  vec2 way = v / max(d, 1e-4);
  vec3 outer = vec3(0), inner = vec3(0);
  float empty = clear;
#ifdef ALL
  if (d > r - edge || fade < 1. || empty > 0.) {
    // Round it nothing bends. The glass lays a shadow under itself and lets a little light through.
    outer = world(place.x, p, true, 1.);
    float out_ = (d - r) / max(r, .02);
    outer *= 1. - .34 * (1. - empty) * exp(-max(length(v - vec2(0, r * .1)) - r, 0.) / max(r, .02) * 5.) * smoothstep(0., .012, r) * (1. - open);
    if (fade >= 1.) outer += exp(-max(out_, 0.) * 26.) * .16 * (1. - empty) * mix(vec3(1), groundB * 1.6, .4) * smoothstep(0., .012, r);
  }
#endif
  if (d < r + edge) {
    float k = min(s, .9995), rim = pow(k, 7.), through = place.x == 0 ? smoothstep(.0, .1, open) : 1.;
#ifdef NEAR
    through = 0.; // the page's own elements show the next place as this clears
#endif
    split = way * pow(k, 5.) * .009 * (1. - open);
    // On the opening it enlarges what is under it. Towards the rim it draws the surroundings in.
#if defined(ALL) || defined(NEAR)
    if (through < 1.) {
      float bend = .7 + .1 * k * k + .85 * rim;
      focus = true;
      inner = world(0, drop.xy + v * bend, true, bend * (1. + rim * 4.));
    }
#endif
#if !defined(NEAR) && !defined(RIM)
    if (through > 0.) {
      // Inside it the next place is whole, curled at the rim.
      float reach = exp(mix(log(.62), log(drop.z), open)), curl = 1. + .275 * pow(k, 5.) * (1. - smoothstep(.8, 1., open)) / sqrt(1.0001 - k * k);
      vec2 q = mix(size * .5, drop.xy, smoothstep(0., 1., open)) + v / drop.z * reach * curl;
      q = mix(q, p, smoothstep(.86, 1., open));
      inner = mix(inner, world(place.y, q, false, reach / drop.z * curl), through);
    }
#endif
#ifdef DROP
    float line = max(.0035, px * 3.); // it is shown larger than it is drawn, so the line has to keep a few pixels
#else
    float line = .0035;
#endif
    float lip = pow(k, 9.), thin = smoothstep(r - line, r - line * .15, d) * smoothstep(0., .012, r);
    float above = pow(max(dot(way, vec2(-.5, -.86)), 0.), 4.), below = pow(max(dot(way, vec2(.5, .86)), 0.), 6.);
    float light = (lip * (.04 + .42 * above + .2 * below) + thin * (.16 + .5 * above + .3 * below)) * (1. - open) * ghost;
#ifdef DROP
    // Once it opens, the page itself shows through it, which is sharper, and only the light and the shade of the rim are drawn.
    float full = (1. - smoothstep(.015, .09, open)) * (1. - empty), shade = (.5 * pow(k, 22.) + .1 * pow(k, 5.)) * (1. - open) * (1. - empty);
    color = mix(vec4(vec3(light), shade), vec4(inner * (1. - .16 * lip) + light, 1), full) * smoothstep(r + edge, r - edge, d);
#endif
    inner = mix(inner * (1. - .16 * lip * (1. - open)), outer, empty) + light;
  }
#ifdef DROP
  if (d >= r + edge) color = vec4(0);
#else
  vec3 col = mix(inner, outer, smoothstep(r - edge, r + edge, d));
  if (fade < 1.) { // through the next place's colour, so that two screens never lie over each other
    vec3 between = place.y == 0 ? room : groundB * .9;
    col = fade < .5 ? mix(outer, between, smoothstep(0., .5, fade)) : mix(between, inner, smoothstep(.5, 1., fade));
  }
  float lum = dot(col, vec3(.3, .59, .11));
  col = mix(col * lift, mix(vec3(lum), col, 1.25) * .4 + .03, tint * .9) + shine;
  color = vec4(col + (hash(gl_FragCoord.xy * .37) - .5) / 255., 1);
#endif
#endif
}`;

// The drum by itself: its pictures as flat screens, six corners each. No ray is followed and nothing is worked out for a pixel that a corner can know.
const ROWS = 7, MARGIN = 4; // how many rows are ready above and below, and the dark edge round a picture on the drum, which keeps its sides smooth
const WALL = [`#version 300 es
precision highp float;
uniform vec2 size, pointer, corner;
uniform float tall, px, spin, arrive;
uniform vec3 orbit;
uniform int slots[${DRUM.around}];
uniform float open;
out vec3 uv;
out float lit;
void main() {
  const float R = ${DRUM.radius.toFixed(3)}, D = ${DRUM.eye.toFixed(3)}, AROUND = ${DRUM.around.toFixed(1)}, PI = 3.14159265;
  int i = gl_VertexID % 6, k = gl_VertexID / 6 % ${DRUM.around}, r = gl_VertexID / ${DRUM.around * 6} - ${(ROWS - 1) / 2};
  vec2 q = vec2(i == 1 || i == 3 || i == 5 ? 1 : -1, i == 2 || i == 4 || i == 5 ? 1 : -1);
  float row = float(r), way = mod(row, 2.) * 2. - 1., wide = 2. * PI * R / AROUND, high = wide / 1.6, near = R * cos(PI / AROUND);
  float a = (float(k) + .5) / AROUND * 2. * PI - (spin + row * ${DRUM.lean}) * way, pitch = pointer.y * .12 + arrive * .35;
  vec2 b = (vec2(wide, high) * .5 - ${DRUM.gap}) * EDGE;
  vec3 h = vec3(near * sin(a) + cos(a) * q.x * b.x, row * high + q.y * b.y, near * cos(a) - sin(a) * q.x * b.x), e = vec3(0, sin(pitch), cos(pitch));
  float w = D - dot(h, e);
  vec2 p = orbit.xy + D * vec2(h.x, dot(h, vec3(0, -e.z, e.y))) / w * orbit.z, full = vec2(size.x, tall * px);
  float face = -dot(h.xz, normalize(h - D * e).xz) / R;
  lit = smoothstep(.08, .8, face) * .96 * (1. - smoothstep(.22, .48, open)); // all of them sink into the dark as the glass opens
  gl_Position = cos(a) < .2 ? vec4(2, 2, 2, 1) : vec4(((p - corner) / full * 2. - 1.) * vec2(1, -1) * w, 0, w);
  int n = r * ${DRUM.step} + k, m = ${DRUM.each}, g = ${DRUM.around / DRUM.each};
  uv = vec3(q.x * .5 + .5, .5 - q.y * .5, slots[((n % m) + m) % m + m * (((r % g) + g) % g)]);
}`.replace("EDGE", `vec2(${(1 / (1 - (MARGIN * 2) / 1024)).toFixed(5)}, ${(1 / (1 - (MARGIN * 2) / 640)).toFixed(5)})`), `#version 300 es
precision highp float;
precision mediump sampler2DArray;
in vec3 uv;
in float lit;
out vec4 color;
uniform float tall, px;
uniform vec3 room;
uniform vec4 nameRect;
uniform sampler2DArray ring;
void main() {
  // The screens sink into the dark towards the words.
  float y = (tall - gl_FragCoord.y) * px, up = 1. - smoothstep(nameRect.y - nameRect.w * 1.5, nameRect.y - nameRect.w * .1, y);
  color = vec4(mix(room, texture(ring, uv, -.7).rgb, lit * up), 1);
}`] as const;

/** Whether a graphics chip draws the page. Some browsers only admit to having none in the name of the one they make up for it. */
export function hasChip() {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  const info = gl?.getExtension("WEBGL_debug_renderer_info"), name = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl && !/swiftshader|llvmpipe|basic render|software/i.test(name);
}

export type Lens = NonNullable<Awaited<ReturnType<typeof makeLens>>>;

/** Getting a shader ready can take a second or more without a graphics chip. The page carries on meanwhile. It waits for the first of `kinds`, and the others follow one by one. */
export async function makeLens(canvas: HTMLCanvasElement, look: { grounds: string[]; room: string }, part: Part = "all", kinds: Kind[] = ["WHOLE"]) {
  const gl = canvas.getContext("webgl2", { alpha: part === "drop", antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const later = gl.getExtension("KHR_parallel_shader_compile"), programs = new Map<Kind, WebGLProgram>();
  const prepare = async (kind: Kind) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, part === "wall" ? WALL[0] : VERTEX], [gl.FRAGMENT_SHADER, part === "wall" ? WALL[1] : fragment(part, kind)]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    while (later && !gl.isContextLost() && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
    if (gl.isContextLost()) return false;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(kind, gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s)));
      return false;
    }
    return !!programs.set(kind, program);
  };
  if (!(await prepare(kinds[0]))) return null;
  gl.bindVertexArray(gl.createVertexArray());
  // Every shader has its own settings. They are kept here, and one that takes over gets them all.
  type Put = (at: WebGLUniformLocation | null) => void;
  const held = new Map<string, Put>();
  type Used = { kind: Kind; spots: Map<string, WebGLUniformLocation | null> };
  let used = null as Used | null;
  const tell = (name: string, put: Put) => {
    if (!used!.spots.has(name)) used!.spots.set(name, gl.getUniformLocation(programs.get(used!.kind)!, name));
    put(used!.spots.get(name)!);
  };
  const set = (name: string, put: Put) => { held.set(name, put); if (used) tell(name, put); };
  const known = new Map<Kind, Used>();
  const use = (kind: Kind) => {
    if (used?.kind === kind) return true;
    if (!programs.has(kind)) return false;
    if (!known.has(kind)) known.set(kind, { kind, spots: new Map() });
    used = known.get(kind)!;
    gl.useProgram(programs.get(kind)!);
    held.forEach((put, name) => tell(name, put));
    return true;
  };
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const grounds = look.grounds.map(rgb), n = grounds.length;

  const texture = (color?: [number, number, number]) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (color) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...color.map((v) => v * 255), 255]));
    return t;
  };
  const pics = grounds.map((g) => texture(g)), name = texture(), ring = gl.createTexture();
  const cut = document.createElement("canvas");
  let drawn = ""; // what the last picture was made of; an unchanged one isn't drawn again
  // Without a graphics chip the page stands still while it fetches a picture that isn't finished. So the small canvases wait, off the page, until what was asked of them is done.
  let busy: WebGLSync | null = null, begun = part === "all", seen = begun;
  const come = new Set<number>();
  const wait = () => { if (part === "all") return; gl.deleteSync(busy); busy = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); };
  const done = () => { if (busy && gl.getSyncParameter(busy, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(busy); busy = null; } return !busy; };

  ["picA", "picB", "name", "ring"].forEach((s, i) => set(s, (u) => gl.uniform1i(u, i)));
  set("room", (u) => gl.uniform3fv(u, rgb(look.room)));
  use(kinds[0]);
  /** Without a graphics chip the first picture of a shader holds everything up for a tenth of a second or more. So each draws a single pixel ahead of time, while nothing is moving yet. */
  const all = (async () => {
    for (const kind of kinds) {
      if (part === "all" || (!programs.has(kind) && !(await prepare(kind)))) return;
      use(kind);
      gl.viewport(0, 0, 1, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.viewport(0, 0, canvas.width, canvas.height);
      wait();
      while (!gl.isContextLost() && !done()) await new Promise((r) => setTimeout(r, 4));
    }
  })();
  /** Which of its shaders draws this. */
  const which = (v: View): Kind => {
    if (kinds[0] === "WHOLE") return "WHOLE";
    const from = v.from % (n + 1), to = v.to % (n + 1);
    if (part === "light") return from ? "NEXT" : v.from ? "HALL" : kinds[0]; // on the opening it is drawn once, unseen
    return v.open >= 0.09 ? "RIM" : from ? (to ? "NEXT" : "HALL") : "NEAR";
  };

  const back = rgb(look.room);
  gl.clearColor(...back, 1);

  return {
    gl, part,
    /** Once all of its shaders are ready. */
    all,
    /** Whether its first picture is finished, and it can be shown. */
    shown: () => (seen ||= begun && done()),
    /** Whether this project's picture has come, or for the place after the last, the wall. */
    has: (i: number) => come.has(i),
    /** Whether everything asked of it is done. */
    idle: done,
    /** `null` is a picture that couldn't be had. Its place keeps the project's colour. */
    picture(i: number, image: ImageBitmap | null) {
      drawn = "";
      come.add(i);
      if (!image) return;
      gl.bindTexture(gl.TEXTURE_2D, pics[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      wait();
    },
    /** Makes room on the drum for this many pictures, all cut to one shape. */
    room(screens: number, width: number) {
      cut.width = width;
      cut.height = width / 1.6;
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, ring);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(width)) + 1, gl.RGBA8, cut.width, cut.height, screens);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
      const sharp = part !== "wall" && gl.getExtension("EXT_texture_filter_anisotropic");
      if (sharp) gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    },
    /** Puts a picture on the drum, with a colour to stand on where it is see-through. It is seen once `hang` says where. */
    screen(i: number, image: ImageBitmap | null, back: string) {
      const c = cut.getContext("2d")!, { width: W, height: H } = cut, { width, height } = image ?? cut, s = Math.max(W / width, H / height);
      c.save();
      if (part === "wall") { // its round corners and a thin light edge come with the picture
        c.fillStyle = look.room;
        c.fillRect(0, 0, W, H);
        c.beginPath();
        c.roundRect(MARGIN, MARGIN, W - MARGIN * 2, H - MARGIN * 2, W * 0.014);
        c.clip();
      }
      c.fillStyle = back;
      c.fillRect(0, 0, W, H);
      if (image) c.drawImage(image, (W - width * s) / 2, 0, width * s, height * s);
      if (part === "wall") { c.strokeStyle = "rgb(255 255 255 / 0.14)"; c.lineWidth = W / 256; c.stroke(); }
      c.restore();
      gl.activeTexture(gl.TEXTURE3);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, cut);
      gl.activeTexture(gl.TEXTURE0);
      wait();
    },
    /** Says which picture hangs where, outside the glass and in it. */
    hang(slots: number[], inside: number[]) {
      set("slots", (u) => gl.uniform1iv(u, slots));
      set("inside", (u) => gl.uniform1iv(u, inside));
      gl.activeTexture(gl.TEXTURE3);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.activeTexture(gl.TEXTURE0);
      come.add(n);
      drawn = "";
      wait();
    },
    name(image: HTMLCanvasElement, rect: Rect) {
      drawn = "";
      gl.bindTexture(gl.TEXTURE_2D, name);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      set("nameRect", (u) => gl.uniform4fv(u, rect));
    },
    /** `side` makes it a square of that size instead, to be moved about with `frame`. */
    size(width: number, height: number, unit: number, scale: number, side = 0) {
      drawn = "";
      canvas.width = Math.round((side || width) * scale);
      canvas.height = Math.round((side || height) * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      set("size", (u) => gl.uniform2f(u, width / unit, 1));
      set("tall", (u) => gl.uniform1f(u, canvas.height));
      set("px", (u) => gl.uniform1f(u, 1 / unit / scale));
    },
    /** Which part of the window the canvas lies over: its corner, and how much larger than itself it is shown. */
    frame(x: number, y: number, zoom: number, unit: number, scale: number) {
      set("corner", (u) => gl.uniform2f(u, x, y));
      set("px", (u) => gl.uniform1f(u, zoom / unit / scale));
    },
    /** `now` draws it whatever is going on, to be copied in the same breath. */
    draw(v: View, now = false) {
      const key = JSON.stringify(v);
      if (!now && (key === drawn || !done())) return false;
      if (!use(which(v))) return false; // it isn't ready yet, and the last picture stays
      drawn = key;
      [v.from, v.to].forEach((i, k) => {
        const j = Math.min(Math.max(i - 1, 0), n - 1), s = k ? "B" : "A";
        gl.activeTexture(gl.TEXTURE0 + k);
        gl.bindTexture(gl.TEXTURE_2D, pics[j]);
        set(`ground${s}`, (u) => gl.uniform3fv(u, grounds[j]));
        set(`rect${s}`, (u) => gl.uniform4fv(u, v.rects[j]));
      });
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, name);
      gl.activeTexture(gl.TEXTURE0);
      set("place", (u) => gl.uniform2i(u, v.from % (n + 1), v.to % (n + 1)));
      set("closing", (u) => gl.uniform2i(u, +(v.from > n), +(v.to > n)));
      set("drop", (u) => gl.uniform3fv(u, v.drop));
      set("orbit", (u) => gl.uniform3fv(u, v.orbit));
      set("pointer", (u) => gl.uniform2fv(u, v.pointer));
      for (const k of ["open", "spin", "time", "arrive", "speed"] as const) set(k, (u) => gl.uniform1f(u, v[k]));
      set("fade", (u) => gl.uniform1f(u, v.fade ?? 1));
      set("clear", (u) => gl.uniform1f(u, v.clear ?? 0));
      set("ghost", (u) => gl.uniform1f(u, v.ghost ?? 1));
      set("glass", (u) => gl.uniform4fv(u, [...v.glass, ...Array<Rect>(4).fill([0, 0, 0, 0])].slice(0, 4).flat()));
      if (part === "wall") gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, part === "wall" ? ROWS * DRUM.around * 6 : 3);
      if (!begun) { begun = true; wait(); }
      return true;
    },
  };
}
