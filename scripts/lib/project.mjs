import { readFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const resolve = (...parts) => path.join(ROOT, ...parts);

export const readText = file => readFile(resolve(file), 'utf8');
export const writeText = (file, text) => writeFile(resolve(file), text);
export const readJSON = async file => JSON.parse(await readText(file));
export const writeJSON = (file, data) => writeText(file, JSON.stringify(data, null, 2) + '\n');

// The two designs: Classic at the site root and New in new/. Both read the same content/.
export const DESIGN_DIRS = ['', 'new/'];

// Files whose `?v=X.Y.Z` cache-busting query strings must track version.json.
export async function cacheBustedFiles() {
  const files = [];
  for (const dir of DESIGN_DIRS) {
    const js = (await readdir(resolve(`${dir}assets/js`))).filter(f => f.endsWith('.js')).map(f => `${dir}assets/js/${f}`);
    files.push(`${dir}index.html`, ...js);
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
