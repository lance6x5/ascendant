// Progress backup: turns the visitor's saved progress into a file and reads it back.
// Pure functions with no DOM access, so the Node tests can run them.

export const BACKUP_APP = 'ascendant';
export const BACKUP_FORMAT = 1;

const MAPS = ['practiced', 'saved', 'solved', 'badges', 'notes'];

/** The empty progress record a first-time visitor starts with. */
export const emptyStore = () => ({
  practiced: {}, saved: {}, solved: {}, badges: {}, notes: {}, konami: false, lastSeenVersion: null,
});

/** Merges whatever was stored (possibly by an older version) over the defaults. */
export function normalizeStore(data) {
  const store = { ...emptyStore(), ...(data && typeof data === 'object' && !Array.isArray(data) ? data : {}) };
  for (const key of MAPS) {
    if (!store[key] || typeof store[key] !== 'object' || Array.isArray(store[key])) store[key] = {};
  }
  store.konami = Boolean(store.konami);
  return store;
}

/** The JSON text written to a backup file. */
export function serializeBackup(store, { version = '', now = new Date() } = {}) {
  return JSON.stringify({
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    version,
    exported: now.toISOString(),
    progress: normalizeStore(store),
  }, null, 2) + '\n';
}

/**
 * Reads a backup file's text. Returns { store, counts } or throws an Error whose message
 * tells the visitor what is wrong. Also accepts the bare progress object an older copy
 * of localStorage would contain.
 */
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not a progress backup: it could not be read as JSON. Choose the .json file Ascendant exported.');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('That file is not a progress backup. Choose the .json file Ascendant exported.');
  }
  let progress = data;
  if ('progress' in data || 'app' in data) {
    if (data.app !== BACKUP_APP) throw new Error('That backup comes from a different app, so it was not loaded.');
    if (Number(data.format) > BACKUP_FORMAT) throw new Error('That backup was made by a newer version of Ascendant. Reload the page to update, then try again.');
    progress = data.progress;
  }
  if (!progress || typeof progress !== 'object' || !MAPS.some(key => key in progress)) {
    throw new Error('That file has no lessons, saves or notes in it, so there was nothing to load.');
  }
  const store = normalizeStore(progress);
  return {
    store,
    counts: {
      practiced: Object.keys(store.practiced).length,
      saved: Object.keys(store.saved).length,
      notes: Object.keys(store.notes).length,
    },
  };
}
