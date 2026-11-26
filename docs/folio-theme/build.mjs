#!/usr/bin/env node
// Builds Folio Light and Folio Dark from the hand-picked palettes below.
// Colors are chosen by eye; this script maps them onto Orca's tokens and enforces Folio's soft-contrast
// targets (APCA). scripts/verify-theme.mjs then checks WCAG 2, Orca's paint-time rules and color blindness.
// Usage (from the repo root): node docs/folio-theme/build.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../plugins/folio-theme');

// ---- palettes ----
// page/sheet/shelf/fold/rule: paper surfaces. ink: body text. pencil: comments. muted: secondary text.
export const PALETTES = {
  light: {
    title: 'Folio Light',
    page: '#f4eedf', // ivory page (editor)
    sheet: '#faf6ec', // lighter loose sheet (cards, popovers, inputs)
    shelf: '#ebe3d0', // sidebar, tab bar
    fold: '#e2d8c1', // hover and active rows
    secondary: '#e8dfca',
    rule: '#d3c7ab', // borders
    activeRule: '#b4a582',
    ink: '#3e372f', // iron-gall ink
    muted: '#554c40',
    pencil: '#6e6556', // comments, graphite pencil
    punct: '#6a6152',
    primary: '#2f5a8a', // indigo ink: buttons, focus, active tab
    onPrimary: '#faf6ec',
    highlighter: '#f2cf3a', // selection, as a yellow highlighter
    selectionAlpha: '66',
    chatSelectionAlpha: '80',
    link: '#3558ab',
    code: {
      strings: '#3558ab', // indigo ink
      keywords: '#8e2a49', // oxblood
      numbers: '#8c5518', // sepia
      functions: '#1b6a5b', // viridian
      types: '#70437a', // plum
      properties: '#3e372f', // body ink
      tags: '#8e2a49',
      attributes: '#8c5518',
      heading: '#8e2a49',
      inserted: '#24684f',
      deleted: '#b0301f',
      error: '#b8321c', // vermilion
    },
    diff: {
      added: '#2a6592', addedRow: '#dbe8ef', addedWord: '#b6d3e3', addedGutter: '#b0cde0',
      removed: '#b0452a', removedRow: '#f6e1cf', removedWord: '#ecc3a3', removedGutter: '#eabf9e',
    },
    git: { modified: '#70437a', renamed: '#3558ab' },
    chart: ['#2f5a8a', '#8c5518', '#1b6a5b', '#8e2a49', '#70437a'],
    terminal: {
      black: '#3e372f', red: '#b8461c', green: '#1b6a5b', yellow: '#86520f', blue: '#2f5a8a', magenta: '#7d3f7f', cyan: '#1f6a70', white: '#6e6556',
      brightBlack: '#8f8574', brightRed: '#8e2f22', brightGreen: '#1f553e', brightYellow: '#6c420b', brightBlue: '#244870', brightMagenta: '#643166', brightCyan: '#18555a', brightWhite: '#5a5246',
    },
  },
  dark: {
    title: 'Folio Dark',
    page: '#2c241c', // lamp-lit page
    sheet: '#362d24',
    shelf: '#251e17',
    fold: '#40362b',
    secondary: '#392f26',
    rule: '#4a3f31',
    activeRule: '#6c5d49',
    ink: '#eadec5', // cream
    muted: '#c2b49a',
    pencil: '#c4b59c', // comments, faded pencil
    punct: '#c4b59a',
    primary: '#e2b45f', // lamp amber
    onPrimary: '#2a221b',
    highlighter: '#d9a441',
    selectionAlpha: '47',
    chatSelectionAlpha: '52',
    link: '#8ecfe0',
    code: {
      strings: '#8ecfe0', // soft blue
      keywords: '#fca7bb', // dusty rose
      numbers: '#e2bf64', // amber
      functions: '#b2cf96', // sage
      types: '#cbadfe', // lilac
      properties: '#eadec5',
      tags: '#fca7bb',
      attributes: '#e2bf64',
      heading: '#fca7bb',
      inserted: '#8fd0b0',
      deleted: '#ffad93',
      error: '#ffad91', // coral
    },
    diff: {
      added: '#7fbfe0', addedRow: '#1b2f38', addedWord: '#2c4d5c', addedGutter: '#2a4a58',
      removed: '#f0946f', removedRow: '#40251a', removedWord: '#613a26', removedGutter: '#5c3826',
    },
    git: { modified: '#cbadfe', renamed: '#8ecfe0' },
    chart: ['#e2b45f', '#8ecfe0', '#b2cf96', '#fca7bb', '#cbadfe'],
    terminal: {
      black: '#4d4234', red: '#f0946f', green: '#8fd6c4', yellow: '#e2bf64', blue: '#a6bff5', magenta: '#d9a6d6', cyan: '#7dcfdc', white: '#cfc2a9',
      brightBlack: '#8a7b64', brightRed: '#ffb196', brightGreen: '#c2e5bc', brightYellow: '#f6cf8a', brightBlue: '#bfd6f3', brightMagenta: '#ecc4e9', brightCyan: '#afe2dc', brightWhite: '#f2e8d4',
    },
  },
};

// ---- APCA (APCA-W3 0.0.98G-4g), same constants as scripts/verify-theme.mjs ----
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
function apcaLc(text, bg) {
  const Y = (h) => { const [r, g, b] = rgb(h); const y = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
  const yt = Y(text), yb = Y(bg);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}

// Folio's targets: soft but readable. Body text between Lc 75 (APCA's body minimum) and 92 (stops short
// of maximum glare); colored code and comments at least Lc 60 (APCA's level for readable non-body text).
const TARGETS = { bodyMin: 75, bodyMax: 92, code: 60 };
const problems = [];
for (const [mode, p] of Object.entries(PALETTES)) {
  const lc = (c) => Math.abs(apcaLc(c, p.page));
  const body = lc(p.ink);
  if (body < TARGETS.bodyMin || body > TARGETS.bodyMax) problems.push(`${p.title}: body text Lc ${body.toFixed(1)} outside ${TARGETS.bodyMin}-${TARGETS.bodyMax}`);
  for (const [role, c] of Object.entries({ ...p.code, comments: p.pencil, punctuation: p.punct })) {
    if (lc(c) < TARGETS.code) problems.push(`${p.title}: ${role} Lc ${lc(c).toFixed(1)} < ${TARGETS.code} (${c})`);
  }
  if (process.env.FOLIO_DEBUG) {
    console.log(`${p.title}: body ${body.toFixed(1)}; ` + Object.entries({ ...p.code, comments: p.pencil, punctuation: p.punct }).map(([r, c]) => `${r} ${lc(c).toFixed(0)}`).join(', '));
  }
}
if (problems.length) {
  console.error(`Folio targets not met:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

// ---- Orca theme files ----
function theme(mode, p) {
  const c = p.code;
  const tokens = {
    '--background': p.page, '--editor-surface': p.page, '--foreground': p.ink,
    '--card': p.sheet, '--card-foreground': p.ink, '--popover': p.sheet, '--popover-foreground': p.ink,
    '--primary': p.primary, '--primary-foreground': p.onPrimary,
    '--secondary': p.secondary, '--secondary-foreground': p.ink,
    '--muted': p.page, '--muted-foreground': p.muted,
    '--accent': p.fold, '--accent-foreground': p.ink,
    '--border': p.rule, '--input': p.sheet, '--ring': p.primary,
    '--chart-1': p.chart[0], '--chart-2': p.chart[1], '--chart-3': p.chart[2], '--chart-4': p.chart[3], '--chart-5': p.chart[4],
    '--sidebar': p.shelf, '--sidebar-foreground': p.ink, '--sidebar-primary': p.primary, '--sidebar-primary-foreground': p.onPrimary,
    '--sidebar-accent': p.fold, '--sidebar-accent-foreground': p.ink, '--sidebar-border': p.rule, '--sidebar-ring': p.primary,
    '--worktree-sidebar': p.shelf, '--worktree-sidebar-foreground': p.ink, '--worktree-sidebar-accent': p.fold,
    '--worktree-sidebar-accent-foreground': p.ink, '--worktree-sidebar-border': p.rule, '--worktree-sidebar-ring': p.primary,
    '--worktree-sidebar-active': p.fold, '--worktree-sidebar-active-border': p.activeRule,
    '--host-badge': p.primary, '--host-badge-foreground': p.onPrimary,
    '--tab-bar': p.shelf, '--tab-active': p.page, '--tab-active-foreground': p.ink, '--tab-active-indicator': p.primary,
    '--tab-inactive': p.shelf, '--tab-inactive-foreground': p.muted,
    '--split-divider': p.rule, '--split-divider-hover': p.primary,
    '--chat-user-message': p.sheet, '--chat-bold-foreground': p.ink, '--chat-muted-foreground': p.muted,
    '--chat-inline-code': p.fold, '--chat-inline-code-foreground': p.ink, '--chat-code-block': p.shelf,
    '--chat-selection': p.highlighter + p.chatSelectionAlpha, '--chat-selection-foreground': p.ink,
    '--text-link': p.link, '--theme-accent-foreground': mode === 'light' ? p.onPrimary : p.page,
    '--editor-selection': p.highlighter + p.selectionAlpha,
    '--diff-added': p.diff.added, '--diff-added-background': p.diff.addedRow, '--diff-added-emphasis': p.diff.addedWord, '--diff-added-gutter': p.diff.addedGutter,
    '--diff-removed': p.diff.removed, '--diff-removed-background': p.diff.removedRow, '--diff-removed-emphasis': p.diff.removedWord, '--diff-removed-gutter': p.diff.removedGutter,
    '--git-decoration-added': p.diff.added, '--git-decoration-modified': p.git.modified, '--git-decoration-deleted': p.diff.removed,
    '--git-decoration-renamed': p.git.renamed, '--git-decoration-untracked': p.diff.added, '--git-decoration-copied': p.diff.added,
    '--git-decoration-ignored': p.muted,
  };
  const rule = (name, scope, foreground, fontStyle) => ({ name, scope, settings: fontStyle ? { foreground, fontStyle } : { foreground } });
  const tokenColors = [
    rule('Comments', ['comment', 'punctuation.definition.comment'], p.pencil, 'italic'),
    rule('Strings', ['string', 'punctuation.definition.string', 'string.regexp'], c.strings),
    rule('Keywords and storage', ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.control'], c.keywords, 'bold'),
    rule('Operators', ['keyword.operator'], p.punct),
    rule('Functions', ['entity.name.function', 'support.function', 'variable.function'], c.functions),
    rule('Numbers, constants, booleans', ['constant.numeric', 'constant.language', 'constant.character', 'constant.other', 'variable.other.constant', 'constant.character.escape'], c.numbers),
    rule('Types and classes', ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.other.inherited-class', 'storage.type.primitive'], c.types),
    rule('Variables', ['variable', 'variable.other', 'variable.parameter', 'variable.language'], p.ink),
    rule('Properties and object keys', ['variable.other.property', 'variable.other.object.property', 'meta.object-literal.key', 'support.type.property-name', 'entity.name.tag.yaml'], c.properties),
    rule('Punctuation', ['punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator'], p.punct),
    rule('Tags', ['entity.name.tag', 'punctuation.definition.tag'], c.tags),
    rule('Attributes', ['entity.other.attribute-name'], c.attributes, 'italic'),
    rule('Decorators', ['meta.decorator', 'punctuation.decorator', 'entity.name.function.decorator'], c.functions, 'italic'),
    rule('Markdown headings', ['markup.heading', 'entity.name.section.markdown', 'punctuation.definition.heading.markdown'], c.heading, 'bold'),
    rule('Markdown bold', ['markup.bold'], p.ink, 'bold'),
    rule('Markdown italic', ['markup.italic'], p.ink, 'italic'),
    rule('Markdown links', ['markup.underline.link', 'string.other.link'], p.link),
    rule('Markdown code', ['markup.inline.raw', 'markup.fenced_code.block'], c.numbers),
    rule('Inserted', ['markup.inserted'], c.inserted),
    rule('Deleted', ['markup.deleted'], c.deleted),
    rule('Invalid', ['invalid', 'invalid.illegal'], c.error, 'underline'),
  ];
  return { base: mode, tokens, tokenColors };
}

function terminal(mode, p) {
  return {
    schemaVersion: 1,
    mode,
    terminal: {
      background: p.page, foreground: p.ink, cursor: p.primary, cursorAccent: p.page, selectionBackground: p.fold,
      ...Object.fromEntries(['red', 'green', 'yellow', 'blue', 'magenta', 'cyan'].flatMap((k) => {
        const B = `bright${k[0].toUpperCase()}${k.slice(1)}`;
        return [[k, p.terminal[k]], [B, p.terminal[B]]];
      })),
      black: p.terminal.black, white: p.terminal.white, brightBlack: p.terminal.brightBlack, brightWhite: p.terminal.brightWhite,
    },
  };
}

for (const [mode, p] of Object.entries(PALETTES)) {
  writeFileSync(join(OUT, `themes/folio-${mode}.json`), JSON.stringify(theme(mode, p), null, 2) + '\n');
  writeFileSync(join(OUT, `terminal/folio-${mode}.json`), JSON.stringify(terminal(mode, p), null, 2) + '\n');
}
console.log('Folio: wrote both variants; all APCA targets met.');
