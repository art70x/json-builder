# ArrayKit

**Build JSON, visually.**

A visual JSON dataset builder. Define a set of typed properties once, add as many objects as you need, and watch the JSON build up in a live, syntax-highlighted preview.

- **One schema, many objects.** The first object defines the fields; every other object inherits them.
- **Validated as you type.** Bad names, numbers, arrays and objects are flagged inline instead of silently changing your data.
- **Import, export, save.** Load an existing `.json` file, download the result, or keep named datasets in your browser.
- **Runs entirely in the browser.** No backend, no account. Datasets are stored locally in IndexedDB.

## Features

- Six property types: `string`, `number`, `boolean`, `array`, `object`, `null`
- Live preview with pretty and compact modes, copy to clipboard, and line numbers
- Drag-to-reorder objects, or focus the grip handle and press <kbd>↑</kbd> / <kbd>↓</kbd>
- Import validation and a clear report of anything that had to be adjusted
- Saved datasets (IndexedDB), with load and delete
- Keyboard shortcuts, responsive layout (two panels on desktop, tabs on phones)

## Getting started

Requires Node.js and [pnpm](https://pnpm.io). The project uses [Vite+](https://viteplus.dev) (`vp`).

```bash
pnpm install
pnpm dev        # start the dev server
pnpm build      # type-check, then production build
pnpm preview    # serve the production build
pnpm lint       # lint with the project's rules
```

## How it works

### The schema

When there is one object you can freely add, rename, retype and remove properties. Adding a second object **locks the schema**:

- The new object gets one property per field, set to that type's default (`""`, `0`, `false`, `[]`, `{}`, `null`).
- Only **Object 1** can rename or retype fields. Changes apply to every object. Names and types in the other objects are read-only.
- Properties can't be added or removed while two or more objects exist.
- Remove objects until one is left and the schema unlocks again.

Before a second object is added, the first must have at least one property, no blank names and no duplicate names.

### Property rules

| Rule      | Behavior                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Names     | Required, unique within the object, no spaces when typed. An invalid name shows an error and reverts when you leave the field.                                     |
| `number`  | Plain decimal numbers only (`12`, `-0.5`, `1e3`). `0x10`, `Infinity` and `12px` are rejected. An empty field outputs `0`.                                          |
| `boolean` | `true` or `false`.                                                                                                                                                 |
| `array`   | **Strings and numbers only.** Accepts `["a", "b", 2]`, `['a', 'b', 2]` or `'a', 'b', 2`. Objects, nested arrays, booleans, `null` and unquoted words are rejected. |
| `object`  | Any valid JSON object.                                                                                                                                             |
| `null`    | Always `null`.                                                                                                                                                     |

An invalid value is flagged in the editor and written to the output as `null`. A property with a blank name is left out. The preview footer, and the export toast, tell you how many fields need attention.

### Import

Import a `.json` file (up to 10 MB) containing a **top-level array of objects**.

- The schema is the union of every key across all objects, in first-seen order.
- Each key takes its most common non-null type. Values that don't fit are reset to that type's default, and the count is reported.
- Missing keys get the default value. Items that aren't objects are skipped and counted.
- A bare object, an empty array, or an array with no usable properties is rejected with a message.
- A UTF-8 byte order mark is accepted.

Importing replaces the current dataset.

## Keyboard shortcuts

| Shortcut                                        | Action                           |
| ----------------------------------------------- | -------------------------------- |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>I</kbd>     | Import a JSON file               |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>E</kbd>     | Export as `arraykit-export.json` |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>S</kbd>     | Save the dataset                 |
| <kbd>↑</kbd> / <kbd>↓</kbd> on an object's grip | Move the object                  |

Shortcuts work while a field has focus and are ignored while a dialog is open.

## Project structure

```
src/
├── app.tsx                  # Layout, import/export, shortcuts
├── components/              # One component per file
│   ├── editor-panel.tsx     #   object list, empty state, add button
│   ├── object-card.tsx      #   a single object
│   ├── property-row.tsx     #   a single property, with inline validation
│   ├── schema-bar.tsx       #   the shared fields, shown once locked
│   ├── preview-panel.tsx    #   live JSON preview
│   └── ui/                  #   shadcn/ui (Base UI) primitives
├── hooks/
│   ├── use-flexform.ts      # Dataset state (reducer) and rule notices
│   ├── use-queries.ts       # Saved datasets (IndexedDB via idb + TanStack Query)
│   ├── use-drag-reorder.ts
│   └── use-media-query.ts
├── lib/
│   ├── flexform.ts          # Pure logic: validation, parsing, output, import
│   ├── flexform-state.ts    # Reducer and schema-lock rules
│   └── type-styles.ts
├── types/flexform.ts        # Types, defaults, sample data
└── tests/flexform.test.ts   # Unit tests for the logic
```

All rules live in `lib/` as pure functions, so they are testable without a browser. The reducer refuses invalid actions and returns a notice, which `use-flexform` shows as a toast.

## Tech stack

React 19 · TypeScript · Tailwind CSS 4 · Vite+ · shadcn/ui on Base UI · TanStack Query · idb · Sonner · Tabler Icons

## Tests

The tests in `src/tests` cover the array parser, number strictness, key rules, output rules, the reducer and schema lock, and import edge cases. They are written for Vitest and import from `vite-plus/test`.

## Notes

- Saved datasets live in your browser's IndexedDB (database `json-data-builder`, kept from earlier versions so existing saves still load). Clearing site data removes them.
- The working dataset is not saved automatically. Export or save it before closing the tab.
