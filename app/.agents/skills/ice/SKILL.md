---
name: ice
description: Use when building or changing any interface in a project that has the Ice design system (an ice.lock.json file, ice.css, data-ice-* attributes, .ice-* classes, the led-ui repository), or when someone asks to add, update or extend Ice or to move an existing interface to it. Covers screens, forms, tables, charts, menus, dialogs, icons, themes, loading and motion.
---

# Ice

Ice is a UI kit of plain HTML, CSS and ES modules. A screen is **markup copied from the catalog plus your data**. Your own CSS only places things. What the kit lacks is added to the kit, not made in the project: [A part is missing](#a-part-is-missing).

## Where it is

The kit's folder is the one with `ice.lock.json`, usually `src/ice` or `ice`; `update` and `check` find it by themselves, with two copies name the folder. No such file: [install](#install) it. Everything below is relative to that folder.

`CATALOG.md` is the one file to read. It holds the index, the markup, the events and the calls of every part; the source has nothing more that a page needs.

## Build a screen

1. Read the index at the top of `CATALOG.md` (`sed '/^## Setup/q' CATALOG.md`) and list the parts the screen needs. One is not there: go to [A part is missing](#a-part-is-missing) before you build.
2. Read only their sections: `grep -n '^## ' CATALOG.md`, then the line ranges. A new project also needs Setup; React and others also need Frameworks.
3. Start from the App shell block, put the parts into it, change the words. A whole screen close to yours may be in `examples/` of led-ui. Copy the blocks: names are exact, there are no aliases.
4. Connect data through the events named in the section. The kit changes `aria-checked`, `aria-expanded` and `aria-selected` itself, then sends the event.
5. Run the script next to this file from the project's root: `node <this skill>/scripts/check.mjs`. It finds names that do not exist, icon buttons without a name, and icons, colors, libraries and parts that did not come from the kit: a `.card` with a background and corners of its own is one. Fix until it says “no problems”.
6. Look at the page in light and dark, at 1440 and 375 px. No browser: say so in the answer.

An interface that already exists is moved by [MOVE.md](./MOVE.md): the same product in other clothes, screen by screen.

## Choose

| Situation | Take |
|---|---|
| A tool, admin panel, dashboard | `data-ice-style="strict"`, surface `acrylic` or none, the brand's color as the accent or none |
| A player, launcher, personal app | `soft`; `glass` when there is color or pictures behind the panels |
| A page that opens with its name | `.ice-head`; `data-ice-title="wide"` when the product has a character of its own, not in an admin panel |
| The main sections of an app on a phone | `.ice-tabbar`, up to five; more of them, or a tool for a desk: the drawer of `.ice-side` |
| Sections of a page | `data-ice-tabs="line"`; a view, a period or a filter inside a section: plain `data-ice-tabs` |
| A state in every row | `.ice-tag` with `data-ice-tone` |
| A card, a topic with a heading | `.ice-sheet`; a list alone on the page: `data-sheet`. `.ice-material` only floats |
| Several cards on one topic | `.ice-section` with its `.ice-head` over them, not a heading glued to the first card |
| A report, notes, Markdown | `.ice-prose`; a line or two in a card is a plain `<p>` |
| What is known about one thing | `.ice-facts`, not a table and not a line of tags |
| Output of a program, history, comments | `.ice-log`; people and events: `.ice-feed`; code and a diff: `.ice-source` |
| A settings page | `.ice-settings`, one sheet per topic, a heading over each |
| The main action | One `data-main` per screen and per dialog, the rest plain or `.ice-quiet` |
| Destructive and cannot be undone | `data-ice-hold`, no confirmation window |
| Destructive and can be undone | Do it at once, `toast()` with an “Undo” action |
| An action that takes time | `busy(button, work)` |
| Work with a known share | `.ice-progress` or `.ice-ring`; without a value if the end is unknown |
| Content that is loading | `.ice-skeleton` in the shape of the content |
| A search and filters over a table | `.ice-tools`, each named with `aria-label`, no words above them |
| Things to compare by columns, bulk actions | `.ice-table`; things to open one by one: `.ice-list` |
| Things with a picture | `.ice-tiles`; rows with a menu on them: `data-ice-context` and a “More” button |
| A value over time or by group | `.ice-chart`; one number that matters: `.ice-stat` |
| One of several options | `<select>` in `.ice-field`: the kit draws its list, with a search when it is long |
| A date or a period | `data-ice-date` around native date inputs; a birthday is a plain date input |
| A list of hundreds of rows | `data-ice-pages` under it; three levels deep: `.ice-path` over the heading |
| Up to a few actions or fields | A popover; a task with several fields: a dialog |
| An error in a field | `aria-invalid` and a reason in `<small>`; an error of the whole action: `toast` with `tone:'error'`; a state that lasts: `.ice-note` |

## Your own CSS

Layout is yours: grid, gaps, widths. Everything visible comes from tokens, `color: var(--faint)`, `border-radius: var(--ice-r)`, so both themes and styles keep working. When a part almost fits, look for an attribute or a variable in its section first.

| Instead of | Take |
|---|---|
| `.card`, `.badge`, `.log`: a background, a border and corners of your own | `.ice-sheet`, `.ice-tag`, `.ice-log` |
| `backdrop-filter`, translucent fills, shadows of your own | `.ice-material`, `data-ice-surface` |
| `#hex` and `rgb()` | Tokens |
| `<svg>` or an icon library | `<i data-ice-icon="…">` |
| Radix, shadcn, MUI, Bootstrap, Tailwind colors | The parts of the index and tokens |
| Rebuilding an icon to change it | Changing the attribute, it morphs |
| CSS keyframes for entering, leaving, reordering | `enter()`, `exit()`, `moveList()` |
| `alert`, `confirm`, a home-made modal, select or calendar | `toast()`, `data-ice-hold`, `openDialog()`, `.ice-field` with `<select>`, `data-ice-date` |
| A chart library for a line, bars or a spark line | `.ice-chart`, `.ice-spark` |
| Entrance animation on every block | None. At most one `data-ice-reveal` per page |

## Install

```bash
npx github:LazerProOk1/led-ui add          # src/ice if there is src, else ice
npx github:LazerProOk1/led-ui add public/ice
```

It copies the kit and this skill into the project and prints the two lines to add, and one for the project's `AGENTS.md` (or `CLAUDE.md`): add that one too, it keeps the next agent on the kit. Then read Setup in `CATALOG.md`. The kit is committed with the project; nothing is loaded from a network.

The repository is private. If npm cannot read it, ask the user to sign in with `gh auth login` and `gh auth setup-git`.

## Update

```bash
npx github:LazerProOk1/led-ui update
```

It replaces the kit and the skill and prints the changes. If files of the kit were edited in the project it stops and lists them: move those edits out first. After a major version, go through the printed changes and fix the markup, then run `check` and look at the pages.

## A part is missing

Icons, controls, panels, indicators, colors and motion live in one place, the led-ui repository, so that every project gets the same ones. The project holds none of its own. Take the first that applies:

1. **An attribute or a variable** in the section of the closest part.
2. **Several parts put together**, with your CSS only placing them.
3. **The kit gets it.** An icon, a control, a panel or an effect that is not in the index is added to led-ui, then arrives here with `update`:
   1. Tell the user what is missing and that it goes into the kit.
   2. Take the user's clone of led-ui, or `gh repo clone LazerProOk1/led-ui` outside this project. Make a branch.
   3. Follow `AGENTS.md` and `ice/AGENTS.md` there: the part for any app, its place in the gallery and the catalog, a test, a new version.
   4. Sign the commits as the repository does, not with the global identity of the computer: `git config user.name "$(git log -1 --format=%an)"`, `git config user.email "$(git log -1 --format=%ae)"`.
   5. Push the branch and show it to the user. They decide about merging: `main` is the public site.
   6. Here: `npx github:LazerProOk1/led-ui update` after the merge, or `npx github:LazerProOk1/led-ui#the-branch update` before it.
4. **No way into the repository now:** build the screen with the closest part that exists and write in the answer what is missing in the kit.

**What belongs to this product alone stays here:** a logo, an illustration, a map, a game field, a figure of its data. Say so above it, `ice-own: the logo of the company` in a comment; `check` lets it through together with the block that follows. `ice-own-file: an email` does it for a whole file.

The kit's folder in a project is a copy: an edit in it is lost with the next update.
