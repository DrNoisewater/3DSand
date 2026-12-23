// Copies the font into web/vendor, so the app needs no internet and no build step.
// Run `npm run vendor` after changing its version in package.json, then commit what changed.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const from = path.join(root, 'node_modules/@fontsource/hanken-grotesk');
const out = path.join(root, 'web/vendor/fonts');
fs.rmSync(path.join(root, 'web/vendor'), { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(from, 'LICENSE'), path.join(out, 'hanken-grotesk-LICENSE.txt'));
const sets = [
  ['latin-ext', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'],
  ['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
];
let css = '/* Made by tools/vendor.mjs */\n';
for (const weight of [500, 600])
  for (const [set, range] of sets) {
    const f = `hanken-grotesk-${set}-${weight}-normal.woff2`;
    fs.copyFileSync(path.join(from, 'files', f), path.join(out, f));
    css += `@font-face{font-family:"Hanken Grotesk";font-style:normal;font-weight:${weight};font-display:swap;src:url(${f}) format("woff2");unicode-range:${range}}\n`;
  }
fs.writeFileSync(path.join(out, 'fonts.css'), css);
console.log('web/vendor is up to date');
