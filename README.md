# Workout Tracker

A simple, fast workout logging app. Build your own workout templates, run a
session, log weight/reps and how each set felt, and keep a history of every
workout you've done — all stored locally in your browser.

## Features

- **Build your own workouts** — define a workout's name and exercises
  (sets/reps/rest) before you ever start a session.
- **Easy / Medium / Hard per set** — rate how a set felt right after logging it.
- **Smart weight suggestions** — a set's weight carries forward into the next
  set automatically. Mark a set "Easy" and the next set bumps up by 2.5kg.
- **Weight memory** — the weights you used last time pre-fill your next
  session for the same workout.
- **History** — every finished (and in-progress) session is saved, viewable
  per exercise/set, and exportable as JSON or CSV.
- **Backup/restore** — export all your data (templates + history) to a JSON
  file, or import it back in.

All data lives in your browser's `localStorage` — nothing is sent to a
server. Use the Export Backup button periodically if you want a durable copy,
or before switching browsers/devices.

## Development

```bash
npm install
npm run dev      # start local dev server
npm run build    # production build -> dist/
npm run lint     # oxlint
```

## Deploying

`npm run build` produces a static site in `dist/`. Any static host works —
for example [Vercel](https://vercel.com), [Netlify](https://netlify.com), or
GitHub Pages. Since this is a client-only app (no backend), deployment is
just "serve the `dist/` folder."
