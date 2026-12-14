# Changelog

All notable changes to Ascendant are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

<!-- Add notes under [Unreleased] as you work, then run `npm run release -- patch|minor|major`. -->

## [Unreleased]

## [1.44.1] - 2026-12-14

### Changed
- **Every design shows its version on the home page**, not just the Index design: Classic, Index, Pocket Zine, Instrument and Expedition each show "Ascendant · v… · Released …" above the headline.

## [1.44.0] - 2026-12-14

### Changed
- **The home page shows its version.** The browser tab reads "Ascendant v1.44.0 · Lead before you're asked" on the home page, and the home page shows the release next to the headline. It works the same in every design.

## [1.43.0] - 2026-12-14

### Added
- **Thought Leadership, part two**: four more lessons, bringing the module to 12. Build a voice that lasts, co-create ideas with others, know when not to speak, and respond to criticism with grace. Plus a third practice scenario on handling public disagreement.

## [1.42.0] - 2026-12-14

### Added
- Module **Lead With Thought Leadership** (8 lessons, 2 practice scenarios): define your point of view, find the question only you can answer, do the research before you have an opinion, write one idea clearly, share with evidence and humility, choose the right channels, invite challenge and build on it, and measure influence rather than reach.

## [1.41.0] - 2026-12-12

### Added
- **Five looks to choose from.** The Design menu at the top of every page now offers Index, Pocket Zine, Instrument, Expedition and Classic. Your lessons, notes, saved items and practice log are shared by all five, and the one you pick is remembered on this device.
- **Index** is the new default look: a calm Swiss-editorial layout in one typeface, with the whole course drawn as one line of 168 ticks, your place marked in blue, and comfortable reading width in lessons.
- **Pocket Zine**: a two-colour risograph zine. "Try saying" lines are cut-out coupons, each finished module earns a stamp on your card, and lessons read like magazine spreads.
- **Instrument**: a calm control panel with a progress dial, a bank of module keys with one light per lesson, numbered lesson steps and the weekly action as a real switch.
- On phones every look has a tab bar, so Practice and My lessons are always one tap away.

### Changed
- If you had already picked Classic or Expedition, it stays your choice; everyone else starts on Index.

## [1.40.1] - 2026-12-12

### Changed
- The new design is now what first-time visitors see. If you picked Classic, it stays your choice, and the Design switch is still there to change it any time.

## [1.40.0] - 2026-12-11

### Added
- **Choose your design.** The original design is back as the default; the new design is one tap away under **Design: New** in the header. Switch back any time with **Design: Classic**. Your choice is remembered in this browser, and both designs share the same progress, saved lessons and achievements, so nothing is lost when you switch. Field notes and progress backups are part of the new design; notes you write there are kept when you use Classic.

### Fixed
- In the classic design, a browser that blocks storage now shows a message instead of failing silently when progress cannot be saved.
- The local preview server (`npm run serve`) now adds the trailing slash to folder addresses, as GitHub Pages does.

## [1.39.0] - 2026-12-11

### Added
- **A new look: the expedition.** Ascendant is now drawn as a mountain climb. Modules are camps on the way to an 8,000 m summit, each with its altitude, and a contour map runs behind every page. The light theme is a paper map; the dark theme is the mountain at night. New fonts (Bitter for headings, Inclusive Sans for reading) are built in, so nothing loads from the internet.
- **Your route on the home page.** A mountain profile shows how far you have climbed, which camps are done, and where you stand. Below it, the full route lists every camp with its altitude and progress, and marks where you are.
- **Field notes.** Every lesson has a notes box for what happened when you tried it. Notes save as you type, stay in your browser, and appear in your summit log.
- **Summit log.** "My lessons" is now the Summit log: your practiced lessons by date, with any notes, plus saved lessons and achievements.
- **Back up your progress.** Save your progress, saves and notes to a file from the Summit log, and load it again in another browser or after clearing your data.

### Changed
- Lessons now open on the text, set for comfortable reading (shorter lines, larger type, more space). The poster is one tab away.
- Camps open on their lesson list instead of the poster, with a button to continue where you left off.
- "Do this week" is now a checklist item: tick it when you have done it and the lesson is logged.
- On wide screens a lesson shows the rest of its camp beside it, so you can see where you are and jump between lessons.
- First-time visitors see how a lesson works and a clear first step instead of empty progress figures.
- Search says how many lessons match, and suggests what to try when nothing does.
- Calmer motion: no tilting cards, drifting backgrounds or confetti. Logging a lesson sends a ripple of contour lines instead, and the route line climbs to your altitude when the home page opens. With reduced motion turned on, everything appears in place.
- Emoji icons are replaced with drawn line icons throughout.
- Answering a practice scenario keeps keyboard focus on your answer, and logging or saving a lesson keeps focus on the button you used.

### Fixed
- Content no longer stays hidden until it scrolls into view, which could leave blank gaps on long pages.
- Buttons and navigation links are at least 44 px tall to tap, and text meets WCAG AA contrast in both themes.

## [1.38.0] - 2026-12-03

### Added
- Module **Navigate Career Transitions** (5 lessons, 1 practice scenario): define what the next step looks like, learn the new world before you lead in it, build credibility fast with early wins, find allies and a sponsor early, and let go of the old role gracefully.

## [1.37.0] - 2026-12-03

### Added
- Module **Lead With Integrity** (5 lessons, 1 practice scenario): keep the small promises, say what you think kindly and clearly, own your mistakes quickly, be the same person with every audience, and protect people who raise concerns.

## [1.36.0] - 2026-12-03

### Added
- Module **Think Like a Business Owner** (5 lessons, 1 practice scenario): know how the business makes money, read the basics of a P&L, put a number on your impact, weigh trade-offs in business terms, and start from the customer's view.

## [1.35.0] - 2026-12-03

### Added
- Module **Drive Innovation and Experiments** (5 lessons, 1 practice scenario): frame ideas as experiments, start small and cheap, learn openly from what doesn't work, protect new ideas from early dismissal, and decide in advance when to stop.

## [1.34.0] - 2026-12-03

### Added
- Module **Facilitate Productive Workshops** (5 lessons, 1 practice scenario): design the session around one goal, set the ground rules, balance the airtime, turn discussion into decisions, and close with owners and next steps.

## [1.33.0] - 2026-12-03

### Added
- Module **Network With Purpose** (5 lessons, 1 practice scenario): decide who you want to know and why, give before you ask, follow up after every good conversation, ask for advice not a favor, and connect across teams and levels.

## [1.32.0] - 2026-12-03

### Added
- Module **Lead Inclusively** (5 lessons, 1 practice scenario): notice who gets heard, build structures that invite input, credit ideas to the people who had them, challenge bias respectfully, and make opportunities visible and fair.

## [1.31.0] - 2026-12-03

### Added
- Module **Lead Through Change** (5 lessons, 1 practice scenario): explain the why before the what, expect resistance and listen to it, create early visible wins, be honest about what you don't know yet, and check in often and adjust.

## [1.30.0] - 2026-12-03

### Added
- Module **Build Resilience** (5 lessons, 1 practice scenario): reframe setbacks as information, build recovery into your routine, focus on what you can influence, help your team bounce back, and ask for support before you run dry.

## [1.29.0] - 2026-12-03

### Added
- Module **Solve Problems at the Root** (5 lessons, 1 practice scenario): define the problem before solving it, ask why until you reach the cause, test your theory, fix the system not just the person, and close the loop so it doesn't come back.

## [1.28.0] - 2026-12-03

### Added
- Module **Collaborate Across Teams** (5 lessons, 1 practice scenario): understand the other team's goals, make the ask small and clear, build trust early, resolve friction directly, and share credit across team lines.

## [1.27.0] - 2026-12-03

### Changed
- **What's new is easier to browse.** Each release is now a collapsible card showing its version, date and a count of Added, Changed and Fixed items. The newest release opens by default, and "Expand all" opens or folds the rest. A sticky jump bar lists every version and scrolls you straight to one.

## [1.26.0] - 2026-12-03

### Added
- Module **Give Recognition That Matters** (5 lessons, 1 practice scenario): be specific about what someone did, recognize it while it's fresh, match recognition to the person, recognize effort not just success, and share credit upward.

## [1.25.0] - 2026-12-03

### Added
- Module **Make Data-Driven Decisions** (5 lessons, 1 practice scenario): question what a metric measures, check the sample, separate correlation from cause, decide with uncertainty, and turn numbers into a clear message.

## [1.24.0] - 2026-12-03

### Added
- Module **Lead Remote and Hybrid Teams** (5 lessons, 1 practice scenario): write decisions down, protect shared hours, create regular connection, make sure remote people aren't second-class, and manage outcomes not hours online.

## [1.23.0] - 2026-12-03

### Added
- Module **Tell Stories That Stick** (5 lessons, 1 practice scenario): start with a person, use a simple arc, choose one concrete detail, end with the ask, and practice out loud.

## [1.22.0] - 2026-12-03

### Added
- Module **Mentor and Coach Others** (6 lessons, 2 practice scenarios): ask questions that unlock thinking, start with their goals, offer a stretch with support, coach don't rescue, share your story, and follow up and celebrate progress.

## [1.21.0] - 2026-12-03

### Added
- **XP and levels**: earn 10 XP for each practiced lesson and 5 XP the first time you pick a scenario's best answer. Nine levels, from Newcomer to Ascendant, always reachable by finishing everything. A level card on the home page shows your level, XP and progress to the next, with an animated, shimmering bar. You get a celebration when you level up.
- **Achievements**: 12 badges (first lesson, 10 / 25 / 50 lessons, every lesson, finishing a module or three, best answers in 5 and 15 scenarios, 3 and 7 day streaks, and one secret). They live on **My lessons**, with a celebration when you unlock one. Badges you already qualify for are unlocked quietly the first time you visit.
- **Surprise me**: a button on the home page and an item in the Ctrl+K search that opens a random lesson you haven't practiced yet.
- A hidden easter egg for anyone who knows an old, famous cheat code.
- My lessons now shows your level, and best scenario answers are remembered between visits.

### Changed
- "Reset my progress" also clears XP, solved scenarios and badges.

## [1.20.0] - 2026-12-03

### Added
- Module **Delegate and Empower Others** (6 lessons, 2 practice scenarios): delegate outcomes not just tasks, choose the right person, give context and clear boundaries, match your oversight to their readiness, let go of how it gets done, and give credit and learn from the result.
- Module illustration of one colleague handing a clipboard to another beside a checklist board.
- Each lesson in the module has its own illustration and highlighted headline.

## [1.19.0] - 2026-12-03

### Added
- Module **Think Strategically** (6 lessons, 2 practice scenarios): zoom out before you dive in, ask why before how, think in trade-offs, look two moves ahead, connect your work to the company's goals, and test assumptions with small bets.
- Module illustration of someone pointing at a target board, with a lightbulb thought cloud.
- Each lesson in the module has its own illustration and highlighted headline.

## [1.18.0] - 2026-12-03

### Added
- **Floating action bar on lessons**: once the "Mark as practiced" and "Save" buttons scroll out of view, a glass bar slides up with the lesson title and the same two actions, so you never have to scroll back.
- **Page headings animate word by word** on every page (modules, lessons, topics, My lessons, What's new, Infographics), not just the home page.
- **Decorated page headers**: a drifting dotted pattern and a slowly turning dashed ring behind the illustration.
- **Section dividers draw themselves in** as you scroll to them.
- **Module card illustrations bob gently**, each out of step with the others.
- **Home hero**: a second, counter-rotating dotted orbit with a spark travelling around the illustration.
- **Scroll-linked parallax**: header illustrations drift upward as you scroll (in browsers that support scroll-driven animation).

### Changed
- Pop-up messages sit higher so they never overlap the floating bar.
- All new motion is turned off when your system asks for reduced motion.

## [1.17.0] - 2026-12-03

### Added
- Module **Build Emotional Intelligence** (6 lessons, 2 practice scenarios): notice your own emotions first, pause between trigger and response, read the room, ask before you assume how others feel, show empathy without rushing to fix, and manage your energy.
- Module illustration of two colleagues, with a thought cloud holding a heart and a speech bubble.
- Each lesson in the module has its own illustration and highlighted headline.

## [1.16.0] - 2026-12-03

### Added
- **Click any "Try saying" script to copy it**, ready to paste into a real message. A "Copy" label shows on each one, and a toast confirms it.
- **Copy link** button on every lesson.
- **Topics**: lesson tags are now links to topic pages that list every lesson on that theme across modules. A "Browse by topic" section on the home page shows the most common ones, and topics are searchable in the Ctrl+K palette.
- **Reading time** on each lesson ("2 min read").
- **Milestone celebrations** when you practice your 1st, 10th, 25th and 50th lesson, and a bigger one when you finish them all.
- **Mobile bottom tab bar** (Learn, Posters, Search, Mine, New) that replaces the header menu on phones, so everything is reachable by thumb.
- **Skeleton loading screen** instead of plain text while the app loads.
- Module cards get an animated gradient border on hover, and primary buttons get a shine sweep.

### Changed
- On phones, the header is slimmer, and the back-to-top button and pop-up messages sit above the tab bar.

## [1.15.1] - 2026-12-03

### Fixed
- Release v1.15.0 failed its automated check because `index.html` still pointed at v1.14.0 assets in the commit. Git had missed the change on Windows (same file size, unchanged timestamp). The release script now resets Git's file cache after bumping, so this can't happen again.

## [1.15.0] - 2026-12-03

### Added
- Module **Build Your Personal Brand** (6 lessons, 2 practice scenarios): define what you want to be known for, write your one-sentence pitch, make your work visible consistently, be the same person online and in the room, build a network instead of a contact list, and check your reputation against your intent.
- Module illustration of someone presenting their name board, with a heart bubble.
- Each lesson in the module has its own illustration and highlighted headline word.

## [1.14.0] - 2026-12-03

### Added
- Module **Manage Your Time and Priorities** (6 lessons, 2 practice scenarios): separate urgent from important, pick your top three for the day, block time for deep work, batch the small stuff, renegotiate priorities instead of absorbing them, and protect your focus from interruptions.
- Module illustration of someone pointing at a clock and a wall calendar.
- Each lesson in the module has its own illustration and highlighted headline word.

## [1.13.0] - 2026-12-03

### Added
- **Light/dark toggle** in the header. The new theme grows out of the button as a circle. Your choice is remembered and applied before the page paints, so there's no flash. Without a choice, the site still follows your system setting.
- **Quick search palette**: press `Ctrl+K` (or `Cmd+K`, or `/`) or click Search to jump to any lesson, module or page. Results are ranked as you type, with arrow keys, Enter and Esc. It opens with the modules and pages listed.
- **Learning streak**: a flame on the home progress card counts consecutive days with at least one practiced lesson. It flickers when you have a streak going.

### Changed
- Dark mode is more polished: softer shadows, a dimmer background glow, and accent-colored labels that stay readable.
- The preview setup no longer fails when another program is already using port 8080.

## [1.12.0] - 2026-12-03

### Added
- Module **Build Executive Presence** (6 lessons, 2 practice scenarios): own the room before you speak, use pauses instead of filler words, show calm under pressure, show up like the role you want, be concise, and build a signature point of view.
- Module illustration of someone commanding the room from a podium, and a new `crown` icon.
- Each lesson in the module has its own illustration and highlighted headline word.

## [1.11.0] - 2026-12-02

### Added
- **Everywhere:** a slowly drifting aurora background, ripples on every button and tab, and toast messages when you save, practice, copy or download. A back-to-top button appears as you scroll, and large panels get a soft glow that follows your cursor.
- **Shared-element page transitions:** a module card's illustration and title morph into the module page header, lesson rows morph into the lesson page, gallery posters morph into the full poster, and the active menu item and tab glide to their new position. The header stays put while pages change.
- **Home:** the headline rises in word by word, a scrolling ticker of all modules runs under the hero (it pauses on hover), and the main call-to-action leans toward your cursor.
- **Practice tab:** a live score ring and score ("1 of 2 answered · 1 best answer"), confetti on a best answer, a bigger celebration when you finish a module's scenarios, and a "Try again" button. Your answers are kept while you switch tabs.
- **Lesson pages:** "Try saying" scripts type themselves in, the "Do this week" check pulses, and previous/next buttons nudge in their direction.
- **Infographics page:** an illustrated header, and hovering a poster thumbnail slowly scrolls through the whole poster.
- **My lessons:** an illustrated header with an animated progress ring, plus floating illustrations and a "Start a lesson" button when a list is empty.
- **What's new:** the changelog is now an animated timeline with a pulsing marker on the latest release.
- **Not found page:** a floating illustration and a shimmering "404".

### Changed
- All new motion is turned off when your system asks for reduced motion.

## [1.10.0] - 2026-12-02

### Added
- Module **Handle Difficult Conversations** (6 lessons, 2 practice scenarios): prepare your intent, open with the purpose, listen until they feel heard, name the emotion, separate facts from stories, and know when to pause.
- Module illustration of a tense talk that's starting to clear, and a new `cloud` icon (a storm cloud with the sun breaking through).
- Each lesson in the module has its own illustration and highlighted headline word.

## [1.9.0] - 2026-12-02

### Added
- **Dynamic animations** (new `assets/js/motion.js`):
  - Cards, sections, tabs and posters slide and fade in as you scroll to them, staggered.
  - **Animated page transitions**: pages cross-fade and slide as you navigate (View Transitions API, in supporting browsers).
  - **3D tilt cards** with a light sheen that follows your cursor, on module cards, the tip of the day, infographic cards and module navigation.
  - **Living hero**: the home illustration cross-fades through every module's scene, with a caption linking to that module, and the illustration and floating chips move in parallax with your mouse.
  - Stats count up, progress bars fill in, and the headline highlight draws itself in.
  - **Confetti** when you mark a lesson as practiced. Practice answers pop for the best choice and shake for a miss.
  - A reading-progress bar along the top of the page, a header shadow that appears as you scroll, lesson thumbnails that spin on hover, and gently breathing illustrations in page headers.
- All motion is turned off when your system asks for reduced motion, and content never stays hidden in background tabs.

### Changed
- Home page sections below the hero now reveal on scroll instead of animating all at once on load.

## [1.8.0] - 2026-12-02

### Added
- Module **Negotiate Your Raise** (6 lessons, 2 practice scenarios): know your market value, build your case on impact, time the ask, name your number, turn a "no" into a plan, and negotiate beyond base salary.
- Module illustration for a pay conversation across the desk, and a new `money` icon (a stack of coins).
- Each lesson in the module has its own illustration and highlighted headline word.

## [1.7.0] - 2026-12-02

### Added
- **Hero section** on the home page: a large illustration with floating chips, a "Start learning" / "Continue learning" button that jumps to your next unpracticed lesson, a shortcut to the infographics, and module, lesson and scenario counts.
- **Illustrated thumbnails** everywhere: module cards, lesson rows (with a number badge), search results, the tip of the day, and the headers of module and lesson pages.
- Richer footer with the logo and quick links.

### Changed
- Module cards each have their own accent color, a progress bar and a hover animation.
- Module and lesson headers are now color-tinted cards with the illustration on the side.
- Tabs are now a pill-shaped segmented control. Buttons have gradients and lift on hover.
- Glass-effect header, soft colored page background, ornament section headings, and entrance animations (turned off if your system asks for reduced motion).

## [1.6.0] - 2026-12-02

### Added
- **Every lesson infographic is now unique.** Each of the 39 lessons has its own illustration, with a scene chosen to fit (presenting, 1:1, hallway chat, thinking, spotlight, checklist, calendar, phone, saying no, and more), a matching icon, and its own cast of people.
- 13 lesson scene templates and 18 icons in the illustration engine.
- 5 color themes (red, teal, plum, gold, blue) and 3 layouts (illustration beside the text, on the left, or as a large hero image), rotating so neighboring lessons never look alike.
- Large lesson-number watermark and a highlighted headline word on each lesson poster.
- Optional per-lesson `art` settings (`scene`, `icon`, `icon2`, `theme`, `layout`) and `highlight`, all checked by `npm run validate`. Lessons without `art` get a fitting scene picked from their title.

### Fixed
- Lesson infographics reused their module's illustration and colors, so lessons in the same module looked almost identical.

## [1.5.0] - 2026-12-02

### Added
- **Module-to-module navigation**: previous and next module cards at the bottom of every module page (on all tabs), showing lesson counts and your progress.
- ← / → keyboard shortcuts move between modules on module pages.
- The last lesson of each module links to the next module ("Up next").
- Module pages show their position, e.g. "Module 3 of 7".

## [1.4.0] - 2026-12-02

### Added
- **Lesson infographics**: every lesson now has its own shareable poster, covering why it matters, the "Try saying" scripts in quote cards, a "Do this week" box, and the module illustration. Download as PNG or copy to the clipboard.
- Optional `highlight` field on lessons to draw word(s) of the poster title in red.

### Changed
- Lesson pages open on the **infographic** by default, with a **Read** tab for the text version. Previous/next keeps your current tab.
- Infographic thumbnails render at lower resolution, so the Infographics page loads faster and uses less memory.

### Fixed
- Downloaded infographics were about 5 MB each because of the soft background gradient. The paper texture is now drawn so PNGs come out around 1 MB.

## [1.3.0] - 2026-12-02

### Added
- Module **Manage Up Effectively** (6 lessons, 2 practice scenarios), with its own infographic.
- New `managing-up` illustration: a 1:1 at the manager's desk, with a clipboard and a wall calendar.

## [1.2.0] - 2026-12-02

### Added
- Module **Give Feedback That Lands** (6 lessons, 2 practice scenarios).
- Illustrations: each infographic now has a flat-style office scene in the middle, a different one per module.
- Click any tip on an infographic to open that lesson. Lesson shortcuts also appear under the poster.
- Optional `infographic.scene` setting to pick an illustration (checked by `npm run validate`).

### Changed
- Module pages now open on the **infographic** by default, with **Lessons** and **Practice** tabs.
- Redesigned infographics to look more like a printed one-pager: tips 3 and 4 sit either side of the illustration, with textured paper, larger headline type, a decorative divider and a "Follow Ascendant" footer.
- Links to the old `#/infographic/<module>` pages now open the module's infographic tab.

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
