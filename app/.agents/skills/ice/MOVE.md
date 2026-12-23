# Move an existing interface to Ice

The looks change, the product stays: the same screens, actions, texts, data, routes and shortcuts. Work on a branch.

## 1. Know what there is

1. Run the project and look at every screen. Write down what a person can do on each one: buttons, menus, keys, states (loading, empty, error, nothing selected). Photograph every screen with the same data. The list and the pictures are what you check at the end.
2. Install the kit ([SKILL.md](./SKILL.md#install)) and run `check`. Its report is the list of work: own icons, colors, libraries and parts, by file and line.
3. Match the screens to the index of `CATALOG.md`. What has no match goes through [A part is missing](./SKILL.md#a-part-is-missing) before the work starts.
4. Name what gives the old screens their character and their order: a display face in the headings, what is large, what is a section and what only a filter, how a state is marked. The kit has a place for each: `.ice-head` with `data-ice-title`, `data-ice-tabs="line"`, `data-ice-tone`. A move that makes everything equal is a loss, even when nothing is broken.
5. Tell the user: the screens in order, what will look or work differently, what is missing in the kit. Start with one screen and show it before the rest.

## 2. Make room for the kit

- Old rules for bare elements (`button {…}`, `input {…}`, `svg {…}`, `* {…}`) win over the kit. Delete them or limit them to what has not moved yet: `.old button {…}`.
- `ice.css` comes first, the project's own sheet after it.
- Moving part by part: `data-ice-root` on the part that has moved, so the kit leaves the rest alone. In React, Vue and Svelte mount on that part with `watch:true`, see Frameworks in `CATALOG.md`.
- An extension or a script on somebody else's page: one element of your own with `mountIce(element)`, not `<body>`.

## 3. Move one screen at a time

The frame first (side, bar, pane), then the content, then the windows. Change the markup and keep the code behind it: `id`, `name`, `data-*` and handlers stay on the elements that replace the old ones.

| There was | Now |
|---|---|
| `<button class="btn btn-primary">`, a link that acts | `.ice-button`, one `data-main` per screen, `.ice-quiet` in a toolbar |
| `<svg>`, an icon font, an icon package | `<i data-ice-icon="…">` |
| `<input>` with a wrapper of its own | `.ice-label` and `.ice-field` around the same input |
| `<input type="checkbox">` | `<button role="switch">` or `role="checkbox"`: the listener takes `ice-change` and `detail.checked`, the value is in `aria-checked` |
| A custom select or autocomplete | `<select>` in `.ice-field`, the list and its search come by themselves |
| A date picker, react-datepicker, flatpickr | `<input type="date">` in `data-ice-date`, two of them for a period |
| Breadcrumbs, pagination | `.ice-path`, `data-ice-pages` |
| Split panes, a resizable sidebar | `.ice-grip` |
| An OTP or PIN input | `data-ice-code` |
| `<div class="modal">` | `<dialog class="ice-dialog ice-material">` and `openDialog()` |
| `alert`, a snackbar | `toast()` |
| `confirm("Delete?")` | Delete and `toast()` with “Undo”, or `data-ice-hold` when it cannot be undone |
| A dropdown | `data-ice-popover` and `role="menu"`, the choice comes as `ice-select` |
| A table, a list redrawn as a whole | `.ice-table`, `.ice-list`; `moveList()` around the redraw |
| A search and filters over a table | `.ice-tools` |
| A heading of the page with a note and a button | `.ice-head` |
| Underlined tabs, sections of a page | `role="tablist" data-ice-tabs="line"`, `ice-change` |
| A segmented switch, small tabs | `role="tablist" data-ice-tabs`, `ice-change`; radios stay radios, `role="radiogroup" data-ice-tabs` |
| A bottom navigation of a phone | `.ice-tabbar` |
| Rendered Markdown, `.prose`, `.markdown-body` | `.ice-prose` |
| `<div class="card">`, a panel with a heading | `.ice-sheet` |
| A `<dl>`, a table of two columns with names and values | `.ice-facts` |
| `<pre>`, a diff viewer, a copy button over code | `.ice-source` |
| A console, a log, a timeline, comments | `.ice-log`, `.ice-feed` |
| A colored badge | `.ice-tag` with `data-ice-tone` |
| A spinner over the page | `busy()` on the button, `.ice-skeleton` in place of the content |
| `--brand: #…`, a theme file | `data-ice-accent`; the other colors are tokens |

Commit after every screen. A screen is moved when its old CSS is deleted too.

## 4. Finish

1. Go through the list of step 1: every action is there and works, with a mouse and with the keyboard.
2. Put each new screen next to its picture, with the same data. What was red, bold, disabled or hidden before must be exactly that now: a condition lost in the markup breaks no action and no test.
3. The old libraries, icons and sheets are gone from the code and from `package.json`.
4. `check` says “no problems”.
5. Light and dark, 1440 and 375 px.
6. In the answer: what moved, what works differently and why, what is left.
