# 3D Sand: notes for Claude

A 3D sand tank in plain JavaScript and WebGL 2, with **no build step and no libraries**, wrapped in Electron for Windows. Read `HANDOFF.md` first. Write to the user in plain words, with no code talk.

## Rules

- **Everything that reaches `main` is released to players within the hour.** Work on a branch and open a pull request, so the user can try the installer from the run (`try-this-build`) before merging.
- Never rename `app://sand`, the `sand.*` keys in localStorage, or the app's `name` and `appId` in `package.json`: players would lose their settings or stop getting updates.
- The scripts in `web/index.html` share one scope, so their order matters and names must be unique across files.
- No links to the internet from `web/`. The font is in `web/vendor` (`npm run vendor` after a version change).
- Sand must be conserved. Every flow between two cells has an equal and opposite partner; keep it that way. The solver's coefficients sit close to their stability limits, so after touching `F.sim` or `F.wat` run `npm test`.
- It has to keep working on phones (touch, 360 px wide), not only in the Windows app.

## Checks

- `npm test` (about 5 minutes without a graphics card): every tool, landscape and tank size, plus the amount of sand, the slope of a pile and undo. `npm test -- start` is the short version.
- The picture from the last test is in `smoke/`.
- Windows packaging and real updating only run on GitHub (`.github/workflows/release.yml`, `test/windows.ps1`).
