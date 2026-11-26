#!/usr/bin/env node
// Renders Fovea's store images from the generated theme files (light and dark). Run from the repo root:
//   node docs/fovea-theme/marketing/render.mjs [cover light dark diff evidence]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../..');
const PLUGIN = join(REPO, 'plugins/fovea-theme');
const BUILD = join(HERE, 'build');
const OUT = join(PLUGIN, 'images');
const FONTS = pathToFileURL(join(REPO, 'docs/shared/fonts')).href;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const load = (m) => ({ theme: JSON.parse(readFileSync(join(PLUGIN, `themes/fovea-${m}.json`), 'utf8')), term: JSON.parse(readFileSync(join(PLUGIN, `terminal/fovea-${m}.json`), 'utf8')).terminal });
const V = { light: load('light'), dark: load('dark') };
const tc = (theme, name) => theme.tokenColors.find((r) => r.name === name).settings.foreground;

// ---------- APCA (same formula as the generator and the checker) ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function apca(t, b) { const Y = ([r, g, bb]) => { const y = 0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (bb / 255) ** 2.4; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
  const yt = Y(rgb(t)), yb = Y(rgb(b)); if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14; return s > -0.1 ? 0 : (s + 0.027) * 100; }

// ---------- per-variant CSS variables ----------
function vars(m) {
  const { theme, term } = V[m], T = theme.tokens;
  return `--bg:${T['--editor-surface']};--side:${T['--sidebar']};--card:${T['--card']};--hover:${T['--accent']};--border:${T['--border']};--fg:${T['--foreground']};--muted:${T['--muted-foreground']};
    --hl:${T['--primary']};--sel:${T['--editor-selection']};--c:${tc(theme, 'Comments')};--s:${tc(theme, 'Strings')};--f:${tc(theme, 'Control flow')};--n:${tc(theme, 'Numbers, constants, booleans')};
    --p:${tc(theme, 'Punctuation')};--err:${tc(theme, 'Invalid')};--add-row:${T['--diff-added-background']};--rem-row:${T['--diff-removed-background']};--add-word:${T['--diff-added-emphasis']};
    --rem-word:${T['--diff-removed-emphasis']};--add-gut:${T['--diff-added-gutter']};--rem-gut:${T['--diff-removed-gutter']};--add:${T['--diff-added']};--rem:${T['--diff-removed']};
    --t-bg:${term.background};--t-fg:${term.foreground};--t-green:${term.green};--t-red:${term.red};--t-yellow:${term.yellow};--t-blue:${term.blue};--t-dim:${term.brightBlack};--t-cursor:${term.cursor};
    --git-mod:${T['--git-decoration-modified']};--git-add:${T['--git-decoration-added']}`;
}

// ---------- tiny TypeScript highlighter matching Fovea's categories ----------
const FLOW = new Set(['if', 'else', 'for', 'while', 'return', 'throw', 'break', 'continue', 'switch', 'case', 'try', 'catch', 'finally', 'await', 'yield']);
const KEYWORDS = new Set(['import', 'from', 'type', 'interface', 'extends', 'export', 'async', 'function', 'const', 'let', 'new', 'of']);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function hl(line) {
  const re = /(\/\/.*$)|(`[^`]*`|'[^']*')|(\b\d[\d.]*\b)|([A-Za-z_$][\w$]*)|(=>|[<>]=?|[+\-*/=!|&]+|\s+|.)/g;
  let out = '', m;
  while ((m = re.exec(line))) {
    const [tok, com, str, num, word] = m;
    const cls = com ? 'c' : str ? 's' : num ? 'n' : word ? (FLOW.has(word) ? 'f' : KEYWORDS.has(word) ? 'k' : word === 'true' || word === 'false' ? 'n' : '') : tok.trim() ? 'p' : '';
    out += cls ? `<span class="${cls}">${esc(tok)}</span>` : esc(tok);
  }
  return out || '&nbsp;';
}
const CODE = `// Report every color pair below its contrast minimum
import { apca, type Rgb } from './contrast';

interface Pair {
  label: string;
  text: Rgb;
  background: Rgb;
  minimum: number;
}

export function check(pairs: Pair[]): string[] {
  const failures: string[] = [];
  for (const pair of pairs) {
    const lc = Math.abs(apca(pair.text, pair.background));
    if (lc < Math.max(pair.minimum, 45)) {
      failures.push(\`\${pair.label}: Lc \${lc.toFixed(1)}\`);
    }
  }
  return failures;
}`.split('\n');
const code = (lines, { start = 1, cur = -1, size = 15 } = {}) => `<div class="code" style="font-size:${size}px">${lines.map((l, i) => `<div class="ln${i === cur ? ' cur' : ''}"><span class="no">${start + i}</span><span class="src">${hl(l)}</span></div>`).join('')}</div>`;

const FILES = [['folder', 'src', 0, ''], ['file', 'contrast.ts', 1, ''], ['file', 'check.ts', 1, 'M'], ['file', 'pairs.ts', 1, 'U'], ['file', 'check.test.ts', 1, ''], ['file', 'README.md', 0, '']];
const sidebar = () => `<aside class="side"><div class="side-h">Explorer</div>${FILES.map(([k, n, d, g]) => `<div class="row${n === 'check.ts' ? ' on' : ''}" style="padding-left:${14 + d * 16}px"><span class="ico ${k}"></span><span class="nm ${g ? 'g' + g : ''}">${n}</span>${g ? `<span class="gl g${g}">${g}</span>` : ''}</div>`).join('')}</aside>`;
const tabs = (items, on) => `<div class="tabs">${items.map((t) => `<div class="tab${t === on ? ' on' : ''}">${t}</div>`).join('')}</div>`;
const TERM = [['dim', '~/contrast-lab'], ['p', ' ❯ '], ['fg', 'npm test'], ['nl'], ['green', '  ✓ '], ['fg', 'body text passes Lc 90'], ['nl'], ['green', '  ✓ '], ['fg', 'comments pass Lc 60'], ['nl'], ['red', '  ✗ '], ['fg', 'link on hover: Lc 52.3'], ['nl'], ['fg', '  Tests: '], ['green', '2 passed'], ['dim', ', '], ['red', '1 failed'], ['nl'], ['dim', '~/contrast-lab'], ['p', ' ❯ '], ['cursor']];
const terminal = () => `<div class="term">${TERM.map(([k, t]) => (k === 'nl' ? '<br>' : k === 'cursor' ? '<span class="cursor"></span>' : `<span class="t-${k}">${esc(t)}</span>`)).join('')}</div>`;
const DOTS = '<i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i>';
const workspace = (m, { w, h, termH = 170, side = 210, size = 14 }) => `<div class="win v-${m}" style="${vars(m)};width:${w}px;height:${h}px;--side-w:${side}px;--term-h:${termH}px">
  <div class="bar">${DOTS}<span class="ttl">contrast-lab — Fovea ${m === 'light' ? 'Light' : 'Dark'}</span></div>
  <div class="body">${sidebar()}<div class="main">${tabs(['check.ts', 'contrast.ts'], 'check.ts')}${code(CODE, { cur: 13, size })}<div class="panel"><div class="panel-h"><b>Terminal</b><span>Problems</span></div>${terminal()}</div></div></div></div>`;

const before = ['export function check(pairs: Pair[]): string[] {', '  const failures: string[] = [];', '  for (const pair of pairs) {', '    const lc = apca(pair.text, pair.background);', '    if (lc < 45) {', '      failures.push(pair.label);', '    }', '  }', '  return failures;', '}'];
const after = ['export function check(pairs: Pair[]): string[] {', '  const failures: string[] = [];', '  for (const pair of pairs) {', '    const lc = Math.abs(apca(pair.text, pair.background));', '    if (lc < Math.max(pair.minimum, 45)) {', '      failures.push(`${pair.label}: Lc ${lc.toFixed(1)}`);', '    }', '  }', '  return failures;', '}'];
const diffSide = (lines, kind, changed, words) => `<div class="code diff" style="font-size:13.5px">${lines.map((l, i) => { let src = hl(l); for (const w of words[i] ?? []) src = src.replace(`>${esc(w)}<`, `><span class="${kind}-w">${esc(w)}</span><`);
  const on = changed.includes(i); return `<div class="ln ${on ? kind : ''}"><span class="no ${on ? kind + '-g' : ''}">${i + 12}</span><span class="mk">${on ? (kind === 'add' ? '+' : '−') : ''}</span><span class="src">${src}</span></div>`; }).join('')}</div>`;
const diffWin = (m, w, h) => `<div class="win v-${m}" style="${vars(m)};width:${w}px;height:${h}px;grid-template-rows:38px 1fr"><div class="bar">${DOTS}<span class="ttl">check.ts — Fovea ${m === 'light' ? 'Light' : 'Dark'}</span></div>
  <div class="split"><div>${diffSide(before, 'rem', [3, 4, 5], { 3: ['apca'], 4: ['45'], 5: ['label'] })}</div><div>${diffSide(after, 'add', [3, 4, 5], { 3: ['Math'], 4: ['minimum'], 5: ['label'] })}</div></div></div>`;

const CSS = `
@font-face{font-family:'Bricolage Grotesque';src:url('${FONTS}/bricolage-grotesque.woff2') format('woff2');font-weight:200 800;font-display:block}
@font-face{font-family:'JetBrains Mono';src:url('${FONTS}/jetbrains-mono.woff2') format('woff2');font-weight:100 800;font-display:block}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:var(--W);height:var(--H);overflow:hidden;font-family:'Bricolage Grotesque',sans-serif}
.win{position:absolute;border-radius:12px;overflow:hidden;background:var(--bg);color:var(--fg);display:grid;grid-template-rows:38px 1fr;box-shadow:0 0 0 1px var(--border),0 30px 70px -25px rgba(0,0,0,.45)}
.bar{background:var(--side);display:flex;align-items:center;gap:8px;padding:0 16px;border-bottom:1px solid var(--border)}
.bar i{width:12px;height:12px;border-radius:50%;display:block}
.bar .ttl{margin-left:12px;font:500 13px 'JetBrains Mono',monospace;color:var(--muted)}
.body{display:grid;grid-template-columns:var(--side-w) 1fr;min-height:0}
.side{background:var(--side);border-right:1px solid var(--border);padding:12px 0;font:13.5px 'JetBrains Mono',monospace}
.side-h{padding:4px 16px 10px;font:600 12px 'Bricolage Grotesque',sans-serif;color:var(--muted)}
.row{display:flex;align-items:center;gap:9px;height:28px;padding-right:12px;color:var(--fg)}
.row.on{background:var(--hover);box-shadow:inset 3px 0 var(--hl)}
.ico{width:12px;height:12px;border-radius:3px;box-shadow:inset 0 0 0 1.5px var(--muted)}.ico.folder{background:var(--muted);box-shadow:none;opacity:.6}
.gM{color:var(--git-mod)}.gU{color:var(--git-add)}.gl{margin-left:auto;font-weight:700}
.main{display:grid;grid-template-rows:40px 1fr var(--term-h,0px);min-width:0;min-height:0}
.tabs{display:flex;background:var(--side);border-bottom:1px solid var(--border)}
.tab{padding:0 18px;display:flex;align-items:center;font:13.5px 'JetBrains Mono',monospace;color:var(--muted);border-right:1px solid var(--border)}
.tab.on{background:var(--bg);color:var(--fg);box-shadow:inset 0 2px var(--hl)}
.code{padding:12px 0;font-family:'JetBrains Mono',monospace;line-height:1.62;white-space:pre;overflow:hidden;color:var(--fg)}
.ln{display:flex}.ln.cur{background:var(--hover)}
.no{width:48px;padding-right:16px;text-align:right;color:var(--muted);flex:none}
.c{color:var(--c);font-style:italic}.s{color:var(--s)}.f{color:var(--f);font-weight:700}.n{color:var(--n)}.k{font-weight:700}.p{color:var(--p)}
.panel{border-top:1px solid var(--border);background:var(--t-bg);display:grid;grid-template-rows:32px 1fr;min-height:0}
.panel-h{display:flex;gap:20px;align-items:center;padding:0 16px;font:600 12.5px 'Bricolage Grotesque',sans-serif;color:var(--muted)}
.panel-h b{color:var(--fg);box-shadow:0 2px var(--hl);padding:6px 0}
.term{padding:6px 16px;font:13.5px/1.6 'JetBrains Mono',monospace;color:var(--t-fg);white-space:pre}
.t-dim{color:var(--t-dim)}.t-p{color:var(--t-yellow)}.t-fg{color:var(--t-fg)}.t-green{color:var(--t-green)}.t-red{color:var(--t-red)}
.cursor{display:inline-block;width:8px;height:16px;background:var(--t-cursor);vertical-align:-3px}
.split{display:grid;grid-template-columns:1fr 1fr;min-height:0}.split>div+div{border-left:1px solid var(--border)}
.diff .ln{position:relative}.mk{width:16px;flex:none;font-weight:700}
.diff .add{background:var(--add-row)}.diff .rem{background:var(--rem-row)}
.add .mk{color:var(--add)}.rem .mk{color:var(--rem)}.add-g{background:var(--add-gut)}.rem-g{background:var(--rem-gut)}
.add-w{background:var(--add-word);border-radius:3px}.rem-w{background:var(--rem-word);border-radius:3px}
.copy{position:absolute}
h1{font-weight:800;letter-spacing:-.025em;line-height:1}
.lede{line-height:1.45}
`;
const page = (W, H, bg, inner) => `<!doctype html><html><head><meta charset="utf-8"><style>:root{--W:${W}px;--H:${H}px}${CSS}</style></head><body style="background:${bg}">${inner}</body></html>`;
const L = V.light.theme.tokens, D = V.dark.theme.tokens;

const shots = {};
// Cover: the same code in both variants, split down the middle.
shots.cover = { w: 1600, h: 1000, scale: 1, html: page(1600, 1000, L['--sidebar'], `
  <div style="position:absolute;left:800px;top:0;width:800px;height:1000px;background:${D['--sidebar']}"></div>
  <div class="copy" style="left:60px;top:70px;width:700px"><h1 style="font-size:88px;color:${L['--foreground']}">Fovea</h1>
    <p class="lede" style="font-size:21px;margin-top:12px;color:${L['--muted-foreground']}">Light for lit rooms. Dark for dim ones.</p></div>
  <div class="copy" style="left:840px;top:96px;width:700px;text-align:right"><p class="lede" style="font-size:21px;color:${D['--muted-foreground']}">Themes for Orca built from vision research:<br>APCA contrast, few colors, color-blind checked.</p></div>
  <div class="win v-light" style="${vars('light')};left:60px;top:250px;width:700px;height:700px;grid-template-rows:38px 40px 1fr"><div class="bar">${DOTS}<span class="ttl">check.ts — Fovea Light</span></div>${tabs(['check.ts'], 'check.ts')}${code(CODE, { cur: 13, size: 14 })}</div>
  <div class="win v-dark" style="${vars('dark')};left:840px;top:250px;width:700px;height:700px;grid-template-rows:38px 40px 1fr"><div class="bar">${DOTS}<span class="ttl">check.ts — Fovea Dark</span></div>${tabs(['check.ts'], 'check.ts')}${code(CODE, { cur: 13, size: 14 })}</div>`) };
shots.light = { w: 1280, h: 800, scale: 2, html: page(1280, 800, L['--sidebar'], `<div style="position:absolute;left:40px;top:40px">${workspace('light', { w: 1200, h: 720 })}</div>`) };
shots.dark = { w: 1280, h: 800, scale: 2, html: page(1280, 800, D['--sidebar'], `<div style="position:absolute;left:40px;top:40px">${workspace('dark', { w: 1200, h: 720 })}</div>`) };
shots.diff = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `linear-gradient(180deg, ${L['--sidebar']} 50%, ${D['--sidebar']} 50%)`, `
  <div style="position:absolute;left:40px;top:58px">${diffWin('light', 1200, 300)}</div>
  <div style="position:absolute;left:40px;top:442px">${diffWin('dark', 1200, 300)}</div>`) };

// Evidence: each rule with its source, plus the measured contrast of every Fovea text color.
const EVIDENCE = [
  ['Light by day, dark by night', 'Dark text on light reads better in lit rooms (Piepenbrock et al. 2014); dark mode tires less in dim rooms (IJHCI 2024).'],
  ['Body text near APCA Lc 90', 'APCA, the WCAG 3 candidate: Lc 75 minimum, Lc 90 preferred for body text. Fovea also meets WCAG 2 everywhere.'],
  ['No pure black or white', 'Avoids halation for readers with astigmatism. Backgrounds lean slightly warm: about 4500 K was least fatiguing.'],
  ['Few colors, each with one job', 'Highlighting helps modestly (Sarkar 2015); people tell apart about 5–7 colors at a glance (Healey 1996).'],
  ['Red only for errors', 'Red text was the most fatiguing in dark mode, yellow the least (Sensors 2024). Numbers are amber.'],
  ['No dark saturated blue text', 'The center of the fovea has no blue-sensitive cones (foveal tritanopia).'],
  ['Lightness separates, not just hue', 'Fine detail is resolved by lightness; chromatic acuity is far lower (Mullen 1985). Checked against 3 types of color blindness.'],
];
const swatchRows = (m) => { const t = V[m].theme, bg = t.tokens['--editor-surface'];
  return [['Body text', t.tokens['--foreground']], ['Numbers', tc(t, 'Numbers, constants, booleans')], ['Strings', tc(t, 'Strings')], ['Control flow', tc(t, 'Control flow')], ['Comments', tc(t, 'Comments')], ['Errors', tc(t, 'Invalid')]]
    .map(([n, c]) => { const lc = Math.abs(apca(c, bg)); return `<div style="display:grid;grid-template-columns:110px 1fr 54px;align-items:center;gap:10px;height:30px">
      <span style="font:13px 'JetBrains Mono',monospace;color:${t.tokens['--muted-foreground']}">${n}</span>
      <span style="height:10px;border-radius:5px;background:${t.tokens['--border']};position:relative"><i style="position:absolute;left:0;top:0;bottom:0;width:${Math.min(100, lc)}%;border-radius:5px;background:${c}"></i></span>
      <b style="font:600 13px 'JetBrains Mono',monospace;color:${c}">Lc ${lc.toFixed(0)}</b></div>`; }).join(''); };
shots.evidence = { w: 1280, h: 800, scale: 2, html: page(1280, 800, L['--background'], `
  <div class="copy" style="left:64px;top:52px;color:${L['--foreground']}"><h1 style="font-size:46px">Every color has a reason</h1>
    <p class="lede" style="font-size:18px;margin-top:10px;color:${L['--muted-foreground']}">Each rule in Fovea comes from a published finding, and every color is measured against it.</p></div>
  <div class="copy" style="left:64px;top:190px;width:700px;display:grid;gap:14px">${EVIDENCE.map(([r, e]) => `<div style="display:grid;grid-template-columns:230px 1fr;gap:18px">
    <b style="font-size:16px;color:${L['--foreground']}">${r}</b><span style="font-size:14.5px;line-height:1.4;color:${L['--muted-foreground']}">${e}</span></div>`).join('')}</div>
  <div class="copy" style="left:810px;top:190px;width:410px;padding:18px 20px;border-radius:12px;background:${L['--card']};box-shadow:0 0 0 1px ${L['--border']}">
    <div style="font:600 13px 'Bricolage Grotesque';color:${L['--muted-foreground']};margin-bottom:6px">Fovea Light — APCA contrast</div>${swatchRows('light')}</div>
  <div class="copy" style="left:810px;top:470px;width:410px;padding:18px 20px;border-radius:12px;background:${D['--editor-surface']}">
    <div style="font:600 13px 'Bricolage Grotesque';color:${D['--muted-foreground']};margin-bottom:6px">Fovea Dark — APCA contrast</div>${swatchRows('dark')}</div>`) };

mkdirSync(BUILD, { recursive: true }); mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
for (const [name, { w, h, scale, html }] of Object.entries(shots)) {
  if (only.length && !only.includes(name)) continue;
  const file = join(BUILD, `${name}.html`); writeFileSync(file, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`, '--virtual-time-budget=8000', `--screenshot=${join(OUT, `${name}.png`)}`, pathToFileURL(file).href], { stdio: 'pipe' });
  console.log(`rendered ${name}.png (${w * scale}x${h * scale})`);
}
