// Refresh cache keys without renaming files or changing the underlying destinations.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const site = 'https://david-chen-med.github.io/';
const files = ['index.html', 'en.html'].map(page => new URL(page, root));
const versions = new Map();

function versioned(link) {
  const url = new URL(link, site);
  const path = url.pathname.slice(1);
  if (url.origin !== new URL(site).origin ||
      !/^(?:Xinyu-Chen-CV(?:-ZH)?\.pdf|assets\/(?:style\.css|profile\.js|wechat-card\.jpg|preview(?:-en)?\.png))$/.test(path)) {
    return link;
  }
  if (!versions.has(path)) {
    const data = readFileSync(new URL(path, root));
    versions.set(path, createHash('sha256').update(data).digest('hex').slice(0, 12));
  }
  url.searchParams.set('v', versions.get(path));
  return link.startsWith(site) ? url.href : path + url.search + url.hash;
}

// Read and validate both sets of files before writing either page.
const edits = files.map(file => {
  const before = readFileSync(file, 'utf8');
  const after = before.replace(/\b(href|src|content)="((?:assets\/|Xinyu-Chen-CV|https:\/\/david-chen-med\.github\.io\/assets\/)[^"]*)"/g,
    (_, name, link) => name + '="' + versioned(link) + '"');
  return { file, before, after };
});
for (const {file, before, after} of edits) {
  if (after !== before) writeFileSync(file, after);
  console.log(file.pathname.split('/').pop(), before === after ? 'unchanged' : 'updated');
}
