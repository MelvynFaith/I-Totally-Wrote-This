# I Totally Wrote This

A browser game for students who ship projects they cannot explain. Built for LARPATHON on 22 December 2026.

**Status: in progress.**

## Run it

```
npm install
npm run dev
npm test
```

Copy `.env.example` to `.env.local` and fill it in to use the AI and GitHub parts.

## Layout

- `api/` server functions (hold the keys)
- `shared/` types, rules and sample cards used by both sides
- `src/core/` game rules, with no screen or network code
- `src/scenes/`, `src/ui/` what the player sees

Imports inside the project end in `.js`, even for TypeScript files, so the server functions run on Vercel.

## Honest notes

- Built with AI coding tools.
- The sample project's snippets come from an earlier public project of ours, [umkm-marketplace](https://github.com/MelvynFaith/umkm-marketplace), used under its [MIT licence](https://github.com/MelvynFaith/umkm-marketplace/blob/main/LICENSE). The game's own code was started after kickoff.
