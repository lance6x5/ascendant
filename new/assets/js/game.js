// Game layer: XP, levels and achievements. Pure functions with no DOM access, so they can be
// tested on their own. app.js feeds in the visitor's stats and decides how to celebrate.
// Icons are names from icons.js.

export const XP_PER_LESSON = 10;
export const XP_PER_SCENARIO = 5;

// Levels are set as a fraction of the XP available, so they stay reachable as content grows.
export const LEVELS = [
  { at: 0, name: 'Newcomer', icon: 'boot' },
  { at: 0.04, name: 'Learner', icon: 'map' },
  { at: 0.1, name: 'Practitioner', icon: 'rope' },
  { at: 0.2, name: 'Rising Star', icon: 'star' },
  { at: 0.35, name: 'Influencer', icon: 'target' },
  { at: 0.5, name: 'Strategist', icon: 'compass' },
  { at: 0.7, name: 'Trusted Leader', icon: 'tent' },
  { at: 0.9, name: 'Executive', icon: 'peak' },
  { at: 1, name: 'Ascendant', icon: 'flag' },
];

/** Total XP a visitor can earn with the current content. */
export const maxXP = ({ lessons, scenarios }) => lessons * XP_PER_LESSON + scenarios * XP_PER_SCENARIO;

export const xpFor = ({ practiced, solved }) => practiced * XP_PER_LESSON + solved * XP_PER_SCENARIO;

/**
 * Where an XP total sits among the levels:
 * { index, number, name, icon, xp, floor, ceiling, next, toNext, pct }
 */
export function levelInfo(xp, max) {
  const floors = LEVELS.map(l => Math.round(l.at * max));
  let index = 0;
  if (max > 0) floors.forEach((floor, i) => { if (xp >= floor) index = i; });
  const next = LEVELS[index + 1] || null;
  const floor = floors[index];
  const ceiling = next ? floors[index + 1] : floor;
  const span = Math.max(1, ceiling - floor);
  return {
    index,
    number: index + 1,
    name: LEVELS[index].name,
    icon: LEVELS[index].icon,
    xp,
    floor,
    ceiling,
    next,
    toNext: next ? Math.max(0, ceiling - xp) : 0,
    pct: next ? Math.min(100, Math.round(((xp - floor) / span) * 100)) : 100,
  };
}

/**
 * Achievements. `test` receives the visitor's stats:
 * { practiced, solved, streak, modulesDone, totalLessons, konami }
 */
export const BADGES = [
  { id: 'first-step', icon: 'boot', name: 'First step', desc: 'Practice your first lesson', test: s => s.practiced >= 1 },
  { id: 'habit', icon: 'log', name: 'Building a habit', desc: 'Practice 10 lessons', test: s => s.practiced >= 10 },
  { id: 'quarter', icon: 'tent', name: 'Quarter century', desc: 'Practice 25 lessons', test: s => s.practiced >= 25 },
  { id: 'fifty', icon: 'rope', name: 'Fifty strong', desc: 'Practice 50 lessons', test: s => s.practiced >= 50 },
  { id: 'all', icon: 'flag', name: 'Completionist', desc: 'Practice every lesson', test: s => s.totalLessons > 0 && s.practiced >= s.totalLessons },
  { id: 'module', icon: 'peak', name: 'Module master', desc: 'Finish every lesson in a module', test: s => s.modulesDone >= 1 },
  { id: 'modules3', icon: 'layers', name: 'Triple threat', desc: 'Finish three modules', test: s => s.modulesDone >= 3 },
  { id: 'sharp', icon: 'target', name: 'Sharp instincts', desc: 'Pick the best answer in 5 scenarios', test: s => s.solved >= 5 },
  { id: 'sage', icon: 'compass', name: 'Scenario sage', desc: 'Pick the best answer in 15 scenarios', test: s => s.solved >= 15 },
  { id: 'roll', icon: 'flame', name: 'On a roll', desc: 'Practice 3 days in a row', test: s => s.streak >= 3 },
  { id: 'week', icon: 'sun', name: 'Week warrior', desc: 'Practice 7 days in a row', test: s => s.streak >= 7 },
  { id: 'secret', icon: 'key', name: 'Easter egg hunter', desc: 'Find the secret. Hint: an old cheat code', test: s => s.konami, secret: true },
];

/** Ids of badges whose condition is met by these stats. */
export const earnedBadges = stats => BADGES.filter(b => b.test(stats)).map(b => b.id);
