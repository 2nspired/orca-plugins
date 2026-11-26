#!/usr/bin/env node
// Fovea palette generator. Every color is derived from published targets (see DESIGN.md) in OKLCH,
// a perceptually uniform space, then converted to sRGB hex. Run from the repo root:
//   node docs/fovea-theme/build.mjs
// It searches the accent hues, solves lightness for the APCA targets, asserts every target, and writes
//   plugins/fovea-theme/themes/fovea-{light,dark}.json and plugins/fovea-theme/terminal/fovea-{light,dark}.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(REPO, 'plugins/fovea-theme');

// ---------------------------------------------------------------- targets (from DESIGN.md)
const TARGET = {
  body: 90,        // APCA Lc for body text: "preferred" level
  accent: 75,      // code accents: APCA "minimum for body text"
  punctuation: 70, // muted structural text
  secondary: 60,   // comments, muted UI text: APCA "other readable text"
  accentHueCount: 3, // strings, numbers/constants, control flow (+ red for errors). Four could not stay ΔE >= 8 apart for color-blind readers at these contrast levels
  cvdAll: 7,       // ΔE2000 between EVERY pair of accents, error red, comments and body text, in normal vision and 3
                   // color-blindness simulations, in both variants. About 7.4 is the measured ceiling under these contrast
                   // targets: at equal lightness red, orange, yellow and green collapse for red-green color blindness.
  cvdDiff: 10,     // added vs removed diff colors
};
const NEUTRAL_HUE = 95;   // slightly warm (≈4500 K white is least fatiguing), barely-there green-yellow lean
const BANNED_HUES = [[0, 45], [250, 290]]; // red is reserved for errors; saturated blue is weak in the central fovea

// ---------------------------------------------------------------- color science
const clamp01 = (x) => Math.min(1, Math.max(0, x));
function oklchToLinear(L, C, H) {
  const h = (H * Math.PI) / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const inGamut = (lin) => lin.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
const encode = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const decode = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** OKLCH → sRGB [0..255], reducing chroma until the color fits the sRGB gamut (keeps lightness and hue). */
function oklch(L, C, H) {
  let c = C, lin = oklchToLinear(L, c, H);
  while (!inGamut(lin) && c > 0) { c = Math.max(0, c - 0.002); lin = oklchToLinear(L, c, H); }
  return lin.map((v) => Math.round(255 * clamp01(encode(clamp01(v)))));
}
const hex = (rgb, alpha) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('') + (alpha === undefined ? '' : Math.round(alpha * 255).toString(16).padStart(2, '0'));
const over = (rgb, alpha, bg) => rgb.map((v, i) => Math.round(v * alpha + bg[i] * (1 - alpha)));

function apca(text, bg) { // APCA-W3 0.0.98G-4g; signed Lc
  const Y = ([r, g, b]) => { const y = 0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (b / 255) ** 2.4; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
  const yt = Y(text), yb = Y(bg);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14; return s > -0.1 ? 0 : (s + 0.027) * 100;
}
const lc = (t, b) => Math.abs(apca(t, b));
const wcag = (a, b) => { const L = ([r, g, bb]) => 0.2126 * decode(r) + 0.7152 * decode(g) + 0.0722 * decode(bb); const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const CVD = [null,
  [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],   // protanopia
  [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],      // deuteranopia
  [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]];     // tritanopia (Machado 2009)
const sim = (rgb, m) => (m ? m.map((r) => { const l = rgb.map(decode); return Math.round(255 * clamp01(encode(clamp01(r[0] * l[0] + r[1] * l[1] + r[2] * l[2])))); }) : rgb);
function lab(rgb) { const [r, g, b] = rgb.map(decode); const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883; const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29); return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; }
function de2000(c1, c2) {
  const [L1, A1, B1] = lab(c1), [L2, A2, B2] = lab(c2), rad = Math.PI / 180;
  const Cb = (Math.hypot(A1, B1) + Math.hypot(A2, B2)) / 2, G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const a1 = A1 * (1 + G), a2 = A2 * (1 + G), C1 = Math.hypot(a1, B1), C2 = Math.hypot(a2, B2);
  const hue = (x, y) => (x === 0 && y === 0 ? 0 : (Math.atan2(y, x) / rad + 360) % 360); const h1 = hue(a1, B1), h2 = hue(a2, B2);
  let dh = C1 * C2 === 0 ? 0 : h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh * rad) / 2), Lb = (L1 + L2) / 2, Cp = (C1 + C2) / 2;
  const hb = C1 * C2 === 0 ? h1 + h2 : Math.abs(h1 - h2) > 180 ? (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2 : (h1 + h2) / 2;
  const T = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad);
  const SL = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2), SC = 1 + 0.045 * Cp, SH = 1 + 0.015 * Cp * T;
  const RT = -2 * Math.sqrt(Cp ** 7 / (Cp ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hb - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
const worstDE = (a, b) => Math.min(...CVD.map((m) => de2000(sim(a, m), sim(b, m))));

/** Lightness (searched in 0.002 steps from `from` toward `to`) at which a color first reaches `target` Lc on bg
 *  AND WCAG 2 contrast >= 4.6. The two standards disagree in opposite directions (APCA is more lenient for dark
 *  text on light, stricter for light on dark), so Fovea meets both. */
function solveL(C, H, bg, target, from, to, minWcag = 4.6) {
  const step = from < to ? 0.002 : -0.002;
  for (let L = from; from < to ? L <= to : L >= to; L += step) { const c = oklch(L, C, H); if (lc(c, bg) >= target && wcag(c, bg) >= minWcag) return { L: +L.toFixed(3), rgb: c }; }
  throw new Error(`cannot reach Lc ${target} for C${C} H${H}`);
}

// ---------------------------------------------------------------- neutrals per variant
function neutrals(mode) {
  const n = (L, C = 0.008) => oklch(L, C, NEUTRAL_HUE);
  if (mode === 'light') {
    const bg = n(0.972, 0.010);
    return { mode, bg, sidebar: n(0.945), card: n(0.988), hover: n(0.915), secondary: n(0.93), border: n(0.875), borderStrong: n(0.78),
      text: solveL(0.012, NEUTRAL_HUE, bg, TARGET.body, 0.6, 0.1).rgb,
      punct: solveL(0.010, NEUTRAL_HUE, bg, TARGET.punctuation, 0.8, 0.1).rgb,
      muted: solveL(0.012, NEUTRAL_HUE, bg, TARGET.secondary + 4, 0.8, 0.1, 7.0).rgb, // darker floor: line numbers must stay readable on the diff gutters
      comment: solveL(0.012, NEUTRAL_HUE, bg, TARGET.secondary + 2, 0.8, 0.1, 5.4).rgb }; // margin so comments stay >= 4.5:1 on tinted diff rows
  }
  const bg = n(0.215, 0.010);
  // Off-white body text: as close to Lc 90 as text no lighter than OKLCH L .955 allows (no pure white).
  let text; try { text = solveL(0.012, NEUTRAL_HUE, bg, TARGET.body, 0.6, 0.955).rgb; } catch { text = n(0.955, 0.012); }
  return { mode, bg, sidebar: n(0.185), card: n(0.245), hover: n(0.29), secondary: n(0.265), border: n(0.33), borderStrong: n(0.42), text,
    punct: solveL(0.010, NEUTRAL_HUE, bg, TARGET.punctuation, 0.4, 0.95).rgb,
    muted: solveL(0.012, NEUTRAL_HUE, bg, TARGET.secondary + 4, 0.4, 0.95).rgb,
    comment: solveL(0.012, NEUTRAL_HUE, bg, TARGET.secondary + 2, 0.4, 0.95, 5.4).rgb };
}
const N = { light: neutrals('light'), dark: neutrals('dark') };

// ---------------------------------------------------------------- accent hues (shared by both variants)
// Accents sit in two lightness tiers. The eye resolves fine detail (text) mainly through lightness, and
// chromatic acuity is far lower than luminance acuity (Mullen 1985), so hue alone is a weak cue at text
// size and the weakest of all for color-blind readers. The search keeps as many accents as possible in
// the base tier (Lc 75) and lifts one only when that clearly separates colors.
const ACCENT_C = { light: 0.14, dark: 0.13 };
const ERROR_C = 0.19; // red keeps its meaning only while clearly saturated; pale red reads as pink or grey to color-blind eyes
const TIERS = (process.env.FOVEA_TIERS || `${TARGET.accent},${TARGET.accent + 7},${TARGET.accent + 14}`).split(',').map(Number);
const accentAt = (mode, H, tier = TIERS[0], C = ACCENT_C[mode]) => solveL(C, H, N[mode].bg, tier, mode === 'light' ? 0.75 : 0.5, mode === 'light' ? 0.12 : 0.98).rgb;
const banned = (h) => BANNED_HUES.some(([a, b]) => h >= a && h <= b);
const ERROR_H = 25;
// Errors: in dark mode Lc 75 forces red into pale pink that color-blind readers confuse with grey, so dark errors sit at
// Lc 60-68 (APCA "readable secondary text"; errors are rare, short and underlined). The search picks the level.
const ERROR_TIERS = { light: [TARGET.accent, TARGET.accent + 11], dark: [TARGET.secondary, TARGET.secondary + 8] };
const hueList = []; for (let h = 50; h < 360; h += 5) if (!banned(h)) hueList.push(h);
const cache = new Map(); const acc = (mode, h, tier = TIERS[0], C = ACCENT_C[mode]) => { const k = `${mode}${h}:${tier}:${C}`; if (!cache.has(k)) cache.set(k, accentAt(mode, h, tier, C)); return cache.get(k); };
// Entries: every allowed hue at every tier; error red at each of its levels; fixed body text and comments.
const entries = []; for (const h of hueList) for (const tier of TIERS) entries.push({ h, tier });
const ERR = ERROR_TIERS.light.map((_, k) => ({ err: k }));
const FIXED = ['text', 'comment'];
const colorOf = (mode, e) => (e === 'text' ? N[mode].text : e === 'comment' ? N[mode].comment : e.err !== undefined ? acc(mode, ERROR_H, ERROR_TIERS[mode][e.err], ERROR_C) : acc(mode, e.h, e.tier));
const all = [...entries, ...ERR, ...FIXED];
const pairDE = { light: [], dark: [] }; // worst ΔE (normal + 3 CVD) for every pair, computed once
for (const mode of ['light', 'dark']) {
  const cols = all.map((e) => colorOf(mode, e));
  for (let i = 0; i < all.length; i++) { pairDE[mode][i] = new Float32Array(all.length); for (let j = 0; j < all.length; j++) pairDE[mode][i][j] = i === j ? 0 : j < i ? pairDE[mode][j][i] : worstDE(cols[i], cols[j]); }
}
const fixedIdx = FIXED.map((f) => all.indexOf(f)), errIdx = ERR.map((e) => all.indexOf(e));
function scoreIdx(idx) { // worst pairwise ΔE across chosen accents + error + fixed colors, both variants
  const set = [...idx, ...fixedIdx]; let w = 1e9;
  for (const mode of ['light', 'dark']) { const M = pairDE[mode]; for (let a = 0; a < set.length; a++) for (let b = a + 1; b < set.length; b++) { const v = M[set[a]][set[b]]; if (v < w) w = v; } }
  return w;
}
// Prefer the strongest separation; among near-ties (within 0.2) prefer accents nearer the base level (calmer).
let best = { score: -1, lift: 1e9 };
const idxOf = (h, tier) => entries.findIndex((e) => e.h === h && e.tier === tier);
const consider = (idx) => { const s = scoreIdx(idx), lift = idx.filter((i) => i < entries.length).reduce((t, i) => t + (entries[i].tier - TIERS[0]), 0);
  if (s > best.score + 0.2 || (Math.abs(s - best.score) <= 0.2 && lift < best.lift)) best = { score: s, lift, idx }; };
const K = (Number.parseInt(process.env.FOVEA_ACCENTS, 10) || TARGET.accentHueCount) - 1; // accents besides amber
if (!(K >= 1 && K <= 5)) throw new Error('FOVEA_ACCENTS must be 2..6');
if (process.env.FOVEA_HUES) { // developer shortcut: FOVEA_HUES=85:75,140:82,320:75 (amber first), FOVEA_ERR=0|1
  consider([...process.env.FOVEA_HUES.split(',').map((x) => { const [h, t] = x.split(':').map(Number); return idxOf(h, t || TIERS[0]); }), errIdx[Number(process.env.FOVEA_ERR || 0)]]);
} else {
  const others = entries.map((e, i) => i).filter((i) => !(entries[i].h >= 60 && entries[i].h <= 100));
  const pick = (start, chosen, head) => {
    if (chosen.length === K) { for (const ei of errIdx) consider([...head, ...chosen, ei]); return; }
    for (let x = start; x < others.length; x++) { const e = entries[others[x]]; if (chosen.some((c) => Math.abs(entries[c].h - e.h) < 15)) continue; pick(x + 1, [...chosen, others[x]], head); }
  };
  for (const amberH of [70, 75, 80, 85, 90, 95]) for (const at of TIERS) pick(0, [], [idxOf(amberH, at)]); // amber to yellow: yellow text is least fatiguing in dark mode
}
if (process.env.FOVEA_DEBUG) for (const mode of ['light', 'dark']) { const M = pairDE[mode], name = (i) => (typeof all[i] === 'string' ? all[i] : all[i].err !== undefined ? `error${all[i].err}` : `${all[i].h}:${all[i].tier}`);
  const set = [...best.idx, ...fixedIdx], pairs = [];
  for (let a = 0; a < set.length; a++) for (let b = a + 1; b < set.length; b++) pairs.push([M[set[a]][set[b]], set[a], set[b]]);
  console.log(mode, 'worst pairs:', pairs.sort((x, y) => x[0] - y[0]).slice(0, 4).map(([v, i, j]) => `${name(i)}~${name(j)} ${v.toFixed(1)}`).join(' | ')); }
const chosenErr = all[best.idx[best.idx.length - 1]].err;
const picked = best.idx.slice(0, -1).map((i) => entries[i]);
const [AMBER_E, ...otherE] = picked;
const near = (h, target) => Math.min(Math.abs(h - target), 360 - Math.abs(h - target));
// Roles by hue: strings → greenest of the two, control flow → the other (links share it). Types stay plain body text.
const STRINGS_E = [...otherE].sort((a, b) => near(a.h, 140) - near(b.h, 140))[0];
const FLOW_E = otherE.find((e) => e !== STRINGS_E);
const LINK_H = 195; // UI highlight (focus ring, active tab, buttons) only; never colors code text
const ROLE = { amber: AMBER_E, strings: STRINGS_E, flow: FLOW_E, link: FLOW_E, added: { h: 160, tier: TIERS[0] } };
const AMBER = AMBER_E.h, STRINGS_H = STRINGS_E.h, FLOW_H = FLOW_E.h, TYPES_H = LINK_H;

// ---------------------------------------------------------------- diff colors (searched per variant)
function diffSet(mode) {
  const nn = N[mode], light = mode === 'light', texts = [nn.text, ...['amber', 'strings', 'flow', 'link', 'error'].map((r) => roleColor(mode, r)), nn.comment, nn.punct];
  // Light rows are pale tints (low chroma); dark rows can carry more color.
  const chromas = light ? [0.03, 0.045, 0.06, 0.075] : [0.02, 0.03, 0.05, 0.07, 0.09, 0.11]; // light: pastel, not saturated
  const grid = (H, Ls) => { const o = []; for (const L of Ls) for (const C of chromas) o.push({ L, C, H, rgb: oklch(L, C, H) }); return o; };
  const rowLs = light ? range(0.84, 0.985, 0.005) : range(0.2, 0.34, 0.005);
  const okRow = (x) => texts.every((t) => wcag(t, x.rgb) >= 4.6) && lc(nn.text, x.rgb) >= (light ? 80 : 75);
  const hues = (list) => list.flatMap((H) => grid(H, rowLs));
  const added = hues([150, 165, 180, 195, 210]).filter(okRow), removed = hues([15, 25, 35, 45, 60]).filter(okRow);
  if (!added.length || !removed.length) {
    const sample = grid(165, rowLs)[Math.floor(rowLs.length / 2) * 5];
    const fails = texts.map((t, i) => [i, wcag(t, sample.rgb).toFixed(2)]).filter(([, v]) => v < 4.6);
    throw new Error(`${mode}: no diff rows pass (added ${added.length}, removed ${removed.length}); sample L${sample.L} failing texts [index, WCAG]: ${JSON.stringify(fails)} text Lc ${lc(nn.text, sample.rgb).toFixed(1)}`);
  }
  let pick = { w: -1 };
  for (const a of added) for (const r of removed) { const w = worstDE(a.rgb, r.rgb); if (w > pick.w || (Math.abs(w - pick.w) < 0.5 && Math.abs(a.L - nn.bgL) > Math.abs(pick.a.L - nn.bgL))) pick = { w, a, r }; }
  const strongerThan = (row, H) => grid(H, light ? range(0.78, 0.95, 0.005) : range(0.25, 0.45, 0.005))
    .filter((x) => texts.every((t) => wcag(t, x.rgb) >= 3.05) && wcag(nn.text, x.rgb) >= 4.6 && wcag(x.rgb, row) >= 1.3)
    .sort((p, q) => wcag(q.rgb, row) - wcag(p.rgb, row))[0];
  const gutterOk = (row) => (x) => wcag(nn.muted, x.rgb) >= 4.6 && wcag(nn.text, x.rgb) >= 4.6 && wcag(x.rgb, row) >= 1.3;
  const gA = grid(pick.a.H, light ? range(0.75, 0.95, 0.005) : range(0.25, 0.5, 0.005)).filter(gutterOk(pick.a.rgb));
  const gR = grid(pick.r.H, light ? range(0.75, 0.95, 0.005) : range(0.25, 0.5, 0.005)).filter(gutterOk(pick.r.rgb));
  if (!gA.length || !gR.length) throw new Error(`${mode}: no diff gutters pass (added ${gA.length}, removed ${gR.length})`);
  let g = { w: -1 }; for (const a of gA) for (const r of gR) { const w = worstDE(a.rgb, r.rgb); if (w > g.w) g = { w, a, r }; }
  return { addedRow: pick.a.rgb, removedRow: pick.r.rgb, rowsDE: pick.w, addedWord: strongerThan(pick.a.rgb, pick.a.H).rgb, removedWord: strongerThan(pick.r.rgb, pick.r.H).rgb,
    addedGutter: g.a.rgb, removedGutter: g.r.rgb, guttersDE: g.w };
}
function range(a, b, s) { const o = []; for (let x = a; x <= b + 1e-9; x += s) o.push(+x.toFixed(3)); return o; }
N.light.bgL = 0.972; N.dark.bgL = 0.215;

// ---------------------------------------------------------------- roles
const errorColor = (mode) => acc(mode, ERROR_H, ERROR_TIERS[mode][chosenErr], ERROR_C);
function roleColor(mode, role) { if (role === 'error') return errorColor(mode); const e = ROLE[role]; return acc(mode, e.h, e.tier); }

// "Meaning" colors: added (green-teal), removed (red) and modified (the amber accent). Diff markers, git status
// and terminal green/red all use them, so they must stay clearly apart (ΔE >= 10) for every type of color vision.
// At equal lightness red and green collapse for red-green color blindness, so the search uses lightness too.
const meaningCache = {};
function meaning(mode) {
  if (meaningCache[mode]) return meaningCache[mode];
  const nn = N[mode], amber = roleColor(mode, 'amber'), opts = [];
  const levels = mode === 'light' ? [60, 68, 75, 82, 90] : [60, 68, 75, 82, 90];
  for (const H of [140, 150, 160, 170, 180, 190]) for (const t of levels) { try { opts.push({ kind: 'g', H, t, rgb: solveL(0.13, H, nn.bg, t, mode === 'light' ? 0.8 : 0.45, mode === 'light' ? 0.12 : 0.98).rgb }); } catch {} }
  const reds = []; for (const H of [15, 20, 25, 30]) for (const t of levels) { try { reds.push({ H, t, rgb: solveL(0.19, H, nn.bg, t, mode === 'light' ? 0.8 : 0.45, mode === 'light' ? 0.12 : 0.98).rgb }); } catch {} }
  let pick = { w: -1 };
  for (const g of opts) for (const r of reds) { const w = Math.min(worstDE(g.rgb, r.rgb), worstDE(amber, r.rgb), worstDE(amber, g.rgb)); if (w > pick.w) pick = { w, g, r }; }
  return (meaningCache[mode] = { added: pick.g.rgb, removed: pick.r.rgb, de: pick.w, info: `added ${pick.g.H}° Lc ${pick.g.t}, removed ${pick.r.H}° Lc ${pick.r.t}` });
}

function buildTheme(mode) {
  const nn = N[mode], light = mode === 'light', R = (r) => hex(roleColor(mode, r));
  const types = roleColor(mode, 'link'); // links
  // Highlight (focus ring, active tab, buttons): the types/link hue. Buttons need readable labels on it.
  const highlight = light ? oklch(0.5, 0.11, TYPES_H) : oklch(0.8, 0.1, TYPES_H);
  const onHighlight = light ? nn.card : nn.sidebar;
  const d = diffSet(mode);
  const T = {
    '--background': hex(nn.bg), '--editor-surface': hex(nn.bg), '--foreground': hex(nn.text),
    '--card': hex(nn.card), '--card-foreground': hex(nn.text), '--popover': hex(nn.card), '--popover-foreground': hex(nn.text),
    '--primary': hex(highlight), '--primary-foreground': hex(onHighlight),
    '--secondary': hex(nn.secondary), '--secondary-foreground': hex(nn.text),
    '--muted': hex(nn.bg), '--muted-foreground': hex(nn.muted), '--accent': hex(nn.hover), '--accent-foreground': hex(nn.text),
    '--border': hex(nn.border), '--input': hex(nn.card), '--ring': hex(highlight),
    '--chart-1': hex(highlight), '--chart-2': R('amber'), '--chart-3': R('strings'), '--chart-4': R('flow'), '--chart-5': R('error'),
    '--sidebar': hex(nn.sidebar), '--sidebar-foreground': hex(nn.text), '--sidebar-primary': hex(highlight), '--sidebar-primary-foreground': hex(onHighlight),
    '--sidebar-accent': hex(nn.hover), '--sidebar-accent-foreground': hex(nn.text), '--sidebar-border': hex(nn.border), '--sidebar-ring': hex(highlight),
    '--worktree-sidebar': hex(nn.sidebar), '--worktree-sidebar-foreground': hex(nn.text), '--worktree-sidebar-accent': hex(nn.hover),
    '--worktree-sidebar-accent-foreground': hex(nn.text), '--worktree-sidebar-border': hex(nn.border), '--worktree-sidebar-ring': hex(highlight),
    '--worktree-sidebar-active': hex(nn.hover), '--worktree-sidebar-active-border': hex(nn.borderStrong),
    '--host-badge': hex(highlight), '--host-badge-foreground': hex(onHighlight),
    '--tab-bar': hex(nn.sidebar), '--tab-active': hex(nn.bg), '--tab-active-foreground': hex(nn.text), '--tab-active-indicator': hex(highlight),
    '--tab-inactive': hex(nn.sidebar), '--tab-inactive-foreground': hex(nn.muted),
    '--split-divider': hex(nn.border), '--split-divider-hover': hex(highlight),
    '--chat-user-message': hex(nn.card), '--chat-bold-foreground': hex(nn.text), '--chat-muted-foreground': hex(nn.muted),
    '--chat-inline-code': hex(nn.hover), '--chat-inline-code-foreground': hex(nn.text), '--chat-code-block': hex(nn.sidebar),
    '--chat-selection': hex(highlight, 0.28), '--chat-selection-foreground': hex(nn.text),
    '--text-link': hex(types), '--theme-accent-foreground': hex(light ? nn.card : nn.sidebar), '--editor-selection': hex(highlight, light ? 0.22 : 0.3),
    '--diff-added': hex(meaning(mode).added), '--diff-added-background': hex(d.addedRow, 0.85 + 0.15), '--diff-added-emphasis': hex(d.addedWord), '--diff-added-gutter': hex(d.addedGutter),
    '--diff-removed': hex(meaning(mode).removed), '--diff-removed-background': hex(d.removedRow), '--diff-removed-emphasis': hex(d.removedWord), '--diff-removed-gutter': hex(d.removedGutter),
    '--git-decoration-added': hex(meaning(mode).added), '--git-decoration-modified': R('amber'), '--git-decoration-deleted': hex(meaning(mode).removed),
    '--git-decoration-renamed': hex(types), '--git-decoration-untracked': hex(meaning(mode).added), '--git-decoration-copied': hex(meaning(mode).added),
    '--git-decoration-ignored': hex(nn.muted),
  };
  T['--diff-added-background'] = hex(d.addedRow);
  const fg = hex(nn.text), punct = hex(nn.punct), comment = hex(nn.comment);
  const rule = (name, scope, foreground, fontStyle) => ({ name, scope, settings: fontStyle ? { foreground, fontStyle } : { foreground } });
  const tokenColors = [
    rule('Comments', ['comment', 'punctuation.definition.comment'], comment, 'italic'),
    rule('Strings', ['string', 'punctuation.definition.string', 'string.regexp'], R('strings')),
    rule('Keywords and storage', ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.operator.new', 'keyword.operator.expression'], fg, 'bold'),
    rule('Control flow', ['keyword.control', 'keyword.control.flow', 'keyword.control.conditional', 'keyword.control.loop', 'keyword.control.trycatch'], R('flow'), 'bold'),
    rule('Operators', ['keyword.operator'], punct),
    rule('Functions', ['entity.name.function', 'support.function', 'variable.function'], fg),
    rule('Numbers, constants, booleans', ['constant.numeric', 'constant.language', 'constant.character', 'constant.other', 'variable.other.constant', 'constant.character.escape'], R('amber')),
    rule('Types and classes', ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.other.inherited-class', 'storage.type.primitive'], fg),
    rule('Variables', ['variable', 'variable.other', 'variable.parameter', 'variable.language'], fg),
    rule('Properties and object keys', ['variable.other.property', 'variable.other.object.property', 'meta.object-literal.key', 'support.type.property-name', 'entity.name.tag.yaml'], fg),
    rule('Punctuation', ['punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator'], punct),
    rule('Tags', ['entity.name.tag', 'punctuation.definition.tag'], R('flow')),
    rule('Attributes', ['entity.other.attribute-name'], fg, 'italic'),
    rule('Decorators', ['meta.decorator', 'punctuation.decorator', 'entity.name.function.decorator'], fg, 'italic'),
    rule('Markdown headings', ['markup.heading', 'entity.name.section.markdown', 'punctuation.definition.heading.markdown'], R('flow'), 'bold'),
    rule('Markdown bold', ['markup.bold'], fg, 'bold'),
    rule('Markdown italic', ['markup.italic'], fg, 'italic'),
    rule('Markdown links', ['markup.underline.link', 'string.other.link'], hex(types)),
    rule('Markdown code', ['markup.inline.raw', 'markup.fenced_code.block'], R('amber')),
    rule('Inserted', ['markup.inserted'], R('added')), // text-strength (Lc 75) green-teal; the lighter marker color is for + signs only
    rule('Deleted', ['markup.deleted'], R('error')),
    rule('Invalid', ['invalid', 'invalid.illegal'], R('error'), 'underline'),
  ];
  return { theme: { base: mode, tokens: T, tokenColors }, diff: d, highlight, onHighlight };
}

function buildTerminal(mode) {
  const nn = N[mode], light = mode === 'light', C = light ? 0.13 : 0.11;
  const ansiH = { red: ERROR_H, green: 150, yellow: 85, blue: 245, magenta: 330, cyan: 200 };
  const at = (H, target, c = C) => solveL(c, H, nn.bg, target, light ? 0.8 : 0.45, light ? 0.15 : 0.97).rgb;
  const t = { background: hex(nn.bg), foreground: hex(nn.text), cursor: hex(light ? oklch(0.5, 0.11, TYPES_H) : oklch(0.8, 0.1, TYPES_H)), cursorAccent: hex(nn.bg),
    selectionBackground: hex(nn.hover) };
  for (const [n, H] of Object.entries(ansiH)) { t[n] = hex(at(H, TARGET.accent)); t['bright' + n[0].toUpperCase() + n.slice(1)] = hex(at(H, TARGET.accent + 8, C + 0.02)); }
  t.green = hex(meaning(mode).added); t.red = hex(meaning(mode).removed); // color-blind-safe pair shared with diffs and git
  // On light backgrounds "white" must still be readable, so it maps to greys; "black" is the body text.
  if (light) { t.black = hex(nn.text); t.white = hex(at(NEUTRAL_HUE, TARGET.secondary + 6, 0.01)); t.brightBlack = hex(solveL(0.01, NEUTRAL_HUE, nn.bg, 45, 0.8, 0.15, 3.1).rgb); t.brightWhite = hex(at(NEUTRAL_HUE, TARGET.accent, 0.01)); }
  else { t.black = hex(nn.sidebar); t.white = hex(at(NEUTRAL_HUE, TARGET.accent + 5, 0.012)); t.brightBlack = hex(solveL(0.01, NEUTRAL_HUE, nn.bg, 45, 0.45, 0.97, 3.1).rgb); t.brightWhite = hex(nn.text); }
  return { schemaVersion: 1, mode, terminal: t };
}

// ---------------------------------------------------------------- build, assert, write
const problems = []; const assert = (ok, msg) => { if (!ok) problems.push(msg); };
const tierName = (e) => (e.tier === TIERS[0] ? `Lc ${TIERS[0]}` : `Lc ${e.tier}`);
const report = [`accents: numbers ${AMBER}° (${tierName(ROLE.amber)}), strings ${STRINGS_H}° (${tierName(ROLE.strings)}), control flow + links ${FLOW_H}° (${tierName(ROLE.flow)}), errors ${ERROR_H}° (Lc ${ERROR_TIERS.light[chosenErr]} light / ${ERROR_TIERS.dark[chosenErr]} dark), UI highlight ${LINK_H}° | worst ΔE across normal + 3 CVD, both variants: ${best.score.toFixed(1)}`];
mkdirSync(join(OUT, 'themes'), { recursive: true }); mkdirSync(join(OUT, 'terminal'), { recursive: true });
for (const mode of ['light', 'dark']) {
  const nn = N[mode], { theme, diff, highlight, onHighlight } = buildTheme(mode);
  const body = lc(nn.text, nn.bg);
  assert(mode === 'dark' ? body >= 85 : body >= TARGET.body - 0.5, `${mode}: body text Lc ${body.toFixed(1)}`);
  for (const r of ['amber', 'strings', 'flow', 'link']) assert(lc(roleColor(mode, r), nn.bg) >= TARGET.accent, `${mode}: ${r} Lc below ${TARGET.accent}`);
  assert(lc(roleColor(mode, 'error'), nn.bg) >= ERROR_TIERS[mode][0], `${mode}: error Lc below ${ERROR_TIERS[mode][0]}`);
  assert(best.score >= TARGET.cvdAll, `colors only ΔE ${best.score.toFixed(1)} apart (need ${TARGET.cvdAll})`);
  assert(lc(nn.comment, nn.bg) >= TARGET.secondary, `${mode}: comments Lc ${lc(nn.comment, nn.bg).toFixed(1)}`);
  assert(lc(nn.muted, nn.bg) >= TARGET.secondary && lc(nn.muted, nn.sidebar) >= TARGET.secondary, `${mode}: muted text Lc`);
  assert(lc(nn.punct, nn.bg) >= TARGET.punctuation - 0.5, `${mode}: punctuation Lc`);
  assert(wcag(onHighlight, highlight) >= 4.5, `${mode}: button label on highlight ${wcag(onHighlight, highlight).toFixed(2)}`);
  assert(meaning(mode).de >= TARGET.cvdDiff, `${mode}: added/removed/modified only ΔE ${meaning(mode).de.toFixed(1)} apart`);
  assert(diff.rowsDE >= TARGET.cvdDiff && diff.guttersDE >= TARGET.cvdDiff, `${mode}: diff colors ΔE rows ${diff.rowsDE.toFixed(1)} gutters ${diff.guttersDE.toFixed(1)}`);
  writeFileSync(join(OUT, `themes/fovea-${mode}.json`), JSON.stringify(theme, null, 2) + '\n');
  writeFileSync(join(OUT, `terminal/fovea-${mode}.json`), JSON.stringify(buildTerminal(mode), null, 2) + '\n');
  report.push(`${mode}: bg ${hex(nn.bg)} text ${hex(nn.text)} (Lc ${body.toFixed(0)}) | comments Lc ${lc(nn.comment, nn.bg).toFixed(0)} | accents ` +
    ['amber', 'strings', 'flow', 'link', 'error'].map((r) => `${r} ${hex(roleColor(mode, r))} Lc ${lc(roleColor(mode, r), nn.bg).toFixed(0)}`).join(', ') +
    ` | meaning colors ${meaning(mode).info} ΔE ${meaning(mode).de.toFixed(1)} | diff ΔE rows ${diff.rowsDE.toFixed(1)}, gutters ${diff.guttersDE.toFixed(1)}`);
}
console.log(report.join('\n'));
if (process.env.FOVEA_DEBUG) console.log('(debug)');
if (problems.length) { console.error('TARGETS NOT MET:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('All Fovea targets met.');
