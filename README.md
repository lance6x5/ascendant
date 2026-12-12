# Ascendant

*Lead before you're asked.*

**Live site:** https://lance6x5.github.io/ascendant/

Short, practical lessons that help people grow at work: get noticed by senior leaders, communicate up, build influence, and own their career.
It is a static site with no build step and no dependencies, so it runs as-is on **GitHub Pages**.

Each lesson has:
- **Why it matters**: the reasoning.
- **Try saying**: exact words to use. `[placeholders]` are highlighted.
- **Do this week**: one small action, set as a checklist item. Ticking it logs the lesson as practiced.
- **Field notes** (Index, Pocket Zine, Instrument and Expedition): a private note on how it went, kept in the browser.

Each module also has **practice scenarios** ("what would you do?") and a shareable **infographic**: a one-page poster generated from its lessons, which visitors can download as PNG or copy to the clipboard. Visitors can mark lessons as practiced or save them. Progress is stored in their browser's `localStorage`, and in Index and Instrument (My lessons) and Expedition (Summit log) it can be saved to a backup file and load it again.

### Five designs, one switch

Every page has a **Design** button that lists all five designs; the current one is marked. Visitors who have not chosen get **Index**.

| Design | Folder | Saved value | Look |
|---|---|---|---|
| Index (default) | `index/` | `index` | Swiss editorial: ruled ledger, numbered index, one accent colour |
| Pocket Zine | `zine/` | `zine` | Risograph zine: green and pink inks, cut-out coupons, a stamp card |
| Instrument | `instrument/` | `instrument` | Calm and precise: an industrial control panel with a progress dial and a bank of module keys |
| Expedition | `new/` | `new` | Mountain map (see below) |
| Classic | site root | `classic` | The original look |

How it works:

- **`assets/js/designs.js` is the registry**: the one list of designs (value, name, note, folder, ready), the default, and the pure rules for choosing and switching. The switch, the redirect, `scripts/validate.mjs` and the tests all read it.
- **`assets/js/design.js` is the switch.** Loaded in each page's `<head>` right after `designs.js`, it sends a visitor to the design they chose before the page draws (`location.replace`, so Back never bounces). The choice is stored under the `localStorage` key `ascendant.design`; a missing or unknown value means the default, an explicit value always wins, and if the browser blocks storage the page stays put, so it can never loop. It also fills every `<div class="design-switch" data-design-switch></div>` with the Design button and its list (keyboard: Enter or the arrow keys open it, arrows move, Escape closes). Choosing a design saves it and opens that design on the same lesson or page (`#/lesson/...`, `#/module/...`, `#/saved` and so on) where both have it; if storage is blocked, the choice rides along as `?design=<value>` for that visit.
- **`assets/css/design-switch.css`** styles the switch; each design sets the `--ds-*` custom properties listed at the top of that file.
- **Shared data.** All designs read the same `content/`, `version.json` and `CHANGELOG.md`, and share the saved progress (`localStorage` key `ascendant`: practiced and saved lessons, scenario answers, badges, field notes) and the theme (`ascendant-theme`). Fields a design does not use are kept as they are, so switching never loses anything.
- **Shared code** lives in `assets/js/`: `core.js` (content loading, progress, next lesson, XP and badges, search, changelog, backups, posters, routes), `palette.js` (the Ctrl+K quick search), `backup.js`, `game.js`, `html.js`, `markdown.js`, `semver.js`, `infographic.js` and `illustrations.js`. Index and the designs that follow it draw their views on top of `core.js`; Classic and Expedition keep their own app code and share the rest.
- **Offline:** the app has no service worker, in any design.

### Adding a design

1. **Register it**: add one line to `DESIGNS` in `assets/js/designs.js`, for example
   `{ value: 'atlas', name: 'Atlas', note: 'Two or three words', folder: 'atlas/', ready: true }`.
   Never change a `value` once it has shipped; it is what visitors have saved. Use `ready: false` while the design is a placeholder (the switch shows "Coming soon" and opens it on its home page only). If the design names a route differently, add a `hash` function (Classic's entry is an example).
2. **Create the folder** with an `index.html` whose `<head>` has, in this order:
   ```html
   <link rel="stylesheet" href="../assets/css/design-switch.css?v=X.Y.Z">
   <script>try { var t = localStorage.getItem('ascendant-theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}</script>
   <script src="../assets/js/designs.js?v=X.Y.Z"></script>
   <script src="../assets/js/design.js?v=X.Y.Z" data-here="atlas" data-root="../"></script>
   ```
   and, in the header, `<div class="design-switch" data-design-switch></div>`. Set the `--ds-*` properties in the design's CSS. If you add a switch after the page has loaded (for example on a settings page), call `window.AscendantDesigns.mount()` after rendering it.
3. **Build the app** in the folder as an ES module that imports the shared layer with the page's `?v=` tag:
   ```js
   import * as core from '../assets/js/core.js?v=X.Y.Z';
   import { html, raw, render } from '../assets/js/html.js?v=X.Y.Z';
   import { openPalette, bindPaletteKeys } from '../assets/js/palette.js?v=X.Y.Z';
   await core.loadContent();          // then core.state.modules, core.state.lessons, core.state.store
   const r = core.parseRoute();       // { name: 'home' | 'module' | 'lesson' | 'tag' | 'saved' | 'changelog' | 'infographics' | 'module-poster' | 'not-found', params }
   ```
   Support every route `core.parseRoute()` knows; they are the ones the switch carries across: `#/`, `#/module/<id>[/lessons|practice|poster]`, `#/lesson/<id>[/read|poster]`, `#/tag/<tag>`, `#/saved`, `#/changelog`, `#/infographics` and the old `#/infographic/<id>`. Write progress only through `core` (`setPracticed`, `setSaved`, `setNote`, `answerScenario`, `readBackup`, `resetProgress`, `setTheme`) so every design stays in step. `index/app.js` is a complete example.
4. **Fonts and notices**: self-host woff2 files in the design's folder (Latin subset, only the weights used) and list each file's SHA-256 and licence in `THIRD-PARTY-NOTICES.md`.
5. **Check**: `npm run validate` checks the registry and that every design's page loads the switch correctly and keeps its `?v=` strings current; `npm test` covers the switching rules. `scripts/release.mjs` rewrites `?v=` in every design folder automatically.

### The Index design

Index is the default: a Swiss editorial layout on a 12-column grid. The whole course is one ruled ledger of ticks (one per lesson), modules form a numbered index, and lessons carry oversized folios such as 03.4. The reading column holds about 65 characters a line. It uses one typeface, Hanken Grotesk, self-hosted in `index/fonts/`, and one accent colour; icons are square-ended line drawings in `index/icons.js`. My lessons holds the practice log with field notes, achievements, settings (theme and design) and backups. On phones the menu moves to a tab bar at the bottom of the screen.

### The Pocket Zine design

Pocket Zine (`zine/`) is printed like a two-colour risograph zine: hunter green for every word, fluorescent pink only for shapes, stamps and the misregistered shadow under display type, and a yellow highlighter for the [placeholders]. The home page is a cover, a stamp card (one stamp per finished module, each a link to its module) and a contents page; lessons are magazine spreads with the "try saying" lines as cut-out coupons, the action on a taped note and field notes on lined paper. Practice is an answer sheet, My lessons keeps the practice log, stickers (achievements), settings and backups. Menu items get a highlighter sweep on hover, pages turn with a short swing (a still crossfade under reduced motion), and on phones the menu moves to a tab bar. Type is Dela Gothic One (display), Literata (reading) and Sometype Mono (labels), self-hosted in `zine/fonts/`; icons are hand-drawn strokes in `zine/icons.js`.

### The Instrument design

Instrument (`instrument/`) is drawn as a calm piece of 1960s industrial equipment: warm grey panels on a housing, raised keys and inset wells. Orange appears only where something moves or acts (the needle, the one main button, the next lesson), and green only for "done" lights. Progress is a measuring dial; the modules form a bank of keys with one light per lesson, where the current module is a large key, started ones are wide and finished ones stay latched down. In a lesson the steps are numbered 1 to 4, the weekly action is a real on/off switch, and the reading column holds about 65 characters a line. Text uses Host Grotesk and every number, scale and readout uses Azeret Mono, both self-hosted in `instrument/fonts/`. Icons are round-ended line drawings in `instrument/icons.js`. On phones the menu moves to a tab bar at the bottom of the screen, and the lesson steps sit above the text with the module's lesson list after it.

### The Expedition design

Expedition (`new/`) is drawn as a mountain expedition. Modules are **camps** on the way to an 8,000 m summit (camp altitude comes from its position in `content/index.json`), the home page shows the visitor's route climbing a mountain profile, and practiced lessons go in a dated **summit log**. The background is a contour map generated by `scripts/topo.mjs` (`npm run topo` rewrites `new/assets/topo.svg`). Light theme is a paper map; dark theme is the mountain at night. Headings use Bitter and text uses Inclusive Sans, both self-hosted in `new/fonts/` (see THIRD-PARTY-NOTICES.md). Icons are line drawings in `new/assets/js/icons.js`; please don't use emoji as icons.

---

## Run locally

Requires Node 18+.

```bash
npm run serve
```

Then open http://localhost:8080. It opens the design you chose last (Index the first time). Opening `index.html` directly from disk won't work, because browsers block `fetch()` on `file://`.

## Publish on GitHub Pages

1. Create a GitHub repo and push this folder to the `main` branch.
2. In the repo, go to **Settings → Pages → Build and deployment → Source: Deploy from a branch**, and pick `main` / `/ (root)`.
3. Your site will be at `https://<user>.github.io/<repo>/`.

The `.nojekyll` file tells Pages to serve the files as-is.

---

## Project layout

```
index.html                  Classic design: app shell
assets/css/styles.css       Classic styles (light + dark mode)
assets/js/app.js            Classic router, views, progress tracking
assets/js/game.js, motion.js, ui.js   Classic XP/badges, motion, theme toggle and search
assets/js/designs.js        Registry of designs: names, folders, saved values, default (the one list)
assets/js/design.js         Design switch and redirect, used by every design
assets/css/design-switch.css  Design switch styles (each design sets --ds-* properties)
assets/js/core.js           Shared data layer: content, progress, rules, search, backups, posters
assets/js/palette.js        Ctrl+K quick search (shared)
assets/js/backup.js         Progress backup file format (save / load, shared)
assets/js/html.js           Safe HTML templating helpers (shared)
assets/js/markdown.js       Tiny Markdown renderer for the in-app changelog (shared)
assets/js/semver.js         Version compare/bump (shared with Node scripts)
assets/js/infographic.js    Draws each module's poster on a <canvas> (shared)
assets/js/illustrations.js  Poster scenes, icons and themes (shared)
assets/favicon.svg          Logo / browser-tab icon
index/index.html            Index design (the default): app shell
index/style.css, app.js, icons.js   Index styles, views and icons
index/fonts/                Self-hosted Hanken Grotesk (woff2) with its licence
instrument/index.html       Instrument design: app shell
instrument/style.css, app.js, icons.js   Instrument styles, views and icons
instrument/fonts/           Self-hosted Host Grotesk and Azeret Mono (woff2) with their licences
zine/style.css, app.js, icons.js         Pocket Zine styles, views and icons
zine/fonts/                 Self-hosted Dela Gothic One, Literata and Sometype Mono (woff2) with their licences
new/index.html              Expedition design: app shell
new/assets/css/styles.css   Expedition styles
new/assets/js/app.js        Expedition router and views (reads ../content/)
new/assets/js/icons.js      Line icons (one stroke weight, 24px grid)
new/assets/topo.svg         Contour background tile (generated by scripts/topo.mjs)
new/fonts/                  Self-hosted Bitter and Inclusive Sans (woff2) with their licences
content/index.json          Ordered list of modules
content/modules/*.json      One file per module: lessons + scenarios
version.json                ← single source of truth for the app version
CHANGELOG.md                Human-readable history (Keep a Changelog)
scripts/release.mjs         Bumps the version and cuts a changelog section
scripts/validate.mjs        Checks content + version bookkeeping (runs in CI)
scripts/release-notes.mjs   Prints one version's notes (used by CI)
scripts/serve.mjs           Local dev server
scripts/topo.mjs            Generates new/assets/topo.svg
tests/                      Node tests (npm test), no dependencies
.github/workflows/release.yml  Validates every push/PR; tags + releases new versions
```

---

## Versioning

Ascendant uses **[Semantic Versioning](https://semver.org/)**: `MAJOR.MINOR.PATCH`.

| Bump | When | Examples |
|------|------|----------|
| **PATCH** `1.0.0 → 1.0.1` | Fixes and small tweaks. No new content. | Typo, reworded script, CSS fix |
| **MINOR** `1.0.1 → 1.1.0` | New content or features that keep compatibility. | New lesson, new module, new scenario, new page |
| **MAJOR** `1.1.0 → 2.0.0` | Breaking changes. | Renaming/removing lesson ids (resets visitors' progress), restructuring modules, redesign |

`version.json` holds the current version and release date. The app shows it in the footer and on the **What's new** page.

### How visitors see updates

- Each lesson and module has a `"since": "X.Y.Z"` field.
- When someone returns after a new release, they see a **"Updated to vX.Y.Z"** banner. Lessons added since their last visit get a **New** badge.
- Badges clear once they dismiss the banner or open the changelog.
- Asset URLs carry `?v=X.Y.Z`, so browsers fetch fresh files after every release.

---

## Updating content: the workflow

### 1. Make your change

**Add a lesson:** append to `lessons` in a module file:

```json
{
  "id": "vis-my-new-lesson",
  "title": "Short, action-oriented title",
  "summary": "One or two sentences shown in lists.",
  "why": "The reasoning, in a paragraph.",
  "try": ["Script with [placeholders] to fill in.", "An alternative phrasing."],
  "action": "One concrete thing to do this week.",
  "tags": ["visibility", "communication"],
  "since": "1.1.0"
}
```

- `id` must be unique, lowercase, and use dashes. **Never change an id after it's published**, because that's how progress is tracked.
- Set `since` to the version you're *about to* release. A PATCH for a fix never adds lessons, so this will normally be the next MINOR.

**Add a module:** create `content/modules/<id>.json` with the same structure as an existing one, then add `<id>` to `content/index.json`.

**Customize the infographic (optional):** add to the module file:

```json
"infographic": {
  "title": "How to Run Meetings That Actually Matter",
  "highlight": "Matter",
  "subtitle": "6 habits that make every meeting worth the time"
}
```

- `highlight` is the word(s) drawn in red. It must appear in `title`.
- Each tip on the poster uses the lesson's `title`, `summary` and first `try` script, so keep those short.
- Without this block, the poster uses the module title.
- Check the result on the **Infographics** page.

**Give a lesson its own look (optional):** every lesson poster gets a unique illustration, color theme and layout. To choose them yourself, add these fields to the lesson:

```json
"highlight": "next level",
"art": { "scene": "stairs", "icon": "up", "icon2": "dots", "theme": "teal", "layout": "hero" }
```

- `highlight`: word(s) from the title to draw in color.
- `scene`: `desk`, `presenting`, `one-on-one`, `meeting`, `hallway`, `stairs`, `manager-desk`, `thinking`, `calendar`, `phone`, `stop`, `spotlight` or `notebook`.
- `icon` / `icon2`: what appears in the speech bubbles or on the board. One of `dots`, `check`, `lines`, `star`, `heart`, `bulb`, `mail`, `question`, `exclaim`, `target`, `chart`, `clock`, `list`, `up`, `stop`, `people`, `calendar` or `flag`.
- `theme`: `red`, `teal`, `plum`, `gold` or `blue`.
- `layout`: `split` (illustration on the right), `mirror` (on the left) or `hero` (large, on top).
- Leave out `theme` and `layout` to let them rotate automatically, so neighboring lessons differ. Without `art`, a scene is picked from the lesson title. `npm run validate` catches typos.

**Add a scenario:** append to `scenarios` in a module. Exactly one option must have `"correct": true`.

### 2. Log it in the changelog

Add bullets under `## [Unreleased]` in `CHANGELOG.md`, grouped by type:

```markdown
## [Unreleased]

### Added
- Lesson "Run a great skip-level meeting" in Communicate Up Clearly.

### Fixed
- Typo in "Keep a wins log".
```

Use the headings `Added`, `Changed`, `Fixed`, `Removed`, `Deprecated` and `Security`.

### 3. Cut the release

```bash
npm run release -- minor
```

Use `patch`, `minor` or `major`. Add `--dry-run` to preview. This:
- validates content, including that new lessons' `since` matches the version being released,
- bumps `version.json` and stamps today's date,
- moves the `[Unreleased]` notes into a new `## [X.Y.Z] - YYYY-MM-DD` section,
- updates every `?v=` cache-busting string.

### 4. Push

```bash
git add -A
git commit -m "Release v1.1.0"
git push
```

GitHub Actions validates the content, creates the `v1.1.0` git tag, and publishes a GitHub Release with that version's changelog notes. Pages redeploys automatically.

Check your work at any time:

```bash
npm run validate
npm test
```

---

## XP, levels and achievements

Visitors earn **10 XP per practiced lesson** and **5 XP the first time they pick a scenario's best answer**. XP drives a level (Newcomer → Ascendant) and unlocks achievements. All of it is stored in the visitor's browser, next to their progress.

- **You don't need to do anything when you add content.** Levels are set as a share of the XP available (see `LEVELS` in `assets/js/game.js`, and in `new/assets/js/game.js` for Expedition; `core.js` uses the first for Index), so reaching the top level always means finishing everything, however much content there is.
- Because of that, a visitor's level can drop slightly when new lessons are released. Their XP and badges are never lost.
- To add or change an achievement, edit `BADGES` in both `assets/js/game.js` and `new/assets/js/game.js`. Each has an `id` (never change one once published), an icon (an emoji in Classic, a name from `new/assets/js/icons.js` in Expedition; Index and the shared `core.js` use the list in `assets/js/game.js` and draw their own marks), a name, a description and a `test` over the visitor's stats.
- "Reset my progress" clears XP, scenarios and badges.

## Credits

The "Get Noticed by Senior Leaders" module is inspired by Dora Vanourek's *How to Stop Being Overlooked by Senior Leaders*. Lesson text is paraphrased and expanded.
