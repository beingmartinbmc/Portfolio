# Ankit Sharma — Portfolio

An Angular 22 portfolio focused on backend engineering, AI agents, writing, and open-source work.

## Highlights

- Standalone Angular application with responsive, custom SCSS
- Deferred Three.js avatar and AI-generated platform game
- Portfolio-aware AI chat with optional text-to-speech
- Keyboard-accessible interactive cards and game controls
- Play mode starts on with achievements, a career map, and XP progress. The header gamepad switches to a quieter view and remembers the choice. Sound effects start muted.
- Zoneless change detection (zone.js is only loaded for unit tests)
- Production build deployed to GitHub Pages

The AI chat sends messages—and voice text when enabled—to third-party AI services. Do not submit sensitive information.

## Travel journal

Add an entry to [travel.data.ts](src/app/profile/travel/travel.data.ts) with the two-letter country code, for example `{code: 'NZ'}`. Include an optional `note` for a memory. List order controls the chapters, map trail and stamp numbers. Keep each country once. The existing `art` numbers select illustrations in the postcard sheet. New countries use the night landscape until you add art.

The map and country label positions use [Natural Earth 1:50m data](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/). Pins represent countries and the route connects story chapters.

## Requirements

- Node.js 24
- npm

## Local development

```bash
npm ci
npm start
```

The development server runs at `http://localhost:4200`.

## Quality checks

```bash
npm run lint
npm run test:ci
npm run build:prod
npm run e2e:install  # first Playwright run only
npm run e2e
```

Unit-test coverage is enforced in `karma.conf.js`. Playwright covers the critical render and keyboard-interaction paths.

## Production and deployment

```bash
npm run build:prod
```

Optimized output is written to `dist/portfolio/`. GitHub Actions validates the application and deploys that artifact to GitHub Pages; generated output is not committed.

## Structure

```text
src/
├── app/
│   ├── config/          # Public client configuration and links
│   ├── profile/         # Portfolio sections, avatar, and game
│   ├── services/        # Achievements, audio, and scroll progress
│   ├── shared/          # Reusable UI and markdown rendering
│   └── app.component.*  # Standalone root component
├── assets/              # Images, audio, and optimized 3D model
├── environments/        # Environment-specific API endpoints
├── styles.scss          # Global design system
└── main.ts              # bootstrapApplication entry point
```

## Core stack

- Angular 22.2.4
- TypeScript 6.0
- RxJS 7.8
- Three.js 0.185
- Jasmine/Karma for unit tests
- Angular ESLint
- Playwright