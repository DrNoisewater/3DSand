// npm test: opens the real app with software graphics, tries every tool, landscape and tank size, and measures the sand.
// Takes a few minutes, because there is no graphics card doing the work. `npm test -- start` runs the short version.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '..');
const web = path.join(root, 'web');
let bad = 0;
const say = (ok, name, info) => {
  console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok ? '' : '  ' + JSON.stringify(info)));
  if (!ok) bad++;
};

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const links = walk(web)
  .filter(f => /\.(js|css|html)$/.test(f))
  .filter(f => /https?:\/\//.test(fs.readFileSync(f, 'utf8')))
  .map(f => path.relative(root, f));
say(!links.length, 'works without the internet: no web links in web/', links);
const page = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
const lost = [...page.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(f => !fs.existsSync(path.join(web, f)));
say(!lost.length, 'every file the page asks for is there', lost);

const kind = process.argv[2] === 'start' ? 'start' : 'full';
const out = path.join(root, 'smoke', kind + '.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
let cmd = createRequire(import.meta.url)('electron'), args = [root];
if (process.platform === 'linux') args.push('--no-sandbox');
if (process.platform === 'linux' && !process.env.DISPLAY) [cmd, args] = ['xvfb-run', ['-a', cmd, ...args]];
const r = spawnSync(cmd, args, { env: { ...process.env, SAND_SMOKE: kind, SAND_SMOKE_OUT: out }, encoding: 'utf8', maxBuffer: 1 << 26 });
if (!fs.existsSync(out)) say(false, 'the app opens', (r.stderr || String(r.error)).slice(-1500));
else {
  const a = JSON.parse(fs.readFileSync(out, 'utf8'));
  for (const c of a.checks || []) say(c.ok, c.name, c.info);
  say(!a.why, 'the app finished its checks', a.why);
  say(!a.errors.length, 'no errors on the page', a.errors);
}
console.log(bad ? `\n${bad} failed` : '\nAll good');
process.exit(bad ? 1 : 0);
