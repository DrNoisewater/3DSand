'use strict';
/* Talks to the Windows app about new versions. In a plain browser there is no app, and all of this stays quiet. */

const shell = window.sandApp || null;
let news = null;

/* one plain line for the panel */
function updateLine(s) {
  const v = 'Version ' + s.version;
  return (
    {
      checking: v + '. Looking for a newer one…',
      latest: v + '. You have the newest version.',
      downloading: `${v}. Getting ${s.next}: ${s.percent}%.`,
      ready: `${v}. Version ${s.next} is ready to install.`,
      offline: v + '. Could not reach GitHub to look for a newer one.',
    }[s.status] || v + '.'
  );
}

function showUpdate(s) {
  news = s;
  const ready = s.status === 'ready',
    busy = s.status === 'checking' || s.status === 'downloading';
  $('ver').hidden = false;
  $('ver-line').textContent = updateLine(s);
  $('ver-go').hidden = busy || s.status === 'dev';
  $('ver-go').textContent = ready ? 'Restart and update' : 'Check for updates';
  $('fresh').hidden = !ready;
  if (ready) $('fresh-line').textContent = `Version ${s.next} is ready`;
}

function startUpdates() {
  if (!shell) return;
  shell.onUpdate(showUpdate);
  shell.update().then(showUpdate);
  $('fresh-go').onclick = () => shell.install();
  $('ver-go').onclick = () => (news && news.status === 'ready' ? shell.install() : shell.check());
}
