#!/usr/bin/env node
// Checks an Orca theme plugin against Orca's theme rules, image rules, WCAG 2.2 contrast and color-blindness simulation.
// Usage (from the repo root):  node scripts/verify-theme.mjs plugins/<name>
import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

if (!process.argv[2]) {
  console.error('Usage: node scripts/verify-theme.mjs plugins/<name>');
  process.exit(2);
}
const ROOT = resolve(process.argv[2]);
const failures = [];
let passed = 0;
let PREFIX = ''; // set to "[Theme title] " when a plugin contributes several themes
const fail = (message) => failures.push(PREFIX + message);
const check = (ok, message) => (ok ? passed++ : fail(message));

// Copied from Orca 1.4.277: out/shared/plugins/artifacts/plugin-theme-artifact.js (PLUGIN_APP_THEME_TOKENS).
// Orca drops any token name not on this list without telling you.
const ALLOWED = new Set(['--background', '--editor-surface', '--foreground', '--card', '--card-foreground', '--popover', '--popover-foreground', '--primary', '--primary-foreground', '--secondary', '--secondary-foreground', '--muted', '--muted-foreground', '--accent', '--accent-foreground', '--border', '--input', '--ring', '--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--sidebar', '--sidebar-foreground', '--sidebar-primary', '--sidebar-primary-foreground', '--sidebar-accent', '--sidebar-accent-foreground', '--sidebar-border', '--sidebar-ring', '--worktree-sidebar', '--worktree-sidebar-foreground', '--worktree-sidebar-accent', '--worktree-sidebar-accent-foreground', '--worktree-sidebar-border', '--worktree-sidebar-ring', '--worktree-sidebar-active', '--worktree-sidebar-active-border', '--host-badge', '--host-badge-foreground', '--tab-bar', '--tab-active', '--tab-active-foreground', '--tab-active-indicator', '--tab-inactive', '--tab-inactive-foreground', '--split-divider', '--split-divider-hover', '--chat-user-message', '--chat-bold-foreground', '--chat-muted-foreground', '--chat-inline-code', '--chat-inline-code-foreground', '--chat-code-block', '--chat-selection', '--chat-selection-foreground', '--text-link', '--theme-accent-foreground', '--editor-selection', '--diff-added', '--diff-added-background', '--diff-added-emphasis', '--diff-added-gutter', '--diff-removed', '--diff-removed-background', '--diff-removed-emphasis', '--diff-removed-gutter', '--git-decoration-added', '--git-decoration-modified', '--git-decoration-deleted', '--git-decoration-renamed', '--git-decoration-untracked', '--git-decoration-copied', '--git-decoration-ignored']);
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/;
const FONT_STYLE = /^(italic|bold|underline|strikethrough)( (italic|bold|underline|strikethrough))*$/;
const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const ANSI_ALL = [...ANSI, ...ANSI.map((c) => `bright${c[0].toUpperCase()}${c.slice(1)}`)];
const TERMINAL_KEYS = ['background', 'foreground', 'cursor', 'cursorAccent', 'selectionBackground', ...ANSI_ALL];

// ---- color math (WCAG 2.x) ----
export function hexToRgba(hex) {
  let h = hex.slice(1);
  if (h.length <= 4) h = [...h].map((c) => c + c).join('');
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
}
export function blend(fg, bg) {
  const mix = (f, b) => Math.round(f * fg.a + b * (1 - fg.a));
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 };
}
export function luminance({ r, g, b }) {
  const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---- APCA (Accessible Perceptual Contrast Algorithm), APCA-W3 0.0.98G-4g constants ----
// Perceptual lightness contrast, the WCAG 3 candidate. Unlike the WCAG 2 ratio it treats dark-on-light
// and light-on-dark differently. Returns Lc: positive for dark text on light, negative for light on dark.
export function apcaLc(text, background) {
  const Y = ({ r, g, b }) => {
    let y = 0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (b / 255) ** 2.4;
    return y < 0.022 ? y + (0.022 - y) ** 1.414 : y;
  };
  const yt = Y(text), yb = Y(background);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}
function minApca(label, fgHex, bgHex, min, overHex) {
  if (!HEX.test(fgHex ?? '') || !HEX.test(bgHex ?? '') || (overHex && !HEX.test(overHex))) return fail(`apca ${label}: missing or invalid color`);
  let bg = hexToRgba(bgHex);
  if (overHex) bg = blend(bg, hexToRgba(overHex));
  const lc = Math.abs(apcaLc(blend(hexToRgba(fgHex), bg), bg));
  check(lc >= min, `apca ${label}: Lc ${lc.toFixed(1)} < ${min} (${fgHex} on ${bgHex})`);
}

function readJson(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) {
    fail(`${rel} is missing`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    fail(`${rel} is not valid JSON: ${e.message}`);
    return null;
  }
}

function minContrast(label, fgHex, bgHex, min, overHex) {
  if (!HEX.test(fgHex ?? '') || !HEX.test(bgHex ?? '') || (overHex && !HEX.test(overHex))) {
    fail(`contrast ${label}: missing or invalid color`);
    return;
  }
  let bg = hexToRgba(bgHex);
  if (overHex) bg = blend(bg, hexToRgba(overHex)); // translucent surface laid over an opaque one
  const fg = blend(hexToRgba(fgHex), bg);
  const ratio = contrast(fg, bg);
  check(ratio >= min, `contrast ${label}: ${ratio.toFixed(2)} < ${min} (${fgHex} on ${bgHex}${overHex ? ` over ${overHex}` : ''})`);
}

// ---- manifest ----
const manifest = readJson('orca-plugin.json');
if (manifest) {
  check(manifest.manifestVersion === 2, 'manifest: manifestVersion must be 2');
  check(manifest.execution === 'data', 'manifest: execution must be "data"');
  check(manifest.engines?.orca === '>=1.4.246', 'manifest: engines.orca must be ">=1.4.246"');
  check(Array.isArray(manifest.capabilities) && manifest.capabilities.length === 0, 'manifest: capabilities must be []');
  check(manifest.id === basename(ROOT), `manifest: id "${manifest.id}" must match the folder name "${basename(ROOT)}"`);
  for (const kind of ['themes', 'terminalThemes']) {
    const list = manifest.contributes?.[kind];
    check(Array.isArray(list) && list.length > 0, `manifest: contributes.${kind} must list at least one entry`);
    for (const entry of list ?? []) check(existsSync(join(ROOT, entry.path ?? '')), `manifest: ${kind} path "${entry.path}" does not exist`);
  }
}

// ---- store images (Orca 1.4.277, shared/plugins/images/plugin-image-fields.js) ----
// Orca rejects images outside these limits when a plugin is listed in the marketplace.
const IMAGE_RULES = {
  cover: { maxBytes: 1024 * 1024, minWidth: 800, minHeight: 500 },
  screenshot: { maxBytes: 1536 * 1024, minWidth: 1280, minHeight: 800 },
};
function pngSize(path) {
  const b = readFileSync(path);
  if (b.toString('ascii', 1, 4) !== 'PNG') return null;
  return { bytes: b.length, width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}
function checkImage(kind, entry, label) {
  check(typeof entry?.alt === 'string' && entry.alt.length > 0, `${label}: needs alt text`);
  const path = join(ROOT, entry?.path ?? '');
  if (!entry?.path || !existsSync(path)) return fail(`${label}: file "${entry?.path}" does not exist`), 0;
  const info = pngSize(path);
  if (!info) return fail(`${label}: must be a PNG`), 0;
  const rule = IMAGE_RULES[kind];
  check(info.bytes <= rule.maxBytes, `${label}: ${info.bytes} bytes is over ${rule.maxBytes}`);
  check(info.width >= rule.minWidth && info.height >= rule.minHeight, `${label}: ${info.width}x${info.height} is under ${rule.minWidth}x${rule.minHeight}`);
  check(Math.max(info.width, info.height) <= 4096, `${label}: longest side over 4096px`);
  return info.bytes;
}
if (manifest) {
  check(manifest.cover !== undefined, 'manifest: cover image must be set');
  let total = manifest.cover ? checkImage('cover', manifest.cover, 'cover') : 0;
  const shots = manifest.screenshots ?? [];
  check(Array.isArray(shots) && shots.length >= 1 && shots.length <= 6, 'manifest: screenshots must list 1 to 6 images');
  for (const [i, shot] of shots.entries()) total += checkImage('screenshot', shot, `screenshots[${i}]`);
  check(total <= 8 * 1024 * 1024, `images: ${total} bytes total is over 8 MB`);
}

// ---- color blindness ----
// Simulates protanopia, deuteranopia and tritanopia (Machado, Oliveira & Fernandes 2009, full
// severity) and measures how different two colors still look (CIEDE2000). Colors that carry
// meaning (added vs removed, terminal green vs red) need ΔE >= 10, clearly different at a glance.
// Code colors need ΔE >= 8 between each pair of the six main categories, so keywords, strings,
// functions, numbers, types and properties stay apart for color-blind readers too.
const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const toLinear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
function simulate({ r, g, b }, matrix) {
  const l = [r, g, b].map(toLinear);
  const [R, G, B] = matrix.map((row) => toGamma(row[0] * l[0] + row[1] * l[1] + row[2] * l[2]));
  return { r: R, g: G, b: B, a: 1 };
}
function toLab({ r, g, b }) {
  const [R, G, B] = [r, g, b].map(toLinear);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
export function deltaE2000(c1, c2) {
  const [L1, A1, B1] = toLab(c1), [L2, A2, B2] = toLab(c2), rad = Math.PI / 180;
  const Cb = (Math.hypot(A1, B1) + Math.hypot(A2, B2)) / 2, G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const a1 = A1 * (1 + G), a2 = A2 * (1 + G), C1 = Math.hypot(a1, B1), C2 = Math.hypot(a2, B2);
  const hue = (x, y) => (x === 0 && y === 0 ? 0 : (Math.atan2(y, x) / rad + 360) % 360);
  const h1 = hue(a1, B1), h2 = hue(a2, B2);
  let dh = C1 * C2 === 0 ? 0 : h2 - h1;
  if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh * rad) / 2);
  const Lb = (L1 + L2) / 2, Cp = (C1 + C2) / 2;
  const hb = C1 * C2 === 0 ? h1 + h2 : Math.abs(h1 - h2) > 180 ? (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2 : (h1 + h2) / 2;
  const T = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad);
  const SL = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2), SC = 1 + 0.045 * Cp, SH = 1 + 0.015 * Cp * T;
  const RT = -2 * Math.sqrt(Cp ** 7 / (Cp ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hb - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
function distinguishable(label, hexA, hexB, min, overHex) {
  if (![hexA, hexB, overHex].filter(Boolean).every((h) => HEX.test(h))) return fail(`[cvd] ${label}: missing or invalid color`);
  const paint = (h) => (overHex ? blend(hexToRgba(h), hexToRgba(overHex)) : hexToRgba(h));
  const [a, b] = [paint(hexA), paint(hexB)];
  for (const [type, matrix] of Object.entries(CVD)) {
    const d = deltaE2000(simulate(a, matrix), simulate(b, matrix));
    check(d >= min, `[cvd] ${label} with ${type}: ΔE ${d.toFixed(1)} < ${min} (${hexA} vs ${hexB})`);
  }
}

// ---- per theme: app + syntax, terminal, color blindness ----
function checkThemePair(themeEntry, terminalEntry) {
const theme = themeEntry ? readJson(themeEntry.path) : null;
const t = theme?.tokens ?? {};
if (theme) {
  check(theme.base === 'dark' || theme.base === 'light', 'theme: base must be "dark" or "light"');
  check(t['--background'] && t['--foreground'], 'theme: --background and --foreground are required');
  for (const [name, value] of Object.entries(t)) {
    check(ALLOWED.has(name), `theme: "${name}" is not a token Orca knows`);
    check(HEX.test(value), `theme: ${name} value "${value}" must be lowercase hex`);
  }
  const missing = [...ALLOWED].filter((name) => !(name in t));
  check(missing.length === 0, `theme: tokens not set (would fall back to Orca defaults): ${missing.join(', ')}`);
  check(Array.isArray(theme.tokenColors) && theme.tokenColors.length > 0, 'theme: tokenColors must be a non-empty array');
  for (const [i, rule] of (theme.tokenColors ?? []).entries()) {
    const label = `tokenColors[${i}] (${rule.name ?? 'unnamed'})`;
    const scopeOk = typeof rule.scope === 'string' ? rule.scope.length > 0 : Array.isArray(rule.scope) && rule.scope.length > 0;
    check(scopeOk, `${label}: scope must be a string or non-empty array`);
    check(HEX.test(rule.settings?.foreground ?? ''), `${label}: settings.foreground must be lowercase hex`);
    if (rule.settings?.fontStyle !== undefined) check(FONT_STYLE.test(rule.settings.fontStyle), `${label}: bad fontStyle "${rule.settings.fontStyle}"`);
    minContrast(`${label} on --editor-surface`, rule.settings?.foreground, t['--editor-surface'], 4.5);
    // Code stays readable inside diffs: full contrast on changed rows, 3:1 on changed-word highlights.
    for (const side of ['added', 'removed']) {
      minContrast(`${label} on --diff-${side}-background`, rule.settings?.foreground, t[`--diff-${side}-background`], 4.5, t['--editor-surface']);
      minContrast(`${label} on --diff-${side}-emphasis`, rule.settings?.foreground, t[`--diff-${side}-emphasis`], 3, t['--editor-surface']);
    }
  }

  const text = [
    ['--foreground', '--background'], ['--foreground', '--editor-surface'], ['--foreground', '--card'],
    ['--foreground', '--sidebar'], ['--foreground', '--tab-active'], ['--muted-foreground', '--background'],
    ['--muted-foreground', '--sidebar'], ['--sidebar-foreground', '--sidebar'],
    ['--tab-inactive-foreground', '--tab-inactive'], ['--primary-foreground', '--primary'],
  ];
  for (const [fg, bg] of text) minContrast(`${fg} on ${bg}`, t[fg], t[bg], 4.5);
  for (const surface of ['--editor-selection', '--diff-added-background', '--diff-removed-background', '--diff-added-emphasis', '--diff-removed-emphasis']) {
    minContrast(`--foreground on ${surface}`, t['--foreground'], t[surface], 4.5, t['--editor-surface']);
  }

  // Pairs Orca's renderer checks at paint time (Orca 1.4.277, renderer/assets/chat-selection-mix-*.js).
  // A token that fails its pair is silently replaced with Orca's default, so a passing JSON parse isn't enough.
  const paintText = [
    ['--card-foreground', '--card'], ['--popover-foreground', '--popover'], ['--secondary-foreground', '--secondary'],
    ['--muted-foreground', '--muted'], ['--accent-foreground', '--accent'], ['--sidebar-primary-foreground', '--sidebar-primary'],
    ['--sidebar-accent-foreground', '--sidebar-accent'], ['--worktree-sidebar-foreground', '--worktree-sidebar'],
    ['--worktree-sidebar-accent-foreground', '--worktree-sidebar-accent'], ['--tab-active-foreground', '--tab-inactive'],
    ['--text-link', '--editor-surface'], ['--theme-accent-foreground', '--text-link'],
  ];
  for (const [fg, bg] of paintText) minContrast(`[paint] ${fg} on ${bg}`, t[fg], t[bg], 4.5);
  minContrast('[paint] --worktree-sidebar-foreground on --worktree-sidebar-active', t['--worktree-sidebar-foreground'], t['--worktree-sidebar-active'], 4.5, t['--worktree-sidebar']);
  minContrast('[paint] --host-badge-foreground on --host-badge', t['--host-badge-foreground'], t['--host-badge'], 4.5, t['--worktree-sidebar']);
  for (const d of ['added', 'modified', 'deleted', 'renamed', 'untracked', 'copied', 'ignored']) {
    minContrast(`[paint] --git-decoration-${d} on --sidebar`, t[`--git-decoration-${d}`], t['--sidebar'], 3);
  }
  // Focus rings and the active-tab indicator: WCAG 2.2 asks 3:1 for focus indicators and UI
  // components (1.4.11, 2.4.13). Orca itself only drops them below 2:1, so this is stricter.
  for (const [mark, bg] of [['--ring', '--background'], ['--sidebar-ring', '--sidebar'], ['--worktree-sidebar-ring', '--worktree-sidebar'], ['--tab-active-indicator', '--tab-active'], ['--tab-active-indicator', '--sidebar']]) {
    minContrast(`[wcag] ${mark} vs ${bg}`, t[mark], t[bg], 3);
  }
  // Orca paints chat on a canvas of 5% foreground mixed into the background.
  if (HEX.test(t['--foreground'] ?? '') && HEX.test(t['--background'] ?? '')) {
    const canvas = blend({ ...hexToRgba(t['--foreground']), a: 0.05 }, hexToRgba(t['--background']));
    const canvasHex = `#${[canvas.r, canvas.g, canvas.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    for (const [fg, bg] of [['--chat-bold-foreground', '--chat-user-message'], ['--chat-inline-code-foreground', '--chat-inline-code'], ['--chat-muted-foreground', '--chat-code-block'], ['--chat-selection-foreground', '--chat-selection']]) {
      minContrast(`[paint] ${fg} on ${bg} over chat canvas`, t[fg], t[bg], 4.5, canvasHex);
    }
    minContrast('[paint] --chat-muted-foreground on chat canvas', t['--chat-muted-foreground'], canvasHex, 4.5);
  }

  // Roles Orca gives these tokens beyond their named pair (found by the review):
  // --secondary is a neutral surface (outline buttons, key hints) carrying normal and muted text.
  minContrast('[role] --foreground on --secondary', t['--foreground'], t['--secondary'], 4.5);
  minContrast('[role] --muted-foreground on --secondary', t['--muted-foreground'], t['--secondary'], 4.5);
  // Outline buttons sit on --secondary and hover to --accent, so the two must differ.
  check(t['--secondary'] !== t['--accent'], '[role] --secondary must differ from --accent (outline button hover would be invisible)');
  // The diff gutter sits behind the line numbers (Monaco draws them in --muted-foreground, the
  // current line in --foreground), so both must stay readable on it. It must also stand out from
  // the row so changed lines are easy to spot.
  for (const side of ['added', 'removed']) {
    const gutter = t[`--diff-${side}-gutter`], row = t[`--diff-${side}-background`], surf = t['--editor-surface'];
    minContrast(`[role] line numbers (--muted-foreground) on --diff-${side}-gutter`, t['--muted-foreground'], gutter, 4.5, surf);
    minContrast(`[role] current line number (--foreground) on --diff-${side}-gutter`, t['--foreground'], gutter, 4.5, surf);
    if (HEX.test(gutter ?? '') && HEX.test(row ?? '') && HEX.test(surf ?? '')) {
      const s = hexToRgba(surf);
      const ratio = contrast(blend(hexToRgba(gutter), s), blend(hexToRgba(row), s));
      check(ratio >= 1.25, `[role] --diff-${side}-gutter must stand out from --diff-${side}-background (${ratio.toFixed(2)} < 1.25)`);
    }
  }
  // Word-level diff highlights must be stronger than the row tint, or changed words can't be seen.
  for (const side of ['added', 'removed']) {
    const row = t[`--diff-${side}-background`], word = t[`--diff-${side}-emphasis`];
    if (HEX.test(row ?? '') && HEX.test(word ?? '') && HEX.test(t['--editor-surface'] ?? '')) {
      // Compare what's painted: both laid over the editor surface.
      const surface = hexToRgba(t['--editor-surface']);
      const ratio = contrast(blend(hexToRgba(word), surface), blend(hexToRgba(row), surface));
      check(ratio >= 1.25, `[role] --diff-${side}-emphasis must stand out from --diff-${side}-background (${ratio.toFixed(2)} < 1.25)`);
    }
  }
}

// ---- terminal ----
const terminal = terminalEntry ? readJson(terminalEntry.path) : null;
if (terminal) {
  check(terminal.schemaVersion === 1, 'terminal: schemaVersion must be 1');
  check(terminal.mode === (theme?.base ?? 'dark'), `terminal: mode must match the app theme base ("${theme?.base ?? 'dark'}")`);
  const c = terminal.terminal ?? {};
  for (const key of TERMINAL_KEYS) check(HEX.test(c[key] ?? ''), `terminal: ${key} missing or not lowercase hex`);
  for (const key of ['foreground', ...ANSI_ALL.filter((k) => k !== 'black' && k !== 'brightBlack')]) {
    minContrast(`terminal ${key} on background`, c[key], c.background, 4.5);
  }
  minContrast('terminal brightBlack on background', c.brightBlack, c.background, 3);
  minContrast('terminal foreground on selectionBackground', c.foreground, c.selectionBackground, 4.5);
}

if (theme && terminal) {
  const surf = t['--editor-surface'], c = terminal.terminal ?? {};
  distinguishable('diff rows, added vs removed', t['--diff-added-background'], t['--diff-removed-background'], 10, surf);
  distinguishable('diff gutters, added vs removed', t['--diff-added-gutter'], t['--diff-removed-gutter'], 10, surf);
  distinguishable('diff markers, added vs removed', t['--diff-added'], t['--diff-removed'], 10);
  distinguishable('git added vs deleted', t['--git-decoration-added'], t['--git-decoration-deleted'], 10);
  distinguishable('git modified vs deleted', t['--git-decoration-modified'], t['--git-decoration-deleted'], 10);
  distinguishable('terminal green vs red', c.green, c.red, 10);
  const syntaxColor = (name) => theme.tokenColors?.find((r) => r.name === name)?.settings?.foreground;
  const code = { keywords: 'Keywords and storage', strings: 'Strings', functions: 'Functions', numbers: 'Numbers, constants, booleans', types: 'Types and classes', properties: 'Properties and object keys' };
  const names = Object.keys(code);
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const [ci, cj] = [syntaxColor(code[names[i]]), syntaxColor(code[names[j]])];
    // Categories a theme deliberately leaves as plain body text (same color as --foreground) are meant to look alike.
    const plain = (c) => (c ?? '').toLowerCase() === (t['--foreground'] ?? '').toLowerCase();
    if (plain(ci) && plain(cj)) continue;
    distinguishable(`${names[i]} vs ${names[j]}`, ci, cj, 8);
  }
}
}

// APCA report (informational): the lowest perceptual contrast among body text and code colors on the
// editor background. APCA guidance: Lc 75 minimum for body text, Lc 90 preferred, Lc 60 for other
// readable text. Themes that adopt APCA (Fovea) enforce their targets in their own generator.
const apcaReport = [];
function reportApca(title, theme) {
  const T = theme?.tokens ?? {};
  if (!HEX.test(T['--editor-surface'] ?? '')) return;
  const bg = hexToRgba(T['--editor-surface']);
  const items = [['body text', T['--foreground']], ...(theme.tokenColors ?? []).map((r) => [r.name, r.settings?.foreground])].filter(([, c]) => HEX.test(c ?? ''));
  const scored = items.map(([n, c]) => [n, Math.abs(apcaLc(hexToRgba(c), bg))]).sort((a, b) => a[1] - b[1]);
  const body = scored.find(([n]) => n === 'body text');
  apcaReport.push(`${title}: body text Lc ${body ? body[1].toFixed(0) : '?'}, lowest ${scored[0][0]} Lc ${scored[0][1].toFixed(0)}`);
}

const appThemes = manifest?.contributes?.themes ?? [];
const terminalThemes = manifest?.contributes?.terminalThemes ?? [];
for (const [i, entry] of appThemes.entries()) {
  PREFIX = appThemes.length > 1 ? `[${entry.title}] ` : '';
  checkThemePair(entry, terminalThemes[i] ?? terminalThemes[0]);
  reportApca(entry.title, readJson(entry.path));
}
PREFIX = '';

if (failures.length) {
  console.error(`FAIL: ${failures.length} problem(s), ${passed} checks passed\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`OK: ${passed} checks passed`);
for (const line of apcaReport) console.log(`  APCA (info) ${line}`);
