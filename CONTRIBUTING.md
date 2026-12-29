# Contributing to ISO Hub

Thanks for helping keep ISO Hub accurate and useful.

## What We Welcome

- Verified operating system version, release date, or end-of-support updates
- Corrections to system requirements, Secure Boot notes, or installation guides
- Official vendor download or checksum verification links (never third-party mirrors)
- Accessibility, UI, and test improvements

## Updating OS Data

All operating system entries live in `src/content/os/*.json` and are validated by Zod in `src/content.config.ts`.

1. Verify every version, date, requirement, and URL directly on the vendor's official website.
2. Update `lastVerified` to the ISO date (`YYYY-MM-DD`) you checked it.
3. Update `verificationNote` with what you checked and the official source.
4. Never invent a version number, checksum, release date, or download URL.

## Local Development

```bash
npm install
npm run dev
```

## Checks Before Opening a Pull Request

```bash
npm run check
npm test
npm run build
```

If you change interactive behavior, also run the Playwright end-to-end tests:

```bash
npm run test:e2e
```

## Code Style

- Use TypeScript and semantic HTML.
- Keep copy plain and factual. Avoid marketing superlatives and em dashes in UI text.
- Never insert user-controlled strings into `innerHTML`.
- Add `rel="noopener noreferrer"` to external links that open in a new tab.
- Maintain WCAG 2.2 AA contrast in both light and dark themes.
