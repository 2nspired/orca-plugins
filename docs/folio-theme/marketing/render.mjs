#!/usr/bin/env node
// Renders Folio's store images from the built theme files (light and dark). Run from the repo root:
//   node docs/folio-theme/marketing/render.mjs [cover light dark diff palette]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../..');
const PLUGIN = join(REPO, 'plugins/folio-theme');
const BUILD = join(HERE, 'build');
const OUT = join(PLUGIN, 'images');
const FONTS = pathToFileURL(join(REPO, 'docs/shared/fonts')).href;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const load = (m) => ({ theme: JSON.parse(readFileSync(join(PLUGIN, `themes/folio-${m}.json`), 'utf8')), term: JSON.parse(readFileSync(join(PLUGIN, `terminal/folio-${m}.json`), 'utf8')).terminal });
const V = { light: load('light'), dark: load('dark') };
const tc = (theme, name) => theme.tokenColors.find((r) => r.name === name).settings.foreground;
const NAME = { light: 'Folio Light', dark: 'Folio Dark' };

// ---------- APCA (same formula as the build script and the checker) ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function apca(t, b) { const Y = ([r, g, bb]) => { const y = 0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (bb / 255) ** 2.4; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
  const yt = Y(rgb(t)), yb = Y(rgb(b)); if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14; return s > -0.1 ? 0 : (s + 0.027) * 100; }

// ---------- per-variant CSS variables ----------
function vars(m) {
  const { theme, term } = V[m], T = theme.tokens;
  return `--bg:${T['--editor-surface']};--side:${T['--sidebar']};--card:${T['--card']};--hover:${T['--accent']};--border:${T['--border']};--fg:${T['--foreground']};--muted:${T['--muted-foreground']};
    --hl:${T['--primary']};--sel:${T['--editor-selection']};--c:${tc(theme, 'Comments')};--s:${tc(theme, 'Strings')};--k:${tc(theme, 'Keywords and storage')};--n:${tc(theme, 'Numbers, constants, booleans')};
    --fn:${tc(theme, 'Functions')};--ty:${tc(theme, 'Types and classes')};--p:${tc(theme, 'Punctuation')};--err:${tc(theme, 'Invalid')};
    --add-row:${T['--diff-added-background']};--rem-row:${T['--diff-removed-background']};--add-word:${T['--diff-added-emphasis']};
    --rem-word:${T['--diff-removed-emphasis']};--add-gut:${T['--diff-added-gutter']};--rem-gut:${T['--diff-removed-gutter']};--add:${T['--diff-added']};--rem:${T['--diff-removed']};
    --t-bg:${term.background};--t-fg:${term.foreground};--t-green:${term.green};--t-red:${term.red};--t-yellow:${term.yellow};--t-blue:${term.blue};--t-dim:${term.brightBlack};--t-cursor:${term.cursor};
    --git-mod:${T['--git-decoration-modified']};--git-add:${T['--git-decoration-added']}`;
}

// ---------- tiny TypeScript highlighter matching Folio's categories ----------
const KEYWORDS = new Set(['if', 'else', 'for', 'while', 'return', 'throw', 'break', 'continue', 'import', 'from', 'type', 'interface', 'extends', 'export', 'async', 'await', 'function', 'const', 'let', 'new', 'of']);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function hl(line) {
  const re = /(\/\/.*$)|(`[^`]*`|'[^']*')|(\b\d[\d.]*\b)|([A-Za-z_$][\w$]*)(?=(\s*\()?)|(=>|[<>]=?|[+\-*/=!|&]+|\s+|.)/g;
  let out = '', m;
  while ((m = re.exec(line))) {
    const [tok, com, str, num, word, call] = m;
    let cls = '';
    if (com) cls = 'c'; else if (str) cls = 's'; else if (num) cls = 'n';
    else if (word) cls = KEYWORDS.has(word) ? 'k' : word === 'true' || word === 'false' || word === 'null' ? 'n' : call ? 'fn' : /^[A-Z]/.test(word) ? 'ty' : '';
    else if (tok.trim()) cls = 'p';
    out += cls ? `<span class="${cls}">${esc(tok)}</span>` : esc(tok);
  }
  return out || '&nbsp;';
}
const CODE = `// Split a manuscript into pages that fit the folio
import { measure, type Font } from './type';

interface Page {
  number: number;
  lines: string[];
}

export function paginate(text: string, font: Font, height = 54): Page[] {
  const pages: Page[] = [];
  let lines: string[] = [];
  for (const line of wrap(text, font, 72)) {
    lines.push(line);
    if (lines.length === height) {
      pages.push({ number: pages.length + 1, lines });
      lines = [];
    }
  }
  if (lines.length > 0) pages.push({ number: pages.length + 1, lines });
  return pages;
}`.split('\n');
// The highlighter: selected text on the current line, as a reader would mark it.
const SEL = { line: 14, text: 'pages.push' };
const code = (lines, { start = 1, cur = -1, size = 15, sel = SEL } = {}) => `<div class="code" style="font-size:${size}px">${lines.map((l, i) => {
  let src = hl(l);
  if (sel && i === sel.line) src = src.replace(/^(\s*)(.*)$/, (all, ws, rest) => `${ws}<mark>${rest}</mark>`);
  return `<div class="ln${i === cur ? ' cur' : ''}"><span class="no">${start + i}</span><span class="src">${src}</span></div>`;
}).join('')}</div>`;

const FILES = [['folder', 'src', 0, ''], ['file', 'type.ts', 1, ''], ['file', 'paginate.ts', 1, 'M'], ['file', 'wrap.ts', 1, 'U'], ['file', 'paginate.test.ts', 1, ''], ['file', 'README.md', 0, '']];
const sidebar = () => `<aside class="side"><div class="side-h">Explorer</div>${FILES.map(([k, n, d, g]) => `<div class="row${n === 'paginate.ts' ? ' on' : ''}" style="padding-left:${14 + d * 16}px"><span class="ico ${k}"></span><span class="nm ${g ? 'g' + g : ''}">${n}</span>${g ? `<span class="gl g${g}">${g}</span>` : ''}</div>`).join('')}</aside>`;
const tabs = (items, on) => `<div class="tabs">${items.map((t) => `<div class="tab${t === on ? ' on' : ''}">${t}</div>`).join('')}</div>`;
const TERM = [['dim', '~/manuscript'], ['p', ' ❯ '], ['fg', 'npm test'], ['nl'], ['green', '  ✓ '], ['fg', 'fills each page to 54 lines'], ['nl'], ['green', '  ✓ '], ['fg', 'keeps the last short page'], ['nl'], ['red', '  ✗ '], ['fg', 'numbers pages from 1: got 0'], ['nl'], ['fg', '  Tests: '], ['green', '2 passed'], ['dim', ', '], ['red', '1 failed'], ['nl'], ['dim', '~/manuscript'], ['p', ' ❯ '], ['cursor']];
const terminal = () => `<div class="term">${TERM.map(([k, t]) => (k === 'nl' ? '<br>' : k === 'cursor' ? '<span class="cursor"></span>' : `<span class="t-${k}">${esc(t)}</span>`)).join('')}</div>`;
const DOTS = '<i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i>';
const workspace = (m, { w, h, termH = 170, side = 220, size = 14 }) => `<div class="win v-${m}" style="${vars(m)};width:${w}px;height:${h}px;--side-w:${side}px;--term-h:${termH}px">
  <div class="bar">${DOTS}<span class="ttl">manuscript — ${NAME[m]}</span></div>
  <div class="body">${sidebar()}<div class="main">${tabs(['paginate.ts', 'type.ts'], 'paginate.ts')}${code(CODE, { cur: 14, size })}<div class="panel"><div class="panel-h"><b>Terminal</b><span>Problems</span></div>${terminal()}</div></div></div></div>`;

const before = ['export function paginate(text: string, font: Font): Page[] {', '  const pages: Page[] = [];', '  let lines: string[] = [];', '  for (const line of wrap(text, font, 80)) {', '    lines.push(line);', '    if (lines.length === 60) {', '      pages.push({ number: pages.length, lines });', '      lines = [];', '    }', '  }'];
const after = ['export function paginate(text: string, font: Font, height = 54): Page[] {', '  const pages: Page[] = [];', '  let lines: string[] = [];', '  for (const line of wrap(text, font, 72)) {', '    lines.push(line);', '    if (lines.length === height) {', '      pages.push({ number: pages.length + 1, lines });', '      lines = [];', '    }', '  }'];
const diffSide = (lines, kind, changed, words) => `<div class="code diff" style="font-size:13px">${lines.map((l, i) => { let src = hl(l); for (const w of words[i] ?? []) src = src.replace(`>${esc(w)}<`, `><span class="${kind}-w">${esc(w)}</span><`);
  const on = changed.includes(i); return `<div class="ln ${on ? kind : ''}"><span class="no ${on ? kind + '-g' : ''}">${i + 9}</span><span class="mk">${on ? (kind === 'add' ? '+' : '−') : ''}</span><span class="src">${src}</span></div>`; }).join('')}</div>`;
const diffWin = (m, w, h) => `<div class="win v-${m}" style="${vars(m)};width:${w}px;height:${h}px;grid-template-rows:38px 1fr"><div class="bar">${DOTS}<span class="ttl">paginate.ts — ${NAME[m]}</span></div>
  <div class="split"><div>${diffSide(before, 'rem', [0, 3, 5, 6], { 3: ['80'], 5: ['60'] })}</div><div>${diffSide(after, 'add', [0, 3, 5, 6], { 0: ['height'], 3: ['72'], 5: ['height'], 6: ['1'] })}</div></div></div>`;

// Paper grain: a faint fractal-noise texture laid over page backgrounds.
const GRAIN = (opacity) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .28  0 0 0 0 .18  0 0 0 ${opacity} 0'/></filter><rect width='100%' height='100%' filter='url(%23g)'/></svg>`).replace(/%2523/g, '%23')}")`;

const CSS = `
@font-face{font-family:'Fraunces';src:url('${FONTS}/fraunces.woff2') format('woff2');font-weight:100 900;font-display:block}
@font-face{font-family:'Fraunces';src:url('${FONTS}/fraunces-italic.woff2') format('woff2');font-weight:100 900;font-style:italic;font-display:block}
@font-face{font-family:'Bricolage Grotesque';src:url('${FONTS}/bricolage-grotesque.woff2') format('woff2');font-weight:200 800;font-display:block}
@font-face{font-family:'JetBrains Mono';src:url('${FONTS}/jetbrains-mono.woff2') format('woff2');font-weight:100 800;font-display:block}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#000}html,body{width:var(--W);height:var(--H);overflow:hidden;font-family:'Bricolage Grotesque',sans-serif}
.grain{position:absolute;inset:0;pointer-events:none}
.win{position:absolute;border-radius:10px;overflow:hidden;background:var(--bg);color:var(--fg);display:grid;grid-template-rows:38px 1fr;box-shadow:0 0 0 1px var(--border),0 2px 0 rgba(60,40,20,.06),0 28px 60px -28px rgba(50,30,10,.5)}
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
.code{padding:12px 0;font-family:'JetBrains Mono',monospace;font-variant-ligatures:none;line-height:1.62;white-space:pre;overflow:hidden;color:var(--fg)}
.ln{display:flex}.ln.cur{background:var(--hover)}
.no{width:48px;padding-right:16px;text-align:right;color:var(--muted);flex:none}
.c{color:var(--c);font-style:italic}.s{color:var(--s)}.k{color:var(--k);font-weight:700}.n{color:var(--n)}.fn{color:var(--fn)}.ty{color:var(--ty)}.p{color:var(--p)}
mark{background:var(--sel);color:inherit;border-radius:2px;box-shadow:0 0 0 2px var(--sel)}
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
h1{font-family:'Fraunces',serif;font-weight:560;font-variation-settings:'SOFT' 100,'WONK' 0,'opsz' 144;letter-spacing:-.02em;line-height:.95}
.lede{font-family:'Fraunces',serif;font-style:italic;font-weight:380;font-variation-settings:'SOFT' 100,'opsz' 24;line-height:1.35}
`;
const page = (W, H, bg, inner, grain = 0.16) => `<!doctype html><html><head><meta charset="utf-8"><style>:root{--W:${W}px;--H:${H}px}${CSS}</style></head><body style="background:${bg};min-height:100vh">${inner}<div class="grain" style="background-image:${GRAIN(grain)}"></div></body></html>`;
const L = V.light.theme.tokens, D = V.dark.theme.tokens;

const shots = {};
// Cover: a light sheet laid over a lamp-lit one, title set like a book's title page.
shots.cover = { w: 1600, h: 1000, scale: 1, html: page(1600, 1000, `linear-gradient(90deg, ${L['--background']} 0 50%, ${D['--sidebar']} 50% 100%)`, `
  <div class="copy" style="left:80px;top:80px;width:680px">
    <h1 style="font-size:128px;color:${L['--foreground']}">Folio</h1>
    <p class="lede" style="font-size:32px;margin-top:20px;color:${L['--muted-foreground']}">Ink on paper, for the day</p>
  </div>
  <div class="copy" style="left:840px;top:80px;width:680px;text-align:right">
    <p style="font-size:18px;line-height:1.5;color:${D['--muted-foreground']}">Light and dark themes for Orca: soft, measured<br>contrast, ink-toned code, a highlighter for selections.</p>
    <p class="lede" style="font-size:32px;margin-top:62px;color:${D['--muted-foreground']}">and the evening.</p>
  </div>
  <div class="win v-light" style="${vars('light')};left:80px;top:340px;width:680px;height:600px;grid-template-rows:38px 40px 1fr"><div class="bar">${DOTS}<span class="ttl">paginate.ts — Folio Light</span></div>${tabs(['paginate.ts'], 'paginate.ts')}${code(CODE.slice(1), { start: 2, cur: 13, size: 14, sel: { line: 13 } })}</div>
  <div class="win v-dark" style="${vars('dark')};left:840px;top:340px;width:680px;height:600px;grid-template-rows:38px 40px 1fr"><div class="bar">${DOTS}<span class="ttl">paginate.ts — Folio Dark</span></div>${tabs(['paginate.ts'], 'paginate.ts')}${code(CODE.slice(1), { start: 2, cur: 13, size: 14, sel: { line: 13 } })}</div>`, 0.12) };
shots.light = { w: 1280, h: 800, scale: 2, html: page(1280, 800, L['--sidebar'], `<div style="position:absolute;left:40px;top:40px">${workspace('light', { w: 1200, h: 720 })}</div>`) };
shots.dark = { w: 1280, h: 800, scale: 2, html: page(1280, 800, D['--sidebar'], `<div style="position:absolute;left:40px;top:40px">${workspace('dark', { w: 1200, h: 720 })}</div>`, 0.12) };
shots.diff = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `linear-gradient(180deg, ${L['--sidebar']} 0 400px, ${D['--sidebar']} 400px 100%)`, `
  <div style="position:absolute;left:40px;top:50px">${diffWin('light', 1200, 310)}</div>
  <div style="position:absolute;left:40px;top:440px">${diffWin('dark', 1200, 310)}</div>`) };

// Palette: a specimen sheet of the inks, with each color's measured contrast.
const INKS = [['Body text', 'Iron-gall ink', 'Cream', (t) => t.tokens['--foreground']], ['Keywords', 'Oxblood', 'Dusty rose', (t) => tc(t, 'Keywords and storage')], ['Strings', 'Indigo', 'Soft blue', (t) => tc(t, 'Strings')],
  ['Functions', 'Viridian', 'Sage', (t) => tc(t, 'Functions')], ['Types', 'Plum', 'Lilac', (t) => tc(t, 'Types and classes')], ['Numbers', 'Sepia', 'Amber', (t) => tc(t, 'Numbers, constants, booleans')],
  ['Comments', 'Graphite', 'Faded pencil', (t) => tc(t, 'Comments')], ['Errors', 'Vermilion', 'Coral', (t) => tc(t, 'Invalid')]];
const specimen = (m) => { const t = V[m].theme, T = t.tokens, bg = T['--editor-surface'];
  return `<div style="position:absolute;inset:0;padding:56px 56px 0;background:${bg};color:${T['--foreground']}">
    <h1 style="font-size:54px">${NAME[m]}</h1>
    <p class="lede" style="font-size:19px;margin-top:10px;color:${T['--muted-foreground']}">${m === 'light' ? 'Ivory page, ink colors' : 'Lamp-lit page, warm pastels'}</p>
    <div style="margin-top:30px;display:grid;gap:0">${INKS.map(([role, nl, nd, get]) => { const c = get(t), lc = Math.abs(apca(c, bg));
      return `<div style="display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:16px;height:58px;border-top:1px solid ${T['--border']}">
        <span style="width:34px;height:34px;border-radius:50%;background:${c}"></span>
        <span><b style="font:600 17px 'Fraunces',serif;color:${c}">${m === 'light' ? nl : nd}</b><br><span style="font:13px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">${role} · ${c}</span></span>
        <span style="font:600 14px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">Lc ${lc.toFixed(0)}</span></div>`; }).join('')}
      <div style="display:grid;grid-template-columns:34px 1fr;align-items:center;gap:16px;height:58px;border-top:1px solid ${T['--border']}">
        <span style="width:34px;height:34px;border-radius:50%;background:${T['--editor-selection']};box-shadow:0 0 0 1px ${T['--border']}"></span>
        <span><mark style="--sel:${T['--editor-selection']};font:600 17px 'Fraunces',serif">Highlighter</mark><br><span style="font:13px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">Selections and search matches</span></span></div>
    </div></div>`; };
shots.palette = { w: 1280, h: 800, scale: 2, html: page(1280, 800, L['--background'], `
  <div style="position:absolute;left:0;top:0;width:640px;height:800px">${specimen('light')}</div>
  <div style="position:absolute;left:640px;top:0;width:640px;height:800px">${specimen('dark')}</div>`, 0.06) };

mkdirSync(BUILD, { recursive: true }); mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
for (const [name, { w, h, scale, html }] of Object.entries(shots)) {
  if (only.length && !only.includes(name)) continue;
  const file = join(BUILD, `${name}.html`); writeFileSync(file, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`, '--virtual-time-budget=8000', `--screenshot=${join(OUT, `${name}.png`)}`, pathToFileURL(file).href], { stdio: 'pipe' });
  console.log(`rendered ${name}.png (${w * scale}x${h * scale})`);
}
