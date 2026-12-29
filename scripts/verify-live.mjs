// Compare the public documents and the links that visitors actually follow.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const base = new URL('https://david-chen-med.github.io/');
const files = new Map([['index.html', base], ['en.html', new URL('en.html', base)]]);

async function verify(file, url) {
  const response = await fetch(url, {redirect: 'error', signal: AbortSignal.timeout(30000)});
  assert.equal(response.status, 200, file + ' HTTP ' + response.status);
  const live = Buffer.from(await response.arrayBuffer());
  const expected = await readFile(new URL(file, root));
  assert.ok(live.equals(expected), file + ' differs from the local file');
  console.log('✓', file);
  return live;
}

for (const name of ['index.html', 'en.html']) {
  const page = (await verify(name, files.get(name))).toString('utf8');
  for (const [, link] of page.matchAll(/(?:href|src|content)="([^"]+)"/g)) {
    if (!/^(assets\/|Xinyu-Chen-CV|https:\/\/david-chen-med\.github\.io\/assets\/)/.test(link)) continue;
    const url = new URL(link, base);
    if (url.origin === base.origin) files.set(url.pathname.slice(1), url);
  }
}

const rest = [...files].slice(2);
for (let i = 0; i < rest.length; i += 4) {
  await Promise.all(rest.slice(i, i + 4).map(([file, url]) => verify(file, url)));
}
console.log('All', files.size, 'public files match the local versions.');
