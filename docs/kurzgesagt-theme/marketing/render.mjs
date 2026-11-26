#!/usr/bin/env node
// Renders the Kurzgesagt theme's store images from the theme's own JSON, so the images
// always match the shipped colors. Usage (from the repo root):
//   node docs/kurzgesagt-theme/marketing/render.mjs
// Writes HTML to docs/kurzgesagt-theme/marketing/build/ and PNGs to plugins/kurzgesagt-theme/images/.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../..');
const PLUGIN = join(REPO, 'plugins/kurzgesagt-theme');
const BUILD = join(HERE, 'build');
const OUT = join(PLUGIN, 'images');
const FONTS = pathToFileURL(join(REPO, 'docs/shared/fonts')).href;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const theme = JSON.parse(readFileSync(join(PLUGIN, 'themes/kurzgesagt.json'), 'utf8'));
const term = JSON.parse(readFileSync(join(PLUGIN, 'terminal/kurzgesagt.json'), 'utf8')).terminal;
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

const CODE = `// Plot a probe's path around the sun
import { orbit, type Body } from './physics';

interface Probe extends Body {
  name: string;
  fuel: number;
}

export async function launch(probe: Probe): Promise<number> {
  const g = 6.674e-11;
  const path = orbit(probe, { around: 'Sun', steps: 360 });
  if (probe.fuel < 0.2) {
    throw new Error(\`\${probe.name} needs more fuel\`);
  }
  return path.reduce((total, step) => total + step.distance, 0);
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
// Flat planet: base disc, a darker crescent clipped inside it, optional ring.
function planet(id, cx, cy, r, color, { ring = false, tilt = -18 } = {}) {
  return `
  <clipPath id="clip-${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
  ${ring ? `<ellipse cx="${cx}" cy="${cy}" rx="${r * 1.9}" ry="${r * 0.45}" fill="none" stroke="${color}" stroke-opacity=".55" stroke-width="${r * 0.12}" transform="rotate(${tilt} ${cx} ${cy})"/>` : ''}
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>
  <circle cx="${cx + r * 0.45}" cy="${cy + r * 0.35}" r="${r}" fill="#000" opacity=".22" clip-path="url(#clip-${id})"/>
  <circle cx="${cx - r * 0.35}" cy="${cy - r * 0.38}" r="${r * 0.22}" fill="#fff" opacity=".28"/>`;
}
function sun(cx, cy, r) {
  const halos = [2.6, 2.05, 1.6, 1.28].map((k, i) => `<circle cx="${cx}" cy="${cy}" r="${r * k}" fill="${T['--primary']}" opacity="${[0.06, 0.1, 0.16, 0.28][i]}"/>`).join('');
  return `${halos}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${T['--primary']}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.78}" fill="${S.number}" opacity=".55"/>`;
}
function orbitRing(cx, cy, rx, ry, tilt) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round" transform="rotate(${tilt} ${cx} ${cy})"/>`;
}

// ---------- app window pieces ----------
const files = [
  ['folder', 'src', 0, ''], ['file', 'physics.ts', 1, ''], ['file', 'probe.ts', 1, 'M'],
  ['file', 'stars.ts', 1, 'U'], ['file', 'orbit.test.ts', 1, ''], ['file', 'README.md', 0, ''], ['file', 'package.json', 0, ''],
];
const deco = { M: T['--git-decoration-modified'], U: T['--git-decoration-untracked'] };
function sidebar(active = 'probe.ts') {
  return `<aside class="side">
    <div class="side-h">Explorer</div>
    ${files.map(([kind, name, depth, g]) => `<div class="row${name === active ? ' on' : ''}" style="padding-left:${14 + depth * 16}px">
      <span class="ico ${kind}"></span><span class="nm" style="${g ? `color:${deco[g]}` : ''}">${name}</span>${g ? `<span class="g" style="color:${deco[g]}">${g}</span>` : ''}</div>`).join('')}
    <div class="side-h wt">Worktrees</div>
    <div class="row wt-on"><span class="dot"></span><span class="nm">main</span></div>
    <div class="row"><span class="dot off"></span><span class="nm">feature/heat-shield</span></div>
  </aside>`;
}
function tabs(items, active) {
  return `<div class="tabs">${items.map((t) => `<div class="tab${t === active ? ' on' : ''}">${t}</div>`).join('')}</div>`;
}
const TERMINAL_LINES = [
  [['p', '~/space-probe'], ['d', ' on '], ['m', 'main'], ['g', ' ✓']],
  [['y', '❯ '], ['f', 'npm test']],
  [['g', '  ✓ '], ['f', 'orbit stays closed after 360 steps '], ['d', '(12 ms)']],
  [['g', '  ✓ '], ['f', 'launch returns the total distance '], ['d', '(4 ms)']],
  [['r', '  ✗ '], ['f', 'launch refuses to start without fuel']],
  [['d', '      Expected: '], ['g', '"Voyager needs more fuel"']],
  [['d', '      Received: '], ['r', 'undefined']],
  [['f', '  Tests: '], ['g', '2 passed'], ['d', ', '], ['r', '1 failed']],
  [['y', '❯ '], ['f', 'git status --short']],
  [['y', '  M '], ['f', 'src/probe.ts']],
  [['g', ' ?? '], ['f', 'src/stars.ts']],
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
function scenery(w, h, seed, extra = '') {
  return `<div class="scene"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${stars(w, h, Math.round(w * h / 5200), seed)}${extra}</svg></div>`;
}

// ---------- the shots ----------
const shots = {};

// Cover: headline + a solar system of syntax colors, with the editor sitting in its orbit.
shots.cover = { w: 1600, h: 1000, scale: 1, html: page(1600, 1000, `
  ${scenery(1600, 1000, 7, `
    ${orbitRing(1270, 130, 760, 300, -14)}${orbitRing(1270, 130, 1050, 430, -14)}
    ${sun(1350, 70, 150)}
    ${planet('a', 620, 170, 26, S.fn)}
    ${planet('b', 300, 880, 44, S.keyword, { ring: true, tilt: 20 })}
    ${planet('c', 1520, 560, 20, S.string)}
    ${planet('d', 560, 950, 16, S.type)}
  `)}
  <div class="copy" style="left:96px;top:250px;width:520px">
    <h1 style="font-size:96px">Kurzgesagt<br>for Orca</h1>
    <p class="lede" style="font-size:25px;margin-top:28px;max-width:470px">A bright night-sky theme: deep indigo, a gold highlight and vivid code colors.</p>
    <div style="display:flex;flex-wrap:wrap;gap:18px 26px;margin-top:44px">
      ${[['Gold', T['--primary']], ['Teal', S.fn], ['Pink', S.keyword], ['Lime', S.string], ['Orange', S.type]].map(([n, c]) => `<span class="chip"><i style="background:${c}"></i>${n}</span>`).join('')}
    </div>
    <p style="margin-top:48px;font-size:15px;color:${T['--muted-foreground']}">Fan-made, inspired by Kurzgesagt. Not affiliated.</p>
  </div>
  <div class="win" style="left:690px;top:300px;width:1010px;height:620px;--side:220px;transform:rotate(-2.5deg)">
    <div class="bar">${DOTS}<span class="ttl">space-probe</span></div>
    <div class="body">${sidebar()}
      <div class="main">${tabs(['probe.ts', 'physics.ts', 'README.md'], 'probe.ts')}${codeBlock(CODE, { active: 10 })}</div>
    </div>
  </div>`) };

// Editor: the whole workspace, sidebar + code + terminal.
shots.editor = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 11, `${sun(1230, 40, 90)}${planet('e', 70, 740, 30, S.keyword, { ring: true })}${planet('f', 1215, 760, 14, S.fn)}`)}
  <div class="win" style="left:48px;top:40px;width:1184px;height:720px;--side:220px;--termh:232px">
    <div class="bar">${DOTS}<span class="ttl">space-probe</span></div>
    <div class="body">${sidebar()}
      <div class="main">${tabs(['probe.ts', 'physics.ts', 'stars.ts'], 'probe.ts')}${codeBlock(CODE.slice(0, 16), { active: 10 }).replace('class="code"', 'class="code" style="font-size:14px;line-height:1.62"')}
        <div class="panel"><div class="panel-h"><b>Terminal</b><span>Problems</span><span>Output</span></div>${terminalBody(TERMINAL_LINES.slice(0, 7))}</div>
      </div>
    </div>
  </div>`) };

// Diff: side by side, with row tints and stronger word highlights.
const before = [
  "// Plot a probe's path around the sun",
  "export function launch(probe: Probe): number {",
  "  const path = orbit(probe, { steps: 90 });",
  "  if (probe.fuel < 0.1) {",
  "    return 0;",
  "  }",
  "  return path.length;",
  "}",
  "",
  "export const MAX_STEPS = 720;",
];
const after = [
  "// Plot a probe's path around the sun",
  "export function launch(probe: Probe): number {",
  "  const path = orbit(probe, { steps: 360 });",
  "  if (probe.fuel < 0.2) {",
  "    throw new Error(`${probe.name} needs fuel`);",
  "  }",
  "  return path.reduce((sum, s) => sum + s.km, 0);",
  "}",
  "",
  "export const MAX_STEPS = 720;",
];
function diffSide(lines, kind, changed, words) {
  return `<div class="code diff" style="font-size:15px">${lines.map((l, i) => {
    let src = highlight(l);
    for (const w of words[i] ?? []) src = src.replace(`>${esc(w)}<`, `><span class="${kind === 'add' ? 'we-a' : 'we-d'}">${esc(w)}</span><`);
    return `<div class="ln ${changed.includes(i) ? kind : ''}"><span class="no">${i + 39}</span><span class="src">${src}</span></div>`;
  }).join('')}</div>`;
}
shots.diff = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 23, `${sun(1230, 50, 80)}${planet('g', 80, 740, 30, S.string, { ring: true, tilt: -25 })}`)}
  <div class="copy" style="left:64px;top:56px"><h1 style="font-size:46px">Changes you can read at a glance</h1>
    <p class="lede" style="font-size:19px;margin-top:10px">Teal and rust rows stay distinct for color-blind eyes too.</p></div>
  <div class="win" style="left:48px;top:230px;width:1184px;height:440px;grid-template-rows:38px 40px 1fr">
    <div class="bar">${DOTS}<span class="ttl">src/probe.ts — working tree</span></div>
    ${tabs(['probe.ts (diff)', 'stars.ts'], 'probe.ts (diff)')}
    <div class="split"><div><div class="colh">Before</div>${diffSide(before, 'del', [2, 3, 4, 6], { 2: ['90'], 3: ['0.1'], 4: ['return', '0'], 6: ['length'] })}</div>
      <div><div class="colh">After</div>${diffSide(after, 'add', [2, 3, 4, 6], { 2: ['360'], 3: ['0.2'], 4: ['throw'], 6: ['reduce'] })}</div></div>
  </div>`) };

// Terminal: the 16-color palette at work, plus the swatches.
const ansi = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
shots.terminal = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 31, `${sun(1180, 700, 110)}${planet('h', 1200, 110, 22, S.fn)}`)}
  <div class="copy" style="left:64px;top:56px"><h1 style="font-size:46px">A terminal that matches</h1>
    <p class="lede" style="font-size:19px;margin-top:10px">Sixteen colors tuned to stay readable on indigo.</p></div>
  <div class="win" style="left:64px;top:230px;width:760px;height:410px;grid-template-rows:38px 1fr">
    <div class="bar">${DOTS}<span class="ttl">zsh — space-probe</span></div>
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

// Palette: every color as a body in one system, labelled with its job and hex.
const bodies = [
  ['Highlight', T['--primary'], 0], ['Functions & links', S.fn, 1], ['Keywords', S.keyword, 2], ['Strings', S.string, 3],
  ['Numbers', S.number, 4], ['Types', S.type, 5], ['Properties', S.property, 6], ['Comments', S.comment, 7],
];
shots.palette = { w: 1280, h: 800, scale: 2, html: page(1280, 800, `
  ${scenery(1280, 800, 47, `
    ${[260, 360, 460, 560].map((r, i) => orbitRing(640, 980, r * 1.55, r, 0)).join('')}
    ${sun(640, 980, 210)}
  `)}
  <div class="copy" style="left:0;right:0;top:64px;text-align:center"><h1 style="font-size:52px">The palette</h1>
    <p class="lede" style="font-size:19px;margin-top:12px">Every color has one job, and every one is checked for contrast on its background.</p></div>
  <div class="copy" style="left:80px;right:80px;top:250px;display:grid;grid-template-columns:repeat(4,1fr);gap:46px 30px">
    ${bodies.map(([label, c]) => `<div style="display:flex;flex-direction:column;align-items:center;gap:12px">
      <svg width="96" height="96" viewBox="0 0 96 96">${planet('p' + c.slice(1), 48, 48, 40, c)}</svg>
      <div style="font-weight:600;font-size:19px">${label}</div>
      <div style="font:500 14px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">${c}</div></div>`).join('')}
  </div>
  <div class="copy" style="left:0;right:0;bottom:46px;display:flex;justify-content:center;gap:16px">
    ${[['Editor', T['--editor-surface']], ['Sidebar', T['--sidebar']], ['Cards', T['--card']], ['Hover', T['--accent']], ['Text', T['--foreground']], ['Muted', T['--muted-foreground']]].map(([n, c]) =>
      `<div style="display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:999px;background:${T['--sidebar']}cc;box-shadow:0 0 0 1px ${T['--border']}">
        <span style="width:20px;height:20px;border-radius:6px;background:${c};box-shadow:0 0 0 1px #ffffff33"></span>
        <span style="font-size:15px">${n}</span><span style="font:13px 'JetBrains Mono',monospace;color:${T['--muted-foreground']}">${c}</span></div>`).join('')}
  </div>`) };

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
