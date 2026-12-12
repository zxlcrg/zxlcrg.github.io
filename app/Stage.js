"use client";

import { useEffect, useRef } from "react";

// The stage: a few thousand points of light on one fixed canvas.
// Each scene on the page names a shape. The lights spell a word ("Leon",
// "Engineer", "Senior", "Team Lead", "7", "AI + ML", "Rebuilt", the tools, "@") or, for the team,
// fly as comets in formation with one in front. As the page scrolls from one scene
// to the next, every light flies from its place in the first shape to its
// place in the second, leaving a short trail. A click sends a ripple out.
// On arrival the lights start scattered and gather into the first word.
// The second scene is a portrait: the same lights, placed where his
// photograph is light.
// A scene can ask the lights to spell another word (a "stage:word" event):
// in the "7" scene a chosen project's name (Projects.js), in the AI scene
// "Forecast" (AiDetail.js). The word is dropped when the page scrolls on.
// The stage is never quite still: a shine crosses each word now and then, a
// few lights sparkle, seven satellites circle the "7", the comets ride
// a slow swell, the far stars slide past at their own depths, and one sometimes falls.
// Behind it all the sky itself is alive: a field of distant stars turns
// slowly about a pole and twinkles, a few vast clouds of colour drift and
// breathe, and the near motes float by on their own.

const ORDER = ["hello", "me", "engineer", "senior", "lead", "seven", "ai", "rebuilt", "team", "tools", "talk"];
const WORDS = {
  hello: ["Leon"],
  engineer: ["Engineer"],
  senior: ["Senior"],
  lead: ["Team Lead"],
  seven: ["7"],
  ai: ["AI + ML"],
  rebuilt: ["Rebuilt"],
  // the languages he writes in, then the frameworks he builds with most
  tools: ["JavaScript  TypeScript", "PHP  C#  C++", "Angular  Laravel  Node.js"],
  talk: ["@"],
};
// On a narrow screen a long word is set on two lines so it can be larger.
const WORDS_NARROW = {
  lead: ["Team", "Lead"],
  tools: ["JavaScript", "TypeScript", "PHP  C#  C++", "Angular", "Laravel", "Node.js"],
};
const DUST_EVERY = 7; // one light in seven stays behind as a faint star
// The sky behind each scene: how strongly each of the six cloud colours
// shows (0 to 1). Colours not named stay as a faint trace. As the page
// scrolls, one scene's sky melts into the next.
const CLOUD_COLOURS = ["indigo", "blue", "teal", "magenta", "ember", "gold"];
const SKIES = {
  hello: { indigo: 1, magenta: 0.65, gold: 0.5, blue: 0.3 },
  me: { magenta: 0.85, ember: 0.7, indigo: 0.6 },
  engineer: { blue: 1, indigo: 0.7, teal: 0.45 },
  senior: { teal: 0.95, blue: 0.7, indigo: 0.4, gold: 0.25 },
  lead: { magenta: 1, indigo: 0.7, ember: 0.5 },
  seven: { gold: 0.9, ember: 0.75, indigo: 0.5 },
  ai: { teal: 1, blue: 1, indigo: 0.45 },
  rebuilt: { ember: 1, magenta: 0.65, gold: 0.5 },
  team: { indigo: 0.9, gold: 0.7, magenta: 0.45 },
  tools: { blue: 0.85, teal: 0.75, magenta: 0.45 },
  talk: { gold: 1, magenta: 0.65, indigo: 0.6 },
};
const FAINT = 0.1;
const SKY_TURN = 0.006; // radians a second: how fast the galaxy band wheels round
const GATHER_SECONDS = 2.2;

// A small seeded generator, so the stage is the same on every visit.
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bell = (r) => Math.sqrt(-2 * Math.log(1 - r() + 1e-9)) * Math.cos(2 * Math.PI * r());
// "oklch(L C H)" with an alpha added, for gradients.
const faded = (color, a) => color.replace(/\)\s*$/, ` / ${a})`);

// Set words, centred, in the page's display face and return about `want`
// points spread evenly over the letters: a staggered grid, not a random
// scatter, so the strokes come out clean instead of speckled.
function wordPoints(lines, width, height, font, want, r) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(width));
  c.height = Math.max(1, Math.ceil(height));
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return [];
  const leading = lines.length > 1 ? 1.08 : 1;
  // One or two lines may overshoot the box a little (letters rarely fill
  // their full height); a tall stack has to fit inside it exactly.
  let size = (height / (lines.length * leading)) * (lines.length > 2 ? 0.98 : 1.12);
  g.font = `700 ${size}px ${font}`;
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  if (widest > width) size *= width / widest;
  g.font = `700 ${size}px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "black";
  const line = size * leading;
  const top = (height - line * lines.length) / 2;
  lines.forEach((l, k) => g.fillText(l, width / 2, top + line * (k + 0.5)));
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const inked = (x, y) => {
    const px = Math.round(x), py = Math.round(y);
    return px >= 0 && py >= 0 && px < c.width && py < c.height && data[(py * c.width + px) * 4 + 3] > 128;
  };

  // How much of the box the letters cover decides how far apart the points sit.
  let covered = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (inked(x, y)) covered++;
  if (!covered) return [];
  // A staggered grid holds one point per step * step * 0.866 of area.
  const step = Math.max(1.6, Math.sqrt((covered * 4) / (0.866 * want)));
  const pts = [];
  let row = 0;
  for (let y = step / 2; y < c.height; y += step * 0.866, row++) {
    for (let x = (row % 2 ? step : step / 2); x < c.width; x += step) {
      if (inked(x, y)) pts.push([x + (r() - 0.5) * step * 0.22, y + (r() - 0.5) * step * 0.22]);
    }
  }
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts;
}

// Read a photograph as a field of light: many lights where the picture is
// bright (skin, shirt), a thin scatter where the subject is dark (hair,
// suit, glasses), none on the red backdrop. Returns about `want` points,
// each with how bright the picture was there.
function portraitPoints(img, width, height, want, r) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(width));
  c.height = Math.max(1, Math.ceil(height));
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return [];
  g.drawImage(img, 0, 0, c.width, c.height);
  let data;
  try {
    data = g.getImageData(0, 0, c.width, c.height).data;
  } catch {
    return [];
  }
  const lightAt = (x, y) => {
    const px = Math.min(c.width - 1, Math.max(0, Math.round(x)));
    const py = Math.min(c.height - 1, Math.max(0, Math.round(y)));
    const k = (py * c.width + px) * 4;
    const red = data[k], green = data[k + 1], blue = data[k + 2];
    // The backdrop is the only thing in the picture that is red and nothing else.
    if (red > 60 && green < red * 0.42 && blue < red * 0.42) return 0;
    const light = (green * 0.72 + blue * 0.28) / 255;
    // Toward the sides and the foot the picture thins away to nothing, so
    // the portrait dissolves into the sky instead of ending at a straight edge.
    const u = px / c.width, v = py / c.height;
    const side = Math.min(1, Math.min(u, 1 - u) / 0.16);
    const foot = Math.min(1, (1 - v) / 0.24);
    const fade = side * side * (3 - 2 * side) * foot * foot * (3 - 2 * foot);
    return Math.max(0.13, Math.min(1, light * 1.3)) * fade;
  };
  let sum = 0, seen = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { sum += lightAt(x, y); seen++; }
  const mean = sum / Math.max(1, seen);
  if (mean < 0.01) return [];
  // On a staggered grid each place keeps its light with a chance equal to
  // the picture's brightness there, so brightness becomes density.
  const step = Math.max(1.6, Math.sqrt((c.width * c.height * mean) / (0.866 * want)));
  const pts = [];
  let row = 0;
  for (let y = step / 2; y < c.height; y += step * 0.866, row++) {
    for (let x = (row % 2 ? step : step / 2); x < c.width; x += step) {
      const light = lightAt(x, y);
      if (light > 0 && r() < light) pts.push([x + (r() - 0.5) * step * 0.3, y + (r() - 0.5) * step * 0.3, light]);
    }
  }
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts;
}

// Where each shape puts the lights, in pixels, for this viewport.
function buildShapes(w, h, mobile, N, font, face) {
  const stage = mobile
    ? { x: w * 0.06, y: h * 0.13, w: w * 0.88, h: h * 0.36 }
    : { x: w * 0.1, y: h * 0.15, w: w * 0.8, h: h * 0.5 };
  // p: where each light sits. b: how bright. kind: how it moves while the
  // shape is held (0 still, 1 circling the centre, 2 part of a comet, which
  // rides a slow swell). g: which comet. u: unused now, kept for a trailing part.
  const make = () => ({
    p: new Float32Array(N * 2), b: new Float32Array(N),
    kind: new Uint8Array(N), g: new Uint8Array(N), u: new Float32Array(N),
    cx: 0, cy: 0, spin: 0,
  });
  const isDust = (i) => i % DUST_EVERY === 0;
  const lit = N - Math.ceil(N / DUST_EVERY);

  // The faint stars keep one place in every shape.
  const dr = seeded(5);
  const dust = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    dust[i * 2] = dr() * w;
    dust[i * 2 + 1] = dr() * h;
  }
  const settle = (m, i) => {
    m.p[i * 2] = dust[i * 2];
    m.p[i * 2 + 1] = dust[i * 2 + 1];
    m.b[i] = 0.1;
  };

  const shapes = {};

  // the words
  Object.entries(WORDS).forEach(([id, wide], n) => {
    const lines = (mobile && WORDS_NARROW[id]) || wide;
    const r = seeded(101 + n * 17);
    const m = (shapes[id] = make());
    // Single glyphs get a narrower box so they stay a sensible size.
    const glyph = lines.length === 1 && lines[0].length <= 2;
    const bw = glyph ? Math.min(stage.w, stage.h * 0.9) : stage.w;
    const bx = stage.x + (stage.w - bw) / 2;
    // A single glyph is small, so only half the lights draw it; the rest
    // hang round it as a loose cloud, which keeps the glyph from burning white.
    // A glyph also sits a little higher and smaller, clear of the words below it.
    const bh = glyph ? stage.h * 0.86 : stage.h;
    const pts = wordPoints(lines, bw, bh, font, glyph ? Math.round(lit * 0.5) : lit, r);
    const mx = stage.x + stage.w / 2, my = stage.y + bh / 2;
    const seven = glyph && lines[0] === "7";
    if (glyph) { m.cx = mx; m.cy = my; m.spin = seven ? 0.1 : 0.035; }
    let k = 0;
    for (let i = 0; i < N; i++) {
      if (isDust(i) || !pts.length) { settle(m, i); continue; }
      const again = k >= pts.length;
      if (again && glyph) {
        // The lights left over circle the glyph: round the "7" as seven
        // satellites on one orbit (the seven platforms), round any other
        // glyph as a loose cloud.
        const a = r() * Math.PI * 2;
        if (seven && r() < 0.82) {
          const at = (Math.floor(r() * 7) / 7) * Math.PI * 2 - Math.PI / 2;
          m.p[i * 2] = mx + Math.cos(at) * bh * 0.54 + bell(r) * bh * 0.036;
          m.p[i * 2 + 1] = my + Math.sin(at) * bh * 0.54 + bell(r) * bh * 0.036;
          m.b[i] = 0.42 + r() * 0.45;
        } else if (seven) {
          m.p[i * 2] = mx + Math.cos(a) * bh * 0.54 + bell(r) * 1.5;
          m.p[i * 2 + 1] = my + Math.sin(a) * bh * 0.54 + bell(r) * 1.5;
          m.b[i] = 0.15;
        } else {
          const d = bh * (0.46 + Math.abs(bell(r)) * 0.28);
          m.p[i * 2] = mx + Math.cos(a) * d;
          m.p[i * 2 + 1] = my + Math.sin(a) * d;
          m.b[i] = 0.16 + r() * 0.26;
        }
        m.kind[i] = 1;
        k++;
        continue;
      }
      // Once every point has a light, the rest double up just beside one.
      const pt = pts[k++ % pts.length];
      m.p[i * 2] = bx + pt[0] + (again ? (r() - 0.5) * 3 : 0);
      m.p[i * 2 + 1] = stage.y + pt[1] + (again ? (r() - 0.5) * 3 : 0);
      m.b[i] = 0.62 + r() * 0.38;
    }
  });

  // the portrait: his photograph, redrawn in the lights. If the picture
  // cannot be read, the scene falls back to a greeting.
  {
    const r = seeded(71);
    const m = (shapes.me = make());
    const ratio = face ? face.naturalWidth / Math.max(1, face.naturalHeight) : 1;
    const bh = stage.h * (mobile ? 1.0 : 1.12);
    const bw = Math.min(stage.w, bh * ratio);
    const bx = stage.x + (stage.w - bw) / 2;
    const by = stage.y - (bh - stage.h) * 0.55;
    let pts = face ? portraitPoints(face, bw, bh, lit, r) : [];
    const drawn = pts.length > 0;
    if (!drawn) pts = wordPoints(["Hello"], stage.w, stage.h, font, lit, r).map(([x, y]) => [x, y, 1]);
    const ox = drawn ? bx : stage.x, oy = drawn ? by : stage.y;
    let k = 0;
    for (let i = 0; i < N; i++) {
      if (isDust(i) || !pts.length) { settle(m, i); continue; }
      const again = k >= pts.length;
      const pt = pts[k++ % pts.length];
      m.p[i * 2] = ox + pt[0] + (again ? (r() - 0.5) * 3 : 0);
      m.p[i * 2 + 1] = oy + pt[1] + (again ? (r() - 0.5) * 3 : 0);
      m.b[i] = 0.3 + pt[2] * 0.7;
    }
  }

  // the team: comets flying in formation toward the upper right. Leon is
  // the one in front, larger and brighter; eight follow in a V behind him,
  // three of them faint, for a team of 5 to 8. Each has a small sharp head
  // and a straight tail that widens and fades behind it, as a comet's does.
  {
    const r = seeded(43);
    const m = (shapes.team = make());
    const u = Math.min(stage.w / 1.7, stage.h / 1.05);
    const cx = stage.x + stage.w / 2, cy = stage.y + stage.h / 2;
    const heading = -0.12; // radians: to the right, climbing a little
    const fx = Math.cos(heading), fy = Math.sin(heading); // forward
    const sx = -fy, sy = fx; // sideways
    const lead = { x: cx + u * 0.7, y: cy - u * 0.14 };
    const comets = [{ x: lead.x, y: lead.y, head: 0.036, tail: 0.42, share: 0.26, glow: 1 }];
    for (let k = 1; k <= 4; k++) {
      for (const side of [-1, 1]) {
        const faint = k === 4 || (k === 3 && side === 1);
        comets.push({
          // each row sits well behind the last, so no tail runs into the next head
          x: lead.x - fx * k * u * 0.3 + sx * side * k * u * 0.112,
          y: lead.y - fy * k * u * 0.3 + sy * side * k * u * 0.112,
          head: 0.022, tail: 0.24,
          share: faint ? 0.04 : 0.124,
          glow: faint ? 0.32 : 0.85,
        });
      }
    }
    const total = comets.reduce((n, c) => n + c.share, 0);
    for (let i = 0; i < N; i++) {
      if (isDust(i)) { settle(m, i); continue; }
      let pick = r() * total, comet = comets[0], which = 0;
      for (let q = 0; q < comets.length; q++) { comet = comets[q]; which = q; if ((pick -= comet.share) <= 0) break; }
      const rad = u * comet.head;
      m.g[i] = which;
      m.kind[i] = 2;
      if (r() < 0.3) {
        // the head: small and dense
        const d = rad * Math.sqrt(r());
        const a = r() * Math.PI * 2;
        m.p[i * 2] = comet.x + Math.cos(a) * d;
        m.p[i * 2 + 1] = comet.y + Math.sin(a) * d;
        m.b[i] = comet.glow * (0.8 + r() * 0.2);
      } else {
        // the tail: straight back from the head, widening and thinning out
        const t = Math.pow(r(), 1.5);
        const back = t * u * comet.tail;
        const wide = bell(r) * rad * (0.5 + t * 1.9);
        m.p[i * 2] = comet.x - fx * back + sx * wide;
        m.p[i * 2 + 1] = comet.y - fy * back + sy * wide;
        m.b[i] = comet.glow * (0.72 - t * 0.58);
      }
    }
  }

  // Any other word, on request: a chosen project's name. It is set a little
  // smaller and higher than the scene words, to leave room for what is said
  // about it underneath. A long name takes two lines on a narrow screen.
  const spell = (word) => {
    let lines = [word];
    const gaps = [...word].map((ch, i) => (ch === " " ? i : -1)).filter((i) => i > 0);
    if (mobile && gaps.length) {
      const cut = gaps.reduce((best, i) => (Math.abs(i - word.length / 2) < Math.abs(best - word.length / 2) ? i : best), gaps[0]);
      lines = [word.slice(0, cut), word.slice(cut + 1)];
    }
    const r = seeded(211 + word.length * 13 + word.charCodeAt(0));
    const m = make();
    const bh = stage.h * (lines.length > 1 ? 0.86 : 0.78);
    const pts = wordPoints(lines, stage.w, bh, font, lit, r);
    let k = 0;
    for (let i = 0; i < N; i++) {
      if (isDust(i) || !pts.length) { settle(m, i); continue; }
      const again = k >= pts.length;
      const pt = pts[k++ % pts.length];
      m.p[i * 2] = stage.x + pt[0] + (again ? (r() - 0.5) * 3 : 0);
      m.p[i * 2 + 1] = stage.y + pt[1] + (again ? (r() - 0.5) * 3 : 0);
      m.b[i] = 0.62 + r() * 0.38;
    }
    return m;
  };

  return { shapes, spell, glow: { x: stage.x + stage.w / 2, y: stage.y + stage.h / 2, r: Math.max(stage.w, stage.h) * 0.62 } };
}

export default function Stage() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scenes = ORDER.map((id) => document.querySelector(`[data-scene="${id}"]`)).filter(Boolean);
    const texts = scenes.map((s) => s.querySelector(".scene__text"));
    const rail = [...document.querySelectorAll("[data-rail]")];
    const N = window.innerWidth < 960 ? 5200 : 10500;

    // Per-light character: when it leaves, how it curves, how it shimmers,
    // its colour, and where it waits before the first word gathers.
    const r = seeded(7);
    const delay = new Float32Array(N);
    const curve = new Float32Array(N);
    const phase = new Float32Array(N);
    const speed = new Float32Array(N);
    const tone = new Float32Array(N);
    const fromU = new Float32Array(N);
    const fromV = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      delay[i] = r();
      curve[i] = (r() - 0.5) * 0.36;
      phase[i] = r() * Math.PI * 2;
      speed[i] = 0.35 + r() * 0.9;
      tone[i] = r();
      fromU[i] = r() * 1.3 - 0.15;
      fromV[i] = r() * 1.3 - 0.15;
    }
    const X = new Float32Array(N);
    const Y = new Float32Array(N);
    const bucket = new Uint8Array(N);

    let w = 0, h = 0, mobile = false, shapes = null, halo = null;
    let paper = "", gold = "", coral = "", cool = "", ink = "", dustColor = "";
    let cloudColour = {}; // the six cloud colours, read from the page's tokens
    let mist = null, mistCtx = null; // the clouds are painted small here, then stretched over the sky
    let portrait = null; // his photograph, once it has loaded
    let sky = null; // the distant stars: where each sits round the pole, its depth, its twinkle
    let gatherFrom = -1; // when the opening gather began, in seconds
    const pointer = { on: false, x: 0, y: 0 };
    const ripple = { x: 0, y: 0, at: -10 };
    // How the lights are drawn was measured, not guessed: ten thousand
    // circles or stamped pictures a frame held this page near 35 frames a
    // second, small filled squares hold 60, and at two pixels across the
    // eye cannot tell a square from a circle. So each light is a square, and
    // one bright light in three also gets a soft halo stamped from a picture.
    let dots = null; // dots.side[level], dots.alpha[level], dots.halo[tone], dots.glow[colour]
    const sparks = []; // lights that are flaring right now: { i, at }
    // A chosen project's name, spelled over whatever the scene shows.
    // word: the name asked for. from/to: the name being left and the one
    // being formed. change: how far from one to the other. hold: how much
    // the name has taken over from the scene (0 none, 1 fully).
    const named = { scene: null, word: null, from: null, to: null, change: 1, hold: 0, want: 0 };
    let spell = null;
    let lastTime = 0;
    const comet = { x: 0, y: 0, vx: 0, vy: 0, at: -10, next: 3.5 };

    const resize = (force) => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      // Phone browsers resize as their toolbars slide; ignore those small changes.
      if (!force && nw === w && Math.abs(nh - h) < 120) return;
      w = nw;
      h = nh;
      mobile = w < 960;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const css = getComputedStyle(canvas);
      const v = (name) => css.getPropertyValue(name).trim();
      paper = v("--color-paper");
      gold = v("--p-gold");
      coral = v("--p-coral");
      dustColor = v("--p-dust");
      cool = v("--p-cool");
      cloudColour = Object.fromEntries(CLOUD_COLOURS.map((name) => [name, v(`--n-${name}`)]));
      ink = v("--color-ink");
      const makeDot = (color, core, r, haloR) => {
        const R = Math.max(haloR, r + 0.6);
        const size = Math.ceil(R * 2 * dpr) + 2;
        const c = document.createElement("canvas");
        c.width = c.height = size;
        const g = c.getContext("2d");
        const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        const edge = r / R;
        grad.addColorStop(0, faded(color, core));
        if (haloR <= r) {
          grad.addColorStop(edge * 0.8, faded(color, core));
          grad.addColorStop(Math.min(0.999, edge * 1.15), faded(color, 0));
        }
        grad.addColorStop(1, faded(color, 0));
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
        return { img: c, half: R };
      };
      const makeGlow = (color) => {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const g = c.getContext("2d");
        const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        grad.addColorStop(0, faded(color, 1));
        grad.addColorStop(1, faded(color, 0));
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return c;
      };
      const radius = mobile ? [0.7, 0.95, 1.2] : [0.85, 1.1, 1.4];
      const alpha = [0.3, 0.62, 0.95];
      dots = {
        // a square with the same area as a circle of that radius
        side: radius.map((rad) => rad * 1.77),
        alpha,
        dustSide: mobile ? 1.1 : 1.3,
        tones: [gold, coral, cool],
        halo: [gold, coral, cool].map((color) => makeDot(color, 0.11, 0.01, radius[2] * 3.4)),
        glow: Object.fromEntries(
          [gold, coral, cool, ink, ...Object.values(cloudColour)].map((color) => [color, makeGlow(color)])
        ),
      };
      // The clouds are painted on a canvas an eighth the size and stretched:
      // soft shapes lose nothing, and a dozen of them cost almost nothing.
      mist = document.createElement("canvas");
      mist.width = Math.ceil(w / 8);
      mist.height = Math.ceil(h / 8);
      mistCtx = mist.getContext("2d");

      // The distant stars. Most are scattered over a disc wide enough to
      // cover the screen however far the sky has turned, each turning at a
      // speed set by its depth. The rest crowd along one line through the
      // pole and turn together: the band of a galaxy seen edge on.
      {
        const sr = seeded(29);
        const field = mobile ? 420 : 1000;
        const band = mobile ? 320 : 760;
        const count = field + band;
        const px = w * 0.62, py = h * 0.36;
        const reach = Math.hypot(Math.max(px, w - px), Math.max(py, h - py)) * 1.04;
        sky = {
          count, field, px, py, reach,
          r: new Float32Array(count), a: new Float32Array(count), d: new Float32Array(count),
          ph: new Float32Array(count), turn: new Float32Array(count),
        };
        for (let k = 0; k < count; k++) {
          sky.d[k] = sr();
          sky.ph[k] = sr() * Math.PI * 2;
          if (k < field) {
            sky.r[k] = reach * Math.sqrt(sr());
            sky.a[k] = sr() * Math.PI * 2;
            sky.turn[k] = 0.004 + sky.d[k] * 0.009;
          } else {
            const along = (sr() * 2 - 1) * reach;
            const across = bell(sr) * reach * 0.075 * (1 - 0.45 * Math.abs(along) / reach);
            sky.r[k] = Math.hypot(along, across);
            sky.a[k] = Math.atan2(across, along) + 0.5;
            sky.turn[k] = SKY_TURN;
          }
        }
      }
      const built = buildShapes(w, h, mobile, N, v("--font-display"), portrait);
      shapes = built.shapes;
      halo = built.glow;
      spell = built.spell;
      // the screen changed size: set the chosen name again to fit it
      if (named.word) { named.to = spell(named.word); named.from = null; named.change = 1; }
      ctx.globalAlpha = 1;
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, w, h);
    };

    const ease = (v) => v * v * (3 - 2 * v);
    let active = -1;
    let raf = 0;

    const glowAt = (x, y, rad, color, a) => {
      if (a <= 0.002) return;
      ctx.globalAlpha = a;
      ctx.drawImage(dots.glow[color], x - rad, y - rad, rad * 2, rad * 2);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || !shapes) return;
      const quiet = still.matches;
      const time = now / 1000;
      if (gatherFrom < 0) gatherFrom = time;
      const dt = Math.min(0.05, Math.max(0, time - lastTime));
      lastTime = time;
      // A chosen name takes over, or hands back, in a little under a second.
      const pace = quiet ? 100 : 1.25;
      named.hold += Math.sign(named.want - named.hold) * Math.min(Math.abs(named.want - named.hold), dt * pace);
      named.change = Math.min(1, named.change + dt * pace);
      if (named.hold <= 0 && !named.want) { named.from = null; named.to = null; }
      const gather = quiet ? 1 : Math.min(1, (time - gatherFrom) / GATHER_SECONDS);

      // Which scene is on screen, and how far along the way to the next one.
      let a = 0, local = 0;
      for (let i = 0; i < scenes.length; i++) {
        const box = scenes[i].getBoundingClientRect();
        if (box.top <= 1) {
          a = i;
          local = Math.min(1, -box.top / Math.max(1, box.height));
        }
      }
      const b = Math.min(a + 1, scenes.length - 1);
      let t = Math.min(1, Math.max(0, (local - 0.2) / 0.62));
      if (quiet) t = t > 0.5 ? 1 : 0;

      const shown = t > 0.5 ? b : a;
      if (named.want && ORDER[shown] !== named.scene) {
        named.want = 0;
        named.word = null;
        window.dispatchEvent(new Event("stage:release"));
      }
      if (shown !== active) {
        active = shown;
        rail.forEach((link, i) => link.toggleAttribute("data-on", i === active));
      }

      // The words under each shape fade as they scroll up into the lights.
      if (!quiet) {
        for (const el of texts) {
          if (!el) continue;
          const top = el.getBoundingClientRect().top;
          const o = Math.min(1, Math.max(0, (top - h * 0.38) / (h * 0.16)));
          el.style.opacity = o.toFixed(3);
          el.style.transform = `translateY(${((1 - o) * -16).toFixed(1)}px)`;
        }
      }

      const A = shapes[ORDER[a]];
      const B = shapes[ORDER[b]];
      const stagger = 0.5;
      const reach = mobile ? 60 : 120;
      const reach2 = reach * reach;
      const age = time - ripple.at;
      const wave = !quiet && age < 1.4 ? Math.pow(1 - age / 1.4, 2) : 0;
      const front = age * (mobile ? 520 : 760);
      // How the held shapes move: the turn of anything circling, the bob and
      // sway of the team, and where the shine is on its way across the word.
      const turnA = time * A.spin, turnB = time * B.spin;
      const cosA = Math.cos(turnA), sinA = Math.sin(turnA), cosB = Math.cos(turnB), sinB = Math.sin(turnB);
      const bob = mobile ? 3 : 5, sway = mobile ? 5 : 9;
      const shineAt = ((time * 0.17) % 1.9 - 0.45) * w;
      const shineWide = mobile ? 44 : 72;
      const scrolled = window.scrollY;
      // The AI scene is lit cool; this is how much of it is on screen.
      const aiNow = (ORDER[a] === "ai" ? 1 - t : 0) + (a !== b && ORDER[b] === "ai" ? t : 0);

      for (let i = 0; i < N; i++) {
        let ax = A.p[i * 2], ay = A.p[i * 2 + 1];
        let bx = B.p[i * 2], by = B.p[i * 2 + 1];
        if (!quiet) {
          const ka = A.kind[i], kb = B.kind[i];
          if (ka === 1) {
            const ox = ax - A.cx, oy = ay - A.cy;
            ax = A.cx + ox * cosA - oy * sinA;
            ay = A.cy + ox * sinA + oy * cosA;
          } else if (ka) {
            ay += Math.sin(time * 1.3 + A.g[i] * 0.9) * bob;
            if (ka === 3) ax += Math.sin(time * 2.6 - A.u[i] * 5 + A.g[i]) * A.u[i] * sway;
          }
          if (kb === 1) {
            const ox = bx - B.cx, oy = by - B.cy;
            bx = B.cx + ox * cosB - oy * sinB;
            by = B.cy + ox * sinB + oy * cosB;
          } else if (kb) {
            by += Math.sin(time * 1.3 + B.g[i] * 0.9) * bob;
            if (kb === 3) bx += Math.sin(time * 2.6 - B.u[i] * 5 + B.g[i]) * B.u[i] * sway;
          }
        }
        const dx = bx - ax, dy = by - ay;
        let e = t * (1 + stagger) - delay[i] * stagger;
        e = e <= 0 ? 0 : e >= 1 ? 1 : ease(e);
        let x = ax + dx * e;
        let y = ay + dy * e;
        let glow = A.b[i] + (B.b[i] - A.b[i]) * e;
        if (e > 0 && e < 1) {
          // Fly in an arc, not a straight line, and burn brighter on the way.
          const lift = Math.sin(Math.PI * e);
          x -= dy * lift * curve[i];
          y += dx * lift * curve[i];
          glow += lift * 0.22;
        }
        const far = i % DUST_EVERY === 0;
        if (named.hold > 0 && named.to) {
          // A chosen project's name: every light leaves the scene for its
          // place in the name (and, when the choice changes, one name for the next).
          let tx = named.to.p[i * 2], ty = named.to.p[i * 2 + 1], tb = named.to.b[i];
          if (named.from && named.change < 1) {
            let c = named.change * 1.4 - delay[i] * 0.4;
            c = c <= 0 ? 0 : c >= 1 ? 1 : ease(c);
            tx = named.from.p[i * 2] + (tx - named.from.p[i * 2]) * c;
            ty = named.from.p[i * 2 + 1] + (ty - named.from.p[i * 2 + 1]) * c;
            tb = named.from.b[i] + (tb - named.from.b[i]) * c;
            if (c > 0 && c < 1) tb += Math.sin(Math.PI * c) * 0.2;
          }
          let o = named.hold * 1.4 - delay[i] * 0.4;
          o = o <= 0 ? 0 : o >= 1 ? 1 : ease(o);
          const swing = Math.sin(Math.PI * o) * curve[i];
          const nx = tx - x, ny = ty - y;
          x += nx * o - ny * swing;
          y += ny * o + nx * swing;
          glow += (tb - glow) * o + Math.sin(Math.PI * o) * 0.2;
        }
        if (gather < 1) {
          // The opening: each light drifts in from where it was scattered.
          let in0 = gather * 1.6 - delay[i] * 0.6;
          in0 = in0 <= 0 ? 0 : in0 >= 1 ? 1 : ease(in0);
          const sx = fromU[i] * w, sy = fromV[i] * h;
          const k = Math.sin(Math.PI * in0) * curve[i];
          const gx = x - sx, gy = y - sy;
          x = sx + gx * in0 - gy * k;
          y = sy + gy * in0 + gx * k;
          glow *= 0.25 + in0 * 0.75;
        }
        if (!quiet) {
          const s = time * speed[i] + phase[i];
          x += Math.sin(s) * 0.55;
          y += Math.cos(s * 0.8) * 0.55 + Math.sin(x * 0.01 + time * 0.8) * 1.3;
          glow += Math.sin(s * 1.7) * 0.08;
          if (!far) {
            // A band of light crosses the word every few seconds.
            const band = (x + (y - h * 0.4) * 0.45 - shineAt) / shineWide;
            if (band > -2.6 && band < 2.6) glow += Math.exp(-band * band) * 0.42;
          }
          if (pointer.on) {
            const px = x - pointer.x, py = y - pointer.y;
            const d2 = px * px + py * py;
            if (d2 < reach2 && d2 > 0.01) {
              const push = (1 - d2 / reach2) * 0.6;
              x += px * push;
              y += py * push;
              glow += push;
            }
          }
          if (wave > 0) {
            // A click sends one ring outward; lights jump as it passes.
            const rx = x - ripple.x, ry = y - ripple.y;
            const d = Math.sqrt(rx * rx + ry * ry) + 0.01;
            const near = Math.exp(-Math.pow((d - front) / 70, 2));
            const kick = near * wave * 46;
            x += (rx / d) * kick;
            y += (ry / d) * kick;
            glow += near * wave * 0.6;
          }
        }
        if (far && glow < 0.3 && !quiet) {
          // The far stars sit at different depths: they slide as the page
          // scrolls and lean away from the pointer, the near ones most.
          const depth = 0.25 + tone[i] * 0.75;
          x = (((x + time * 7 * depth) % w) + w) % w;
          y = (((y - scrolled * 0.06 * depth - time * 3.5 * depth) % h) + h) % h;
          if (pointer.on) {
            x -= (pointer.x - w / 2) * 0.022 * depth;
            y -= (pointer.y - h / 2) * 0.022 * depth;
          }
        }
        X[i] = x;
        Y[i] = y;
        if (far && glow < 0.3) bucket[i] = 6;
        else {
          const lvl = glow < 0.34 ? 0 : glow < 0.72 ? 1 : 2;
          const warm = x / w + tone[i] * 0.7 - 0.35 > 0.5 ? 1 : 0;
          bucket[i] = warm * 3 + lvl;
        }
      }

      // Fade the last frame instead of wiping it: moving lights leave trails.
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = quiet ? 1 : 0.42;
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, w, h);

      // A soft glow behind the shape, warmer on one scene and redder on the
      // next, and a small pool of light under the pointer.
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1;

      // The clouds. Six great pools of colour wander and breathe, each as
      // strong as this scene's sky asks for, melting toward the next scene's
      // as the page scrolls. Seven more lie along the galaxy band and wheel
      // round with it. All are painted small and stretched over the sky.
      {
        const span = Math.max(w, h);
        const drift = quiet ? 0 : time;
        const skyA = SKIES[ORDER[a]] || {}, skyB = SKIES[ORDER[b]] || {};
        const want = (name) => {
          const from = skyA[name] ?? FAINT, to = skyB[name] ?? FAINT;
          return from + (to - from) * t;
        };
        mistCtx.globalCompositeOperation = "source-over";
        mistCtx.clearRect(0, 0, mist.width, mist.height);
        mistCtx.globalCompositeOperation = "lighter";
        const pool = (x, y, rad, name, strength) => {
          if (strength <= 0.004) return;
          mistCtx.globalAlpha = Math.min(1, strength);
          mistCtx.drawImage(dots.glow[cloudColour[name]], (x - rad) / 8, (y - rad) / 8, rad / 4, rad / 4);
        };
        const clouds = [
          ["indigo", 0.3, 0.031, 0.0, 0.6],
          ["blue", 0.26, 0.043, 2.1, 0.5],
          ["teal", 0.22, 0.037, 4.0, 0.46],
          ["magenta", 0.25, 0.034, 1.1, 0.48],
          ["ember", 0.21, 0.04, 3.2, 0.42],
          ["gold", 0.17, 0.029, 5.4, 0.38],
        ];
        for (const [name, strength, pace, start, size] of clouds) {
          const cx = w * (0.5 + 0.44 * Math.sin(drift * pace + start));
          const cy = h * (0.46 + 0.36 * Math.cos(drift * pace * 0.8 + start * 1.7));
          const rad = span * size * (1 + 0.16 * Math.sin(drift * pace * 1.9 + start));
          pool(cx, cy, rad, name, strength * want(name));
        }
        const lie = 0.5 + drift * SKY_TURN;
        const ax = Math.cos(lie), ay = Math.sin(lie);
        const arm = ["indigo", "magenta", "blue", "gold", "blue", "magenta", "indigo"];
        for (let k = -3; k <= 3; k++) {
          const far = Math.abs(k) / 3;
          const bx = sky.px + ax * k * sky.reach * 0.3;
          const by = sky.py + ay * k * sky.reach * 0.3 - scrolled * 0.02;
          const swell = 1 + 0.1 * Math.sin(drift * 0.11 + k * 1.3);
          pool(bx, by, sky.reach * (0.26 - far * 0.07) * swell, arm[k + 3], (0.2 - far * 0.08) * (0.55 + 0.45 * want(arm[k + 3])));
        }
        // The fading frame keeps what was drawn before, so each frame adds only its share.
        ctx.globalAlpha = (quiet ? 1 : 0.42) * gather;
        ctx.drawImage(mist, 0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      // The distant stars: turning about the pole, the nearer ones a little
      // faster, each twinkling in its own time and leaning from the pointer.
      {
        const lean = pointer.on && !quiet;
        const lx = lean ? (pointer.x - w / 2) * 0.014 : 0;
        const ly = lean ? (pointer.y - h / 2) * 0.014 : 0;
        for (let pass = 0; pass < 2; pass++) {
          ctx.fillStyle = pass ? gold : dustColor;
          for (let k = pass ? 0 : 1; k < sky.count; k++) {
            // one star in six is warm; the rest are cool white
            if ((k % 6 === 0) !== (pass === 1)) continue;
            const depth = sky.d[k];
            const turn = sky.a[k] + (quiet ? 0 : time * sky.turn[k]);
            const sx = sky.px + Math.cos(turn) * sky.r[k] - lx * depth;
            const sy = sky.py + Math.sin(turn) * sky.r[k] - ly * depth - scrolled * 0.02 * depth;
            if (sx < -2 || sx > w + 2 || sy < -2 || sy > h + 2) continue;
            const blink = quiet ? 0.6 : 0.5 + 0.5 * Math.sin(time * (0.5 + depth * 1.9) + sky.ph[k]);
            ctx.globalAlpha = (0.1 + 0.62 * blink * blink) * gather;
            const size = 0.8 + depth * 0.9;
            ctx.fillRect(sx, sy, size, size);
          }
        }
        ctx.globalAlpha = 1;
      }

      // A handful of the near stars are bright ones: each wears a soft halo
      // and a four-point flare that swells and fades as it twinkles.
      {
        const bright = mobile ? 6 : 11;
        const tints = [gold, cool, cloudColour.magenta];
        for (let k = 0; k < bright; k++) {
          const depth = 0.6 + sky.d[k] * 0.4;
          const turn = sky.a[k] + (quiet ? 0 : time * sky.turn[k]);
          const sx = sky.px + Math.cos(turn) * sky.r[k];
          const sy = sky.py + Math.sin(turn) * sky.r[k] - scrolled * 0.02 * depth;
          if (sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30) continue;
          const blink = quiet ? 0.6 : 0.5 + 0.5 * Math.sin(time * (0.45 + k * 0.13) + sky.ph[k]);
          const pulse = 0.35 + 0.65 * blink * blink;
          glowAt(sx, sy, (mobile ? 13 : 20) * (0.8 + depth * 0.4), tints[k % 3], 0.34 * pulse * gather);
          const len = (mobile ? 6 : 10) * pulse * depth;
          ctx.fillStyle = ink;
          ctx.globalAlpha = 0.8 * pulse * gather;
          ctx.fillRect(sx - len, sy - 0.5, len * 2, 1);
          ctx.fillRect(sx - 0.5, sy - len, 1, len * 2);
          ctx.fillRect(sx - 1, sy - 1, 2, 2);
        }
        ctx.globalAlpha = 1;
      }

      const redder = (a % 2) * (1 - t) + (b % 2) * t;
      glowAt(halo.x, halo.y, halo.r, gold, 0.05 * (1 - redder) * (1 - aiNow) * gather);
      glowAt(halo.x, halo.y, halo.r, coral, 0.06 * redder * (1 - aiNow) * gather);
      if (aiNow > 0.01) glowAt(halo.x, halo.y, halo.r, cool, 0.07 * aiNow * gather);
      if (pointer.on && !quiet) glowAt(pointer.x, pointer.y, mobile ? 120 : 210, gold, 0.07);

      const squares = (n, color, a, side) => {
        if (a <= 0.003) return;
        ctx.fillStyle = color;
        ctx.globalAlpha = a;
        const half = side / 2;
        for (let i = 0; i < N; i++) {
          if (bucket[i] === n) ctx.fillRect(X[i] - half, Y[i] - half, side, side);
        }
      };
      // `every`: only one light in that many gets a halo.
      const halos = (n, dot, a, every) => {
        if (a <= 0.003) return;
        ctx.globalAlpha = a;
        const img = dot.img, half = dot.half, size = half * 2;
        for (let i = 0; i < N; i++) {
          if (bucket[i] === n && i % every === 0) ctx.drawImage(img, X[i] - half, Y[i] - half, size, size);
        }
      };
      const [goldTone, coralTone, coolTone] = dots.tones;
      squares(6, dustColor, 0.4, dots.dustSide);
      for (let lvl = 0; lvl < 3; lvl++) {
        // The first tone is always gold; the second is coral, turning cool for the AI scene.
        squares(lvl, goldTone, dots.alpha[lvl], dots.side[lvl]);
        squares(3 + lvl, coralTone, dots.alpha[lvl] * (1 - aiNow), dots.side[lvl]);
        squares(3 + lvl, coolTone, dots.alpha[lvl] * aiNow, dots.side[lvl]);
      }
      halos(2, dots.halo[0], 1, 3);
      halos(5, dots.halo[1], 1 - aiNow, 3);
      halos(5, dots.halo[2], aiNow, 3);

      if (!quiet) {
        // A few of the brightest lights flare for a moment, like a facet catching the light.
        if (sparks.length < (mobile ? 5 : 11) && Math.random() < 0.22) {
          const pick = Math.floor(Math.random() * N);
          if (bucket[pick] !== 6 && bucket[pick] % 3 === 2) sparks.push({ i: pick, at: time });
        }
        ctx.fillStyle = ink;
        for (let k = sparks.length - 1; k >= 0; k--) {
          const life = (time - sparks[k].at) / 0.9;
          if (life >= 1) { sparks.splice(k, 1); continue; }
          const s = Math.sin(Math.PI * life);
          const len = (mobile ? 6 : 10) * s;
          const sx = X[sparks[k].i], sy = Y[sparks[k].i];
          ctx.globalAlpha = 0.85 * s;
          ctx.fillRect(sx - len, sy - 0.5, len * 2, 1);
          ctx.fillRect(sx - 0.5, sy - len, 1, len * 2);
        }

        // Now and then a star falls across the upper sky; the fading frame draws its tail.
        if (time > comet.next) {
          const angle = 0.32 + Math.random() * 0.3;
          const pace = mobile ? 560 : 950;
          comet.x = w * (0.05 + Math.random() * 0.6);
          comet.y = h * (0.04 + Math.random() * 0.2);
          comet.vx = Math.cos(angle) * pace;
          comet.vy = Math.sin(angle) * pace;
          comet.at = time;
          comet.next = time + 4 + Math.random() * 6;
        }
        const flight = (time - comet.at) / 0.85;
        if (flight >= 0 && flight < 1) {
          ctx.fillStyle = ink;
          const shine = Math.sin(Math.PI * flight);
          // the head, and behind it a tail of ever fainter, ever smaller points
          for (let q = 0; q < 9; q++) {
            const back = flight * 0.85 - q * 0.011;
            if (back < 0) break;
            const size = 2.2 - q * 0.2;
            ctx.globalAlpha = shine * 0.9 * (1 - q / 9);
            ctx.fillRect(comet.x + comet.vx * back - size / 2, comet.y + comet.vy * back - size / 2, size, size);
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      pointer.on = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => (pointer.on = false);
    const onDown = (e) => {
      if (e.target.closest?.("a, button")) return;
      ripple.x = e.clientX;
      ripple.y = e.clientY;
      ripple.at = performance.now() / 1000;
    };
    const onResize = () => resize(false);
    const onWord = (e) => {
      const word = typeof e.detail === "string" && e.detail ? e.detail : null;
      if (!word || !spell) {
        named.want = 0;
        named.word = null;
        return;
      }
      if (word === named.word) return;
      // Already showing a name: glide from it to the new one. Otherwise rise from the scene.
      const showing = named.hold > 0.05 && named.to;
      named.from = showing ? named.to : null;
      named.change = showing ? 0 : 1;
      named.to = spell(word);
      named.word = word;
      // remember which scene asked, so the word is dropped when the page leaves it
      named.scene = ORDER[Math.max(0, active)];
      named.want = 1;
    };

    // The words are set in the page's display face, so wait for it (briefly)
    // before building anything: the lights then gather once, into the right letters.
    let alive = true;
    const picture = new Image();
    picture.src = "/portrait.jpg";
    const fontsIn = Promise.all([
      document.fonts?.load('700 48px "Clash Display"') ?? Promise.resolve(),
      document.fonts?.ready ?? Promise.resolve(),
      // the portrait scene needs the photograph as much as the words need the face
      picture.decode().then(() => { portrait = picture; }).catch(() => {}),
    ]).catch(() => {});
    const patience = new Promise((done) => setTimeout(done, 1800));
    let fontsLate = true;
    fontsIn.then(() => {
      // If the face arrives after the wait ran out, set the words again in it.
      if (alive && shapes && fontsLate) resize(true);
    });
    Promise.race([fontsIn.then(() => (fontsLate = false)), patience]).then(() => {
      if (!alive) return;
      resize(true);
      raf = requestAnimationFrame(frame);
    });

    window.addEventListener("resize", onResize);
    window.addEventListener("stage:word", onWord);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("stage:word", onWord);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
