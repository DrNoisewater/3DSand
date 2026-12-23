# Handoff

Moved here from a Claude artifact called Falling sand. The artifact still works but is a separate copy, and it doesn't update from here. The app adds: works offline, a Windows installer, automatic releases, an update check each time it opens.

## What the user asked for

- The most realistic looking falling sand possible, not pixelated, and a little fun.
- A larger tank and more features.
- Automatic updates and releases from this repo.

## How it fits together

| Where | What |
|---|---|
| `web/js/shaders-sand.js` | The physics. `F.sim` moves the sand, `F.edit` applies tools once a frame, `F.init` and `SCENE` make the landscapes, `F.bed` is the stone floor with the fossils and any stones |
| `web/js/shaders-water.js` | `F.wat` moves the water; the rest draws it |
| `web/js/shaders-grains.js` | Grains in the air: flying, landing, shadows, looks |
| `web/js/shaders-look.js` | Sand, stone, table, glass, balls, and the finishing pass |
| `web/js/world.js` | One step of the world, in order. Start here |
| `web/js/tank.js`, `grains.js`, `balls.js`, `tools.js`, `pictures.js` | Sizes, scenes and undo; launching grains; ball physics and meteors; the tools; words, mandalas and photos |
| `web/js/camera.js`, `light.js`, `draw.js`, `sound.js`, `controls.js`, `main.js` | View, time of day, drawing, sound, buttons, start-up and the loop |
| `web/js/updates.js`, `electron/` | The update notice; the Windows window, updater and self-test |
| `electron/checks.js` | The checks themselves, run inside the page |

**The sand.** A height field on the graphics chip. Each cell has resting sand, a flowing layer with its own speed, dampness, and the underside of whatever is pressing on it. Forces first, then upwind transport: other orders blew up. A 3D block of colours remembers the layers, so digging and the glass sides show them. The sizes in the code are in tank units; the small tank is 1 by 1.

**Speed.** The picture's resolution drops by itself on slow machines (`tick` in `main.js`). Phones get fewer cells and grains (`lo` in `gl.js`). The world stops stepping when nothing moves (`wake`).

Opening the page with `?test` stops the loop, so a test can call `frame(1/60)` itself. `&cells=40000&dpr=1&phone` makes it light enough for a machine with no graphics card.

## Releases

One workflow, `release.yml`: test, build on Windows, install and pour some sand, publish, then check that the app finds the new release and that the previous version updates itself to it. If that last check fails, the release is turned back into a draft. The installer isn't signed, so Windows warns the first time.

## Not checked

- Frame rate and sound on real machines and phones: ask the user how it runs and sounds.

## Ideas not done

- A web version on GitHub Pages, for playing on a phone.
