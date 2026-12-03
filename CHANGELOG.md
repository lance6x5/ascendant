# Changelog

All notable changes to Ascendant are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

<!-- Add notes under [Unreleased] as you work, then run `npm run release -- patch|minor|major`. -->

## [Unreleased]

## [1.1.0] - 2026-12-02

### Added
- Module **Run Meetings That Matter** (6 lessons, 2 practice scenarios).
- **Infographics**: a shareable one-page poster for every module, generated from its lessons. Download as PNG or copy to the clipboard.
- New **Infographics** page in the main navigation, plus a "View infographic" button on each module.
- Optional `infographic` settings in module files (`title`, `highlight`, `subtitle`), checked by `npm run validate`.

## [1.0.0] - 2026-12-02

### Added
- First release of Ascendant, a static web app for GitHub Pages.
- Module **Get Noticed by Senior Leaders** (6 lessons, 2 practice scenarios), inspired by Dora Vanourek.
- Module **Communicate Up Clearly** (5 lessons, 1 scenario).
- Module **Build Influence Without Authority** (5 lessons, 1 scenario).
- Module **Own Your Growth** (5 lessons, 1 scenario).
- Tip of the day, lesson search, "Mark as practiced" and "Save for later" (stored in the browser).
- "What's new" banner and **New** badges for lessons added since a visitor's last version.
- Versioning tooling: `version.json`, this changelog, `npm run release`, `npm run validate`, and automatic GitHub releases.
