// Shared by the browser app and the Node release/validate scripts.

export const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

export function parseVersion(version) {
  const m = SEMVER_RE.exec(String(version).trim());
  if (!m) throw new Error(`Invalid version "${version}" (expected MAJOR.MINOR.PATCH)`);
  return m.slice(1).map(Number);
}

export function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function bumpVersion(version, level) {
  const [major, minor, patch] = parseVersion(version);
  switch (level) {
    case 'major': return `${major + 1}.0.0`;
    case 'minor': return `${major}.${minor + 1}.0`;
    case 'patch': return `${major}.${minor}.${patch + 1}`;
    default: throw new Error(`Unknown bump level "${level}" (use major, minor or patch)`);
  }
}
