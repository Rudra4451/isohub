# ISO Hub

A static reference directory that links to **official operating system downloads**, lifecycle dates, hardware requirements, and installation guides. ISO Hub does not host or mirror any ISO files.

**Live site:** https://rudra4451.github.io/isohub/

## Features

- **Filterable OS catalog:** 5 primary operating systems (Windows 11 26H2, Windows 10 22H2, Ubuntu 26.04 LTS, Linux Mint 27, macOS 27 Golden Gate) and 8 additional Linux distributions (Fedora 45, Debian 13, Arch Linux, Kali Linux 2026.4, Pop!_OS 26.04 LTS, openSUSE Tumbleweed, Manjaro, Zorin OS 18.2).
- **Keyboard search:** Press `Ctrl+K` (or `Cmd+K`) to search OS entries, distributions, tools, and guides.
- **Side-by-side comparison:** Compare any 2 or 3 systems with shareable URL state (`/compare/?ids=...`).
- **Rules-based OS Selector:** Hard-filters incompatible hardware first (for example, macOS 27 requires Apple silicon), shows reasons and trade-offs, and handles ties cleanly.
- **Local SHA-256 verifier:** Streams multi-gigabyte ISO files in 4 MB chunks inside a Web Worker. Files never leave your device.
- **Release & end-of-support tracker:** Generated directly from the validated content collection.
- **Hardware compatibility checklist:** Checks TPM 2.0, UEFI Secure Boot, RAM, storage, and CPU architecture.
- **Offline-ready guides:** Pre-cached via service worker for dual-booting, backups, and troubleshooting.

## Tech Stack

- [Astro](https://astro.build/) (static output, deployed under `/isohub/`)
- TypeScript + Zod content collections
- Self-hosted fonts via `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono`
- Vitest (unit tests) + Playwright (E2E tests)

## Local Development

```bash
npm install
npm run dev
```

## Checks & Tests

```bash
npm run check     # Astro & TypeScript diagnostics
npm test          # Vitest unit tests (quiz, SHA-256, schema, dates, search)
npm run build     # Production static build in dist/
npm run test:e2e  # Playwright end-to-end tests
```

## Updating OS Data

All OS records live in `src/content/os/*.json` and are validated at build time by `src/content.config.ts`.

1. Verify every version, release date, end-of-support date, requirement, and URL directly on the vendor's official website.
2. Update `lastVerified` (`YYYY-MM-DD`) and `verificationNote`.
3. Run `npm run check && npm test && npm run build`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Disclaimer

ISO Hub is an independent project and is not affiliated with Microsoft, Canonical, Apple, the Linux Mint team, Red Hat / Fedora, Debian, or any other listed vendor. All trademarks belong to their respective owners.

## License

[MIT License](LICENSE)
