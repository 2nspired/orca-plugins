#!/usr/bin/env node
// Renders the Cretaceous theme's store images from the theme's own JSON, so the images
// always match the shipped colors. Usage (from the repo root):
//   node docs/cretaceous-theme/marketing/render.mjs
// Writes HTML to docs/cretaceous-theme/marketing/build/ and PNGs to plugins/cretaceous-theme/images/.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../..');
const PLUGIN = join(REPO, 'plugins/cretaceous-theme');
const BUILD = join(HERE, 'build');
const OUT = join(PLUGIN, 'images');
const FONTS = pathToFileURL(join(REPO, 'docs/shared/fonts')).href;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const theme = JSON.parse(readFileSync(join(PLUGIN, 'themes/cretaceous.json'), 'utf8'));
const term = JSON.parse(readFileSync(join(PLUGIN, 'terminal/cretaceous.json'), 'utf8')).terminal;
const T = theme.tokens;
const syntax = (name) => theme.tokenColors.find((r) => r.name === name).settings.foreground;
const S = {
  comment: syntax('Comments'), string: syntax('Strings'), keyword: syntax('Keywords and storage'),
  fn: syntax('Functions'), number: syntax('Numbers, constants, booleans'), type: syntax('Types and classes'),
  variable: syntax('Variables'), property: syntax('Properties and object keys'), punct: syntax('Punctuation'),
  op: syntax('Operators'),
};

// ---------- tiny TypeScript highlighter (enough for the sample) ----------
const KEYWORDS = new Set(['import', 'from', 'type', 'interface', 'extends', 'export', 'async', 'function', 'const', 'let', 'if', 'throw', 'new', 'return', 'await']);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function highlight(line) {
  const re = /(\/\/.*$)|(`[^`]*`|'[^']*')|(\b\d[\d.e-]*\b)|([A-Za-z_$][\w$]*)|(=>|[<>]=?|[+\-*/=]|\s+|.)/g;
  let html = '', m, prev = '';
  while ((m = re.exec(line))) {
    const [tok, comment, str, num, word] = m;
    let cls = null;
    if (comment) cls = 'c';
    else if (str) cls = 's';
    else if (num) cls = 'n';
    else if (word) {
      const next = line.slice(re.lastIndex).trimStart();
      if (KEYWORDS.has(word)) cls = 'k';
      else if (/^[A-Z]/.test(word)) cls = 't';
      else if (next.startsWith('(')) cls = 'f';
      else if (prev === '.' || next.startsWith(':') && !/\b(string|number)\b/.test(word)) cls = 'p';
      else if (word === 'string' || word === 'number') cls = 't';
      else cls = 'v';
    } else if (/^(=>|[<>]=?|[+\-*/=])$/.test(tok)) cls = 'o';
    else if (tok.trim()) cls = 'u';
    html += cls ? `<span class="${cls}">${esc(tok)}</span>` : esc(tok);
    if (tok.trim()) prev = tok;
  }
  return html || '&nbsp;';
}

const CODE = `// Map the dig site before it gets dark
import { scan, type Layer } from './layers';

interface Fossil extends Layer {
  name: string;
  kg: number;
}

export async function excavate(fossil: Fossil): Promise<number> {
  const age = 66.0;
  const path = scan(fossil, { site: 'Hell Creek', depth: 12 });
  if (fossil.kg > 120) {
    throw new Error(\`\${fossil.name} is too heavy to lift\`);
  }
  return path.reduce((total, layer) => total + layer.depth, 0);
}`.split('\n');

function codeBlock(lines, { start = 1, active = -1 } = {}) {
  return `<div class="code">${lines.map((l, i) => `<div class="ln${i === active ? ' cur' : ''}"><span class="no">${start + i}</span><span class="src">${highlight(l)}</span></div>`).join('')}</div>`;
}

// ---------- scenery: seeded stars, a sun, flat planets ----------
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
function stars(w, h, n, seed) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const s = r() < 0.12 ? 3 : r() < 0.4 ? 2 : 1.2;
    out += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${s}" fill="#fff" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`;
  }
  return out;
}
// Synthwave sun: yellow to orange to pink, with the classic horizontal cut-outs on its lower half.
const SKY = ['#1c0a20', '#4a1240', '#b0203e', '#ff6a3d'];
let uid = 0;
function sun(cx, cy, r, { stripes = false, halo = true } = {}) {
  const id = 'sun' + uid++;
  const cuts = stripes ? [-0.5, -0.38, -0.27, -0.17, -0.08].map((k, i) =>
    `<rect x="${cx - r}" y="${cy + r * k}" width="${r * 2}" height="${r * (0.025 + i * 0.012)}" fill="#000"/>`).join('') : '';
  return `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="${S.string}"/><stop offset="1" stop-color="${S.number}"/></linearGradient>
    <mask id="${id}m"><rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" fill="#fff"/>${cuts}</mask></defs>
    ${halo ? [2.1, 1.65, 1.3].map((k, i) => `<circle cx="${cx}" cy="${cy}" r="${r * k}" fill="${S.string}" opacity="${[0.06, 0.1, 0.16][i]}"/>`).join('') : ''}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}g)" mask="url(#${id}m)"/>`;
}
// Palm silhouette: a curved trunk and a fan of fronds, with a thin rim of dusk light.
function palm(x, base, h, lean = 1, scale = 1) {
  const topX = x + lean * h * 0.18, topY = base - h;
  const trunk = `M${x} ${base} Q${x + lean * h * 0.02} ${base - h * 0.55} ${topX} ${topY}`;
  const fronds = [-150, -120, -80, -45, -15, 20, 55, 160, 200].map((deg) => {
    const rad = (deg * Math.PI) / 180, len = 70 * scale;
    const ex = topX + Math.cos(rad) * len, ey = topY + Math.sin(rad) * len * 0.55 + 28 * scale;
    const mx = topX + Math.cos(rad) * len * 0.5, my = topY + Math.sin(rad) * len * 0.35 - 14 * scale;
    return `M${topX} ${topY} Q${mx} ${my} ${ex} ${ey}`;
  }).join(' ');
  return `<g fill="none" stroke-linecap="round">
    <path d="${trunk}" stroke="#160716" stroke-width="${11 * scale}"/>
    <path d="${trunk}" stroke="#ff6a3d" stroke-opacity=".5" stroke-width="${2 * scale}" transform="translate(${4 * scale} 0)"/>
    <path d="${fronds}" stroke="#160716" stroke-width="${9 * scale}"/>
    <path d="${fronds}" stroke="#ff6a3d" stroke-opacity=".4" stroke-width="${1.6 * scale}" transform="translate(0 -${3 * scale})"/></g>`;
}
// Volcano with a smoke plume, sitting on the horizon.
function volcano(x, horizon, w, h, withSmoke = true) {
  const top = horizon - h, rim = w * 0.12;
  const smoke = !withSmoke ? '' : [0, 1, 2, 3].map((i) => `<circle cx="${x + i * w * 0.07}" cy="${top - 30 - i * 38}" r="${18 + i * 12}" fill="#3a1030" opacity="${0.7 - i * 0.14}"/>`).join('');
  return `${smoke}<path d="M${x - w / 2} ${horizon} L${x - rim} ${top} L${x + rim} ${top} L${x + w / 2} ${horizon} Z" fill="#2a0c2a"/>
    <path d="M${x - rim} ${top} L${x + rim} ${top} L${x + rim * 0.6} ${top + 14} L${x - rim * 0.5} ${top + 10} Z" fill="#ff6a3d" opacity=".85"/>`;
}
// Long-necked dinosaur silhouette (an original simple shape), standing on the horizon.
function sauropod(x, horizon, s = 1, flip = false) {
  const k = (n) => n * s;
  const d = `M0 0 C${k(10)} ${k(-30)} ${k(40)} ${k(-48)} ${k(90)} ${k(-50)} C${k(120)} ${k(-52)} ${k(140)} ${k(-80)} ${k(150)} ${k(-130)} C${k(155)} ${k(-160)} ${k(175)} ${k(-168)} ${k(190)} ${k(-160)} L${k(186)} ${k(-150)} C${k(172)} ${k(-152)} ${k(168)} ${k(-120)} ${k(160)} ${k(-90)} C${k(152)} ${k(-50)} ${k(140)} ${k(-30)} ${k(120)} ${k(-20)} L${k(118)} 0 L${k(104)} 0 L${k(100)} ${k(-16)} L${k(60)} ${k(-14)} L${k(56)} 0 L${k(42)} 0 L${k(38)} ${k(-16)} C${k(10)} ${k(-14)} ${k(-40)} ${k(-6)} ${k(-90)} ${k(-2)} C${k(-40)} ${k(-12)} ${k(-10)} ${k(-8)} 0 0 Z`;
  return `<path d="${d}" fill="#160716" transform="translate(${x} ${horizon}) scale(${flip ? -1 : 1} 1)"/>`;
}
// Sea below the horizon with sun glints, plus an optional road in perspective.
function sea(w, h, horizon, sunX) {
  const id = 'sea' + uid++;
  const glints = Array.from({ length: 9 }, (_, i) => {
    const y = horizon + 10 + i * i * 4.2, half = 120 - i * 9;
    return `<rect x="${sunX - half}" y="${y}" width="${half * 2}" height="${3 + i * 0.4}" rx="2" fill="${S.string}" opacity="${0.75 - i * 0.07}"/>`;
  }).join('');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fae9f"/><stop offset=".3" stop-color="#1f5c66"/><stop offset="1" stop-color="${T['--sidebar']}"/></linearGradient></defs>
    <rect x="0" y="${horizon}" width="${w}" height="${h - horizon}" fill="url(#${id})"/>${glints}`;
}
function road(w, h, horizon, vanishX) {
  const dashes = Array.from({ length: 7 }, (_, i) => {
    const t1 = (i + 0.2) / 7, t2 = (i + 0.55) / 7, y1 = horizon + (h - horizon) * t1 ** 1.6, y2 = horizon + (h - horizon) * t2 ** 1.6;
    const x = (y) => vanishX + (w * 0.42 - vanishX) * ((y - horizon) / (h - horizon));
    return `<line x1="${x(y1)}" y1="${y1}" x2="${x(y2)}" y2="${y2}" stroke="#c9b6ff" stroke-width="${2 + t2 * 8}" stroke-linecap="round" opacity=".8"/>`;
  }).join('');
  return `<path d="M${vanishX - 6} ${horizon} L${vanishX + 6} ${horizon} L${w * 0.95} ${h} L${w * -0.1} ${h} Z" fill="#141a52"/>
    <path d="M${vanishX + 6} ${horizon} L${w * 0.95} ${h}" stroke="${S.keyword}" stroke-width="3" opacity=".6"/>${dashes}`;
}
// ---------- app window pieces ----------
const files = [
  ['folder', 'src', 0, ''], ['file', 'layers.ts', 1, ''], ['file', 'fossil.ts', 1, 'M'],
  ['file', 'bones.ts', 1, 'U'], ['file', 'dig.test.ts', 1, ''], ['file', 'README.md', 0, ''], ['file', 'package.json', 0, ''],
];
const deco = { M: T['--git-decoration-modified'], U: T['--git-decoration-untracked'] };
function sidebar(active = 'fossil.ts') {
  return `<aside class="side">
    <div class="side-h">Explorer</div>
    ${files.map(([kind, name, depth, g]) => `<div class="row${name === active ? ' on' : ''}" style="padding-left:${14 + depth * 16}px">
      <span class="ico ${kind}"></span><span class="nm" style="${g ? `color:${deco[g]}` : ''}">${name}</span>${g ? `<span class="g" style="color:${deco[g]}">${g}</span>` : ''}</div>`).join('')}
    <div class="side-h wt">Worktrees</div>
    <div class="row wt-on"><span class="dot"></span><span class="nm">main</span></div>
    <div class="row"><span class="dot off"></span><span class="nm">feature/carbon-dating</span></div>
  </aside>`;
}
function tabs(items, active) {
  return `<div class="tabs">${items.map((t) => `<div class="tab${t === active ? ' on' : ''}">${t}</div>`).join('')}</div>`;
}
const TERMINAL_LINES = [
  [['p', '~/dig-site'], ['d', ' on '], ['m', 'main'], ['g', ' ✓']],
  [['y', '❯ '], ['f', 'npm test']],
  [['g', '  ✓ '], ['f', 'scan stays inside the dig site '], ['d', '(12 ms)']],
  [['g', '  ✓ '], ['f', 'excavate returns the total depth '], ['d', '(4 ms)']],
  [['r', '  ✗ '], ['f', 'excavate refuses fossils over 120 kg']],
  [['d', '      Expected: '], ['g', '"Rex is too heavy to lift"']],
  [['d', '      Received: '], ['r', 'undefined']],
  [['f', '  Tests: '], ['g', '2 passed'], ['d', ', '], ['r', '1 failed']],
  [['y', '❯ '], ['f', 'git status --short']],
  [['y', '  M '], ['f', 'src/fossil.ts']],
  [['g', ' ?? '], ['f', 'src/bones.ts']],
  [['y', '❯ '], ['cur', ' ']],
];
const TC = { p: term.blue, d: term.brightBlack, m: term.magenta, g: term.green, y: term.yellow, f: term.foreground, r: term.red, c: term.cyan };
function terminalBody(lines = TERMINAL_LINES) {
  return `<div class="term">${lines.map((segs) => `<div>${segs.map(([k, t]) => k === 'cur' ? `<span class="cursor"></span>` : `<span style="color:${TC[k]}">${esc(t)}</span>`).join('')}</div>`).join('')}</div>`;
}

const CSS = `
@font-face{font-family:'Bricolage Grotesque',sans-serif;src:url('${FONTS}/bricolage-grotesque.woff2') format('woff2');font-weight:200 800;font-display:block}
@font-face{font-family:'JetBrains Mono';src:url('${FONTS}/jetbrains-mono.woff2') format('woff2');font-weight:100 800;font-display:block}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:var(--w);height:var(--h);overflow:hidden}
body{background:${T['--sidebar']};font-family:'Bricolage Grotesque',system-ui,sans-serif;color:${T['--foreground']}}
.scene{position:absolute;inset:0;background:radial-gradient(120% 90% at 85% 10%, ${T['--card']} 0%, ${T['--background']} 45%, ${T['--sidebar']} 100%)}
.scene svg{position:absolute;inset:0}
.win{position:absolute;border-radius:14px;overflow:hidden;background:${T['--editor-surface']};
  box-shadow:0 0 0 1px ${T['--border']}, 0 40px 80px -20px rgba(5,2,30,.75), 0 0 120px -30px ${T['--primary']}55;display:grid;grid-template-rows:38px 1fr}
.bar{background:${T['--sidebar']};display:flex;align-items:center;gap:8px;padding:0 16px;border-bottom:1px solid ${T['--border']}}
.bar i{width:12px;height:12px;border-radius:50%;display:block}
.bar .ttl{margin-left:14px;font:500 13px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}}
.body{display:grid;grid-template-columns:var(--side,230px) 1fr;min-height:0}
.side{background:${T['--sidebar']};border-right:1px solid ${T['--sidebar-border']};padding:12px 0;font:13.5px 'JetBrains Mono',monospace;color:${T['--sidebar-foreground']}}
.side-h{padding:4px 16px 10px;font:600 12px 'Bricolage Grotesque',sans-serif;color:${T['--muted-foreground']};letter-spacing:.02em}
.side-h.wt{margin-top:18px}
.row{display:flex;align-items:center;gap:9px;height:28px;padding-right:12px}
.row.on{background:${T['--sidebar-accent']};color:${T['--sidebar-accent-foreground']};box-shadow:inset 3px 0 ${T['--primary']}}
.row.wt-on{background:${T['--worktree-sidebar-active']};color:#fff}
.row .g{margin-left:auto;font-weight:600}
.ico{width:12px;height:12px;border-radius:3px;background:${T['--secondary']};box-shadow:inset 0 0 0 1.5px ${T['--muted-foreground']}88}
.ico.folder{background:${T['--primary']}cc;box-shadow:none}
.dot{width:9px;height:9px;border-radius:50%;background:${T['--diff-added']};margin-left:2px}
.dot.off{background:${T['--muted-foreground']}66}
.main{display:grid;grid-template-rows:40px 1fr var(--termh,0px);min-width:0;min-height:0}
.tabs{display:flex;background:${T['--tab-bar']};border-bottom:1px solid ${T['--border']}}
.tab{padding:0 20px;display:flex;align-items:center;font:13.5px 'JetBrains Mono',monospace;color:${T['--tab-inactive-foreground']};border-right:1px solid ${T['--border']}}
.tab.on{background:${T['--tab-active']};color:${T['--tab-active-foreground']};box-shadow:inset 0 2px ${T['--tab-active-indicator']}}
.code{padding:16px 0;font:15px/1.75 'JetBrains Mono',monospace;color:${S.variable};white-space:pre;overflow:hidden}
.ln{display:flex}.ln.cur{background:${T['--accent']}66}
.no{width:56px;padding-right:20px;text-align:right;color:${T['--muted-foreground']}88;flex:none}
.c{color:${S.comment};font-style:italic}.s{color:${S.string}}.k{color:${S.keyword}}.f{color:${S.fn}}.n{color:${S.number}}
.t{color:${S.type}}.v{color:${S.variable}}.p{color:${S.property}}.u{color:${S.punct}}.o{color:${S.op}}
.sel{background:${T['--editor-selection']};border-radius:3px}
.panel{border-top:1px solid ${T['--border']};background:${term.background};display:grid;grid-template-rows:34px 1fr;min-height:0}
.panel-h{display:flex;gap:22px;align-items:center;padding:0 18px;font:600 12.5px 'Bricolage Grotesque',sans-serif;color:${T['--muted-foreground']}}
.panel-h b{color:${T['--foreground']};font-weight:600;box-shadow:0 2px ${T['--primary']};padding:6px 0}
.term{padding:6px 18px;font:14px/1.65 'JetBrains Mono',monospace;white-space:pre;overflow:hidden}
.cursor{display:inline-block;width:9px;height:17px;background:${term.cursor};vertical-align:-3px}
.copy{position:absolute}
h1{font-weight:800;letter-spacing:-.025em;line-height:.98}
.lede{font-weight:400;color:${T['--muted-foreground']};line-height:1.45}
.chip{display:inline-flex;align-items:center;gap:10px;font:500 15px 'JetBrains Mono',monospace;color:${T['--foreground']}}
.chip i{width:18px;height:18px;border-radius:50%;display:block}
.diff .ln{position:relative}
.diff .add{background:${T['--diff-added-background']}}.diff .del{background:${T['--diff-removed-background']}}
.diff .add .no::after{content:'+';color:${T['--diff-added']};position:absolute;left:62px}
.diff .del .no::after{content:'−';color:${T['--diff-removed']};position:absolute;left:62px}
.diff .src{padding-left:22px}
.we-a{background:${T['--diff-added-emphasis']};border-radius:3px}.we-d{background:${T['--diff-removed-emphasis']};border-radius:3px}
.split{display:grid;grid-template-columns:1fr 1fr}.split>div+div{border-left:1px solid ${T['--border']}}
.colh{padding:10px 20px;font:600 13px 'Bricolage Grotesque',sans-serif;color:${T['--muted-foreground']};border-bottom:1px solid ${T['--border']};background:${T['--card']}}
`;

const DOTS = `<i style="background:${term.red}"></i><i style="background:${term.yellow}"></i><i style="background:${term.green}"></i>`;
function page(w, h, inner) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>:root{--w:${w}px;--h:${h}px}${CSS}</style></head><body>${inner}</body></html>`;
}
function scenery(w, h, seed, extra = '', horizon = h * 0.62) {
  const id = 'sky' + uid++;
  return `<div class="scene"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="${horizon / h}">
      ${SKY.map((c, i) => `<stop offset="${i / (SKY.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#${id})"/>
    ${stars(w, horizon * 0.6, Math.round(w * h / 9000), seed)}${extra}</svg></div>`;
}


// ---------- the shots ----------
const shots = {};

// Cover: headline over a dusk lake, a volcano against the sun and a dinosaur wading in the water.
shots.cover = { w: 1600, h: 1000, scale: 1, html: page(1600, 1000, `
  ${scenery(1600, 1000, 7, `
    ${sun(1200, 600, 230)}${volcano(880, 600, 380, 250)}${sea(1600, 1000, 600, 1200)}${sauropod(270, 840, 1.3)}
    ${palm(-20, 1010, 400, 1, 0.8)}${palm(1585, 1010, 700, -1, 1.15)}
  `, 600)}
  <div class="copy" style="left:96px;top:190px;width:560px">
    <h1 style="font-size:96px">Cretaceous<br>for Orca</h1>
    <p class="lede" style="font-size:25px;margin-top:28px;max-width:470px">A prehistoric dusk theme: deep plum, a teal highlight and vivid code colors.</p>
    <div style="display:flex;flex-wrap:wrap;gap:18px 26px;margin-top:44px">
      ${[['Teal', T['--primary']], ['Coral', S.keyword], ['Gold', S.string], ['Violet', S.type], ['Sand', S.number]].map(([n, c]) => `<span class="chip"><i style="background:${c}"></i>${n}</span>`).join('')}
    </div>
  </div>
  <div class="win" style="left:690px;top:560px;width:1000px;height:600px;--side:220px;transform:rotate(-2.5deg)">
    <div class="bar">${DOTS}<span class="ttl">dig-site</span></div>
    <div class="body">${sidebar()}
      <div class="main">${tabs(['fossil.ts', 'layers.ts', 'README.md'], 'fossil.ts')}${codeBlock(CODE, { active: 10 })}</div>
    </div>
  </div>`) };

// Editor: the whole workspace, sidebar + code + terminal.
shots.editor = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 11, `${sun(1150, 60, 150)}${sea(1280, 800, 60, 1150)}`, 60)}
  <div class="win" style="left:48px;top:40px;width:1184px;height:720px;--side:220px;--termh:232px">
    <div class="bar">${DOTS}<span class="ttl">dig-site</span></div>
    <div class="body">${sidebar()}
      <div class="main">${tabs(['fossil.ts', 'layers.ts', 'bones.ts'], 'fossil.ts')}${codeBlock(CODE.slice(0, 16), { active: 10 }).replace('class="code"', 'class="code" style="font-size:14px;line-height:1.62"')}
        <div class="panel"><div class="panel-h"><b>Terminal</b><span>Problems</span><span>Output</span></div>${terminalBody(TERMINAL_LINES.slice(0, 7))}</div>
      </div>
    </div>
  </div>`) };

// Diff: side by side, with row tints and stronger word highlights.
const before = [
  "// Map the dig site before it gets dark",
  "export function excavate(fossil: Fossil): number {",
  "  const path = scan(fossil, { depth: 4 });",
  "  if (fossil.kg > 200) {",
  "    return 0;",
  "  }",
  "  return path.length;",
  "}",
  "",
  "export const MAX_DEPTH = 30;",
];
const after = [
  "// Map the dig site before it gets dark",
  "export function excavate(fossil: Fossil): number {",
  "  const path = scan(fossil, { depth: 12 });",
  "  if (fossil.kg > 120) {",
  "    throw new Error(`${fossil.name} is too heavy`);",
  "  }",
  "  return path.reduce((sum, layer) => sum + layer.cm, 0);",
  "}",
  "",
  "export const MAX_DEPTH = 30;",
];
function diffSide(lines, kind, changed, words) {
  return `<div class="code diff" style="font-size:15px">${lines.map((l, i) => {
    let src = highlight(l);
    for (const w of words[i] ?? []) src = src.replace(`>${esc(w)}<`, `><span class="${kind === 'add' ? 'we-a' : 'we-d'}">${esc(w)}</span><`);
    return `<div class="ln ${changed.includes(i) ? kind : ''}"><span class="no">${i + 39}</span><span class="src">${src}</span></div>`;
  }).join('')}</div>`;
}
shots.diff = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 23, `${sun(1080, 205, 150)}${sauropod(780, 205, 0.7)}${sea(1280, 800, 205, 1080)}${palm(1262, 820, 560, -1, 0.9)}`, 205)}
  <div class="copy" style="left:64px;top:56px"><h1 style="font-size:46px">Changes you can read at a glance</h1>
    <p class="lede" style="font-size:19px;margin-top:10px">Teal and rust rows stay distinct for color-blind eyes too.</p></div>
  <div class="win" style="left:48px;top:230px;width:1184px;height:440px;grid-template-rows:38px 40px 1fr">
    <div class="bar">${DOTS}<span class="ttl">src/fossil.ts — working tree</span></div>
    ${tabs(['fossil.ts (diff)', 'bones.ts'], 'fossil.ts (diff)')}
    <div class="split"><div><div class="colh">Before</div>${diffSide(before, 'del', [2, 3, 4, 6], { 2: ['4'], 3: ['200'], 4: ['return', '0'], 6: ['length'] })}</div>
      <div><div class="colh">After</div>${diffSide(after, 'add', [2, 3, 4, 6], { 2: ['12'], 3: ['120'], 4: ['throw'], 6: ['reduce'] })}</div></div>
  </div>`) };

// Terminal: the 16-color palette at work, plus the swatches.
const ansi = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
shots.terminal = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 31, `${sun(1030, 690, 170)}${sea(1280, 800, 690, 1030)}${palm(1250, 820, 560, 1, 0.9)}`, 690)}
  <div class="copy" style="left:64px;top:56px"><h1 style="font-size:46px">A terminal that matches</h1>
    <p class="lede" style="font-size:19px;margin-top:10px">Sixteen colors tuned to stay readable on plum.</p></div>
  <div class="win" style="left:64px;top:230px;width:760px;height:410px;grid-template-rows:38px 1fr">
    <div class="bar">${DOTS}<span class="ttl">zsh — dig-site</span></div>
    <div style="background:${term.background}">${terminalBody().replace('class="term"', 'class="term" style="font-size:16.5px;padding-top:14px"')}</div>
  </div>
  <div class="copy" style="left:870px;top:250px;display:grid;grid-template-columns:repeat(2,150px);gap:16px 20px">
    ${ansi.map((n) => {
      const b = `bright${n[0].toUpperCase()}${n.slice(1)}`;
      return `<div style="display:flex;gap:10px;align-items:center">
        <span style="width:34px;height:34px;border-radius:50%;background:${term[n]};box-shadow:0 0 0 2px ${T['--border']}"></span>
        <span style="width:34px;height:34px;border-radius:50%;background:${term[b]};box-shadow:0 0 0 2px ${T['--border']}"></span>
        <span style="font:500 14px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">${n}</span></div>`;
    }).join('')}
  </div>`) };

// Palette: every color as a little sun, labelled with its job and hex.
const bodies = [
  ['Highlight', T['--primary'], 0], ['Functions & links', S.fn, 1], ['Keywords', S.keyword, 2], ['Strings', S.string, 3],
  ['Numbers', S.number, 4], ['Types', S.type, 5], ['Properties', S.property, 6], ['Comments', S.comment, 7],
];
shots.palette = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 47, `${sun(640, 735, 130)}${volcano(150, 735, 220, 85, false)}${sea(1280, 800, 735, 640)}${palm(30, 820, 640, 1, 1)}${palm(1250, 820, 600, -1, 0.95)}`, 735)}
  <div class="copy" style="left:0;right:0;top:64px;text-align:center"><h1 style="font-size:52px">The palette</h1>
    <p class="lede" style="font-size:19px;margin-top:12px">Every color has one job, and every one is checked for contrast on its background.</p></div>
  <div class="copy" style="left:80px;right:80px;top:250px;display:grid;grid-template-columns:repeat(4,1fr);gap:46px 30px">
    ${bodies.map(([label, c]) => `<div style="display:flex;flex-direction:column;align-items:center;gap:12px">
      <svg width="96" height="96" viewBox="0 0 96 96">${swatchSun(c)}</svg>
      <div style="font-weight:600;font-size:19px">${label}</div>
      <div style="font:500 14px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">${c}</div></div>`).join('')}
  </div>
  <div class="copy" style="left:0;right:0;bottom:46px;display:flex;justify-content:center;gap:16px">
    ${[['Editor', T['--editor-surface']], ['Sidebar', T['--sidebar']], ['Cards', T['--card']], ['Hover', T['--accent']], ['Text', T['--foreground']], ['Muted', T['--muted-foreground']]].map(([n, c]) =>
      `<div style="display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:999px;background:${T['--sidebar']}cc;box-shadow:0 0 0 1px ${T['--border']}">
        <span style="width:20px;height:20px;border-radius:6px;background:${c};box-shadow:0 0 0 1px #ffffff33"></span>
        <span style="font-size:15px">${n}</span><span style="font:13px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">${c}</span></div>`).join('')}
  </div>`) };

function swatchSun(c) {
  const id = 'sw' + uid++;
  return `<defs><mask id="${id}"><rect width="96" height="96" fill="#fff"/>${[56, 66, 75, 83].map((y, i) => `<rect y="${y}" width="96" height="${2 + i}" fill="#000"/>`).join('')}</mask></defs>
    <circle cx="48" cy="48" r="44" fill="${c}" opacity=".18"/><circle cx="48" cy="48" r="38" fill="${c}" mask="url(#${id})"/>`;
}

// ---------- render ----------
mkdirSync(BUILD, { recursive: true });
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
for (const [name, { w, h, scale, html }] of Object.entries(shots)) {
  if (only.length && !only.includes(name)) continue;
  const file = join(BUILD, `${name}.html`);
  writeFileSync(file, html);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`, '--virtual-time-budget=8000',
    `--screenshot=${join(OUT, `${name}.png`)}`, pathToFileURL(file).href,
  ], { stdio: 'pipe' });
  console.log(`rendered ${name}.png (${w * scale}x${h * scale})`);
}
