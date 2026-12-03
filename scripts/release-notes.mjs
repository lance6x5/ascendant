#!/usr/bin/env node
// Prints the CHANGELOG.md section for a version (used by CI for GitHub Release notes).
//   node scripts/release-notes.mjs 1.2.0

import { readText, parseChangelog } from './lib/project.mjs';

const version = process.argv[2];
const { sections } = parseChangelog(await readText('CHANGELOG.md'));
const section = sections.find(s => s.version === version);
if (!section) {
  console.error(`No CHANGELOG.md section for ${version}`);
  process.exit(1);
}
console.log(section.body);
