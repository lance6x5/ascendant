#!/usr/bin/env node
// Cut a new release: bump version.json, move [Unreleased] notes in CHANGELOG.md into a
// dated version section, and update ?v= cache-busting strings.
//
//   npm run release -- patch        typo fixes, wording tweaks, small style fixes
//   npm run release -- minor        new lessons, modules, scenarios or features
//   npm run release -- major        restructures that reset progress / change lesson ids
//   add --dry-run to preview without writing files

import { execFileSync } from 'node:child_process';
import { bumpVersion } from '../assets/js/semver.js';
import {
  readJSON, writeJSON, readText, writeText, parseChangelog, hasEntries,
  cacheBustedFiles, CACHE_BUST_RE, ROOT,
} from './lib/project.mjs';

const args = process.argv.slice(2);
const level = args.find(a => !a.startsWith('--'));
const dryRun = args.includes('--dry-run');

if (!['major', 'minor', 'patch'].includes(level)) {
  console.error('Usage: npm run release -- <major|minor|patch> [--dry-run]');
  process.exit(1);
}

const meta = await readJSON('version.json');
const next = bumpVersion(meta.version, level);
// Validate first, requiring any not-yet-released content to be tagged with the version we're cutting.
try {
  execFileSync(process.execPath, ['scripts/validate.mjs', '--next', next], { stdio: 'inherit', cwd: ROOT });
} catch {
  console.error(`\nFix the problems above before releasing ${next}.`);
  process.exit(1);
}

const today = new Date().toLocaleDateString('en-CA'); // local YYYY-MM-DD

// --- CHANGELOG.md ---
const changelog = await readText('CHANGELOG.md');
const { lines, sections } = parseChangelog(changelog);
const unreleased = sections.find(s => s.version === 'Unreleased');

if (!unreleased) {
  console.error('CHANGELOG.md has no "## [Unreleased]" section.');
  process.exit(1);
}
if (!hasEntries(unreleased.body)) {
  console.error('Nothing under [Unreleased] in CHANGELOG.md. Add at least one bullet under ### Added / Changed / Fixed / Removed first.');
  process.exit(1);
}
if (sections.some(s => s.version === next)) {
  console.error(`CHANGELOG.md already has a section for ${next}.`);
  process.exit(1);
}

const newLines = [
  ...lines.slice(0, unreleased.start + 1),
  '',
  `## [${next}] - ${today}`,
  '',
  unreleased.body,
  '',
  ...lines.slice(unreleased.end),
];
const newChangelog = newLines.join('\n').replace(/\n{3,}/g, '\n\n');

// --- cache-busting query strings ---
const busted = [];
for (const file of await cacheBustedFiles()) {
  const text = await readText(file);
  const updated = text.replace(CACHE_BUST_RE, `?v=${next}`);
  if (updated !== text) busted.push([file, updated]);
}

console.log(`Release ${meta.version} → ${next} (${level})${dryRun ? '  [dry run]' : ''}\n`);
console.log(`## [${next}] - ${today}\n\n${unreleased.body}\n`);
console.log(`Files: version.json, CHANGELOG.md, ${busted.map(([f]) => f).join(', ')}`);

if (dryRun) process.exit(0);

await writeJSON('version.json', { ...meta, version: next, released: today });
await writeText('CHANGELOG.md', newChangelog);
for (const [file, text] of busted) await writeText(file, text);

// On Windows a file rewritten with the same size can keep its old timestamp, and Git's stat
// cache then reports it as unchanged, so `git add -A` silently skips it and CI fails on the
// version mismatch. Resetting the index to HEAD drops that cached info (the working tree is
// untouched), so the next `git add -A` compares real content.
try {
  execFileSync('git', ['read-tree', 'HEAD'], { cwd: ROOT, stdio: 'ignore' });
} catch {
  // not a git checkout, or no commits yet: nothing to reset
}

console.log(`
Done. Next steps:
  git add -A
  git commit -m "Release v${next}"
  git push
GitHub Actions will validate, create the v${next} tag and publish a GitHub Release from the changelog.`);
