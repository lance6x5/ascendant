import { readFile, writeFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const resolve = (...parts) => path.join(ROOT, ...parts);

export const readText = file => readFile(resolve(file), 'utf8');
export const writeText = (file, text) => writeFile(resolve(file), text);
export const readJSON = async file => JSON.parse(await readText(file));
export const writeJSON = (file, data) => writeText(file, JSON.stringify(data, null, 2) + '\n');

/**
 * The design registry from assets/js/designs.js (a plain browser script), evaluated here.
 * Returns { list, DEFAULT, KEY, PARAM, resolve, carryHash, urlFor, decide, … }.
 */
export async function designRegistry() {
  // Run in this realm (so its arrays and objects compare normally) with a stand-in `window`.
  const run = vm.runInThisContext(`(function (window) {
${await readText('assets/js/designs.js')}
})`, { filename: 'assets/js/designs.js' });
  const fakeWindow = {};
  run(fakeWindow);
  return fakeWindow.AscendantDesigns;
}

/** Every design's folder ('' is the site root), from the registry. All of them read the same content/. */
export async function designDirs() {
  return (await designRegistry()).list.map(d => d.folder);
}

async function walk(dir, exts) {
  const out = [];
  for (const entry of await readdir(resolve(dir), { withFileTypes: true })) {
    const rel = `${dir}${entry.name}`;
    if (entry.isDirectory()) out.push(...await walk(`${rel}/`, exts));
    else if (exts.some(e => entry.name.endsWith(e))) out.push(rel);
  }
  return out;
}

// Files whose `?v=X.Y.Z` cache-busting query strings must track version.json: each design's
// pages, scripts and styles. The root design owns index.html, assets/js and assets/css.
export async function cacheBustedFiles() {
  const files = ['index.html', ...await walk('assets/js/', ['.js']), ...await walk('assets/css/', ['.css'])];
  for (const dir of await designDirs()) {
    if (dir) files.push(...await walk(dir, ['.html', '.js', '.css']));
  }
  return files;
}

export const CACHE_BUST_RE = /\?v=(\d+\.\d+\.\d+)/g;

// ---- CHANGELOG.md helpers (Keep a Changelog format) ----

const VERSION_HEADING_RE = /^## \[([^\]]+)\](?:\s*-\s*(\S+))?/;

/** Returns [{ version, date, start, end, body }] where start/end are line indexes. */
export function parseChangelog(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const sections = [];
  lines.forEach((line, i) => {
    const m = VERSION_HEADING_RE.exec(line);
    if (m) {
      if (sections.length) sections.at(-1).end = i;
      sections.push({ version: m[1], date: m[2] || null, start: i, end: lines.length });
    }
  });
  for (const s of sections) {
    s.body = lines.slice(s.start + 1, s.end).join('\n').trim();
  }
  return { lines, sections };
}

export const hasEntries = body => /^\s*[-*]\s+\S/m.test(body);
