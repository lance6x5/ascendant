# Ascendant

*Lead before you're asked.*

**Live site:** https://lance6x5.github.io/ascendant/

Short, practical lessons that help people grow at work: get noticed by senior leaders, communicate up, build influence, and own their career.
It is a static site with no build step and no dependencies, so it runs as-is on **GitHub Pages**.

Each lesson has:
- **Why it matters**: the reasoning.
- **Try saying**: exact words to use. `[placeholders]` are highlighted.
- **Do this week**: one small action.

Each module also has **practice scenarios** ("what would you do?") and a shareable **infographic**: a one-page poster generated from its lessons, which visitors can download as PNG or copy to the clipboard. Visitors can mark lessons as practiced or save them. Progress is stored in their browser's `localStorage`.

---

## Run locally

Requires Node 18+.

```bash
npm run serve
```

Then open http://localhost:8080. Opening `index.html` directly from disk won't work, because browsers block `fetch()` on `file://`.

## Publish on GitHub Pages

1. Create a GitHub repo and push this folder to the `main` branch.
2. In the repo, go to **Settings → Pages → Build and deployment → Source: Deploy from a branch**, and pick `main` / `/ (root)`.
3. Your site will be at `https://<user>.github.io/<repo>/`.

The `.nojekyll` file tells Pages to serve the files as-is.

---

## Project layout

```
index.html                  App shell
assets/css/styles.css       Styles (light + dark mode)
assets/js/app.js            Router, views, progress tracking
assets/js/html.js           Safe HTML templating helpers
assets/js/markdown.js       Tiny Markdown renderer for the in-app changelog
assets/js/semver.js         Version compare/bump (shared with Node scripts)
assets/js/infographic.js    Draws each module's poster on a <canvas>
assets/favicon.svg          Logo / browser-tab icon
content/index.json          Ordered list of modules
content/modules/*.json      One file per module: lessons + scenarios
version.json                ← single source of truth for the app version
CHANGELOG.md                Human-readable history (Keep a Changelog)
scripts/release.mjs         Bumps the version and cuts a changelog section
scripts/validate.mjs        Checks content + version bookkeeping (runs in CI)
scripts/release-notes.mjs   Prints one version's notes (used by CI)
scripts/serve.mjs           Local dev server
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
```

---

## XP, levels and achievements

Visitors earn **10 XP per practiced lesson** and **5 XP the first time they pick a scenario's best answer**. XP drives a level (Newcomer → Ascendant) and unlocks achievements. All of it is stored in the visitor's browser, next to their progress.

- **You don't need to do anything when you add content.** Levels are set as a share of the XP available (see `LEVELS` in `assets/js/game.js`), so reaching the top level always means finishing everything, however much content there is.
- Because of that, a visitor's level can drop slightly when new lessons are released. Their XP and badges are never lost.
- To add or change an achievement, edit `BADGES` in `assets/js/game.js`. Each has an `id` (never change one once published), an icon, a name, a description and a `test` over the visitor's stats.
- "Reset my progress" clears XP, scenarios and badges.

## Credits

The "Get Noticed by Senior Leaders" module is inspired by Dora Vanourek's *How to Stop Being Overlooked by Senior Leaders*. Lesson text is paraphrased and expanded.
