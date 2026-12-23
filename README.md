# 3D Sand

A realistic sand tank to play in, by Noisewater Labs.

![A sandcastle on a white sand island in a glass tank of blue-green water, with a steel ball, a beach ball and golden sand pouring in](docs/island.jpg)

## Play

**[Download the newest version](https://github.com/DrNoisewater/3DSand/releases/latest)** for Windows: get `3DSand-Setup-….exe` and run it. Windows may say it doesn't know the publisher: click **More info**, then **Run anyway**.

It looks for a newer version each time it opens and fetches it in the background. Press **Restart and update** when it's ready, or just close the app and the update goes in by itself.

## What's in it

- **Real sand behaviour:** it piles up at about 30°, avalanches when it gets too steep, and builds coloured layers against the glass. The seven colours are based on real beaches.
- **Dig, rake, smooth**, or let a marble draw a pattern by itself.
- **Drop** steel balls, beach balls, stones and meteors.
- **Build** castles, pyramids, towers and words. Damp sand holds a wall and crumbles as it dries.
- **Water** that flows, pools and carves channels.
- **Wind** that makes ripples, a tank you can tip, and holes to drain it.
- **Pictures:** a new mandala every time, or your own photo turned into sand. The photo never leaves your computer.
- **Six landscapes**, light from sunrise to moonlight, slow motion and undo.

Drag outside the tank to turn it and scroll to zoom. Keys: 1 to 8 pick a tool, S is slow motion, Q shakes the tank, Ctrl+Z undoes, F hides the controls, F11 is full screen.

## Working on it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm start        # the Windows app, from this folder
npm run web      # the same thing in your browser, at http://localhost:8080
npm test         # tries every tool and measures the sand (a few minutes)
```

**Releases are automatic.** Every change that reaches `main` is tested, built, installed and tried out on a Windows machine at GitHub, then published as a release. Changes to `.md` files or `docs/` alone don't make one. The version is the first two numbers in `package.json` plus a counter; change those two for a bigger step.

A pull request runs the same checks without releasing. Its installer is on the run's page under **try-this-build**, so you can try a change before merging it.

`HANDOFF.md` has the notes on how it's built.

## Thanks to

The typeface [Hanken Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk) (its licence is in `web/vendor/fonts`). Balls sink by the impact law from Katsuragi and Durian, "Unified force law for granular impact cratering" (Nature Physics, 2007).
