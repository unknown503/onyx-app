# Onyx

A fast, offline-first notes app for Android and iOS with a dark UI. Notes are written in Markdown with live formatting, organized into colored folders, and stored locally on the device — no account, no cloud.

## Features

- Rich Markdown editor (bold, italic, headings, bullet/numbered lists, indentation, task checkboxes)
- Autosave with debounce and a save-failure recovery dialog
- Folders with colors, plus "All" and "Uncategorized" views
- Pinned notes and search
- Trash with undo; share notes as text
- JSON backup export and import (merge, no duplicates)

## Tech stack

Expo SDK 58 · React Native 0.88 · Expo Router · expo-sqlite · react-native-enriched-markdown · TypeScript

## Getting started

Requires Node 22+ (see `.nvmrc`).

```bash
npm install
npm run android   # or: npm run ios  (development build; Expo Go lacks the native markdown module)
npm start         # dev server on port 8085
```

| Script | Purpose |
| --- | --- |
| `npm run lint` | Lint |
| `npm run types` | Typecheck |
| `npm run build:release` | Local Android release APK |

## Project structure

```
src/
  app/          Expo Router screens (home, note/[id], settings, trash)
  components/   UI components, each in its own folder with styles
  db/           SQLite access: notes, migrations, backup
  hooks/        useLibrary, useNoteAutosave, useKeyboardOverlap, ...
  styles/       Per-screen stylesheets
  utils/        Theme, formatting, haptics, toasts, note actions
```

## License

See [LICENSE](LICENSE).
