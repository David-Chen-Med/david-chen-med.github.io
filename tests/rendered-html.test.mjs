import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const host = 'https://david-chen-med.github.io/';
const bytes = name => readFileSync(new URL(name, root));
const text = name => bytes(name).toString('utf8');
const digest = name => createHash('sha256').update(bytes(name)).digest('hex').slice(0, 12);
const collect = (html, pattern) => Array.from(html.matchAll(pattern), m => m[1]);
const pages = [
  { name: 'index.html', lang: 'zh-CN', other: 'en.html', cv: 'Xinyu-Chen-CV-ZH.pdf', card: 'assets/preview.png' },
  { name: 'en.html', lang: 'en', other: 'index.html', cv: 'Xinyu-Chen-CV.pdf', card: 'assets/preview-en.png' }
];
const email = ['xc182@student.le.ac.uk','1543602237@qq.com'];

for (const {name, lang, other, cv, card} of pages) {
  const html = text(name);
  const ids = collect(html, /\sid="([^"]+)"/g);
  const links = collect(html, /(?:href|src)="([^"]+)"/g);

  test(name + ' has a complete document, working anchors and a language switch', () => {
    assert.ok(html.includes('<html lang="' + lang + '">'));
    const sidebar = html.match(/<aside\b[\s\S]*?<\/aside>/)[0];
    assert.ok(sidebar.includes('id="language" href="' + other + '"'));
    assert.ok(sidebar.includes('id="theme"'));
    assert.ok(html.includes('rel="canonical" href="' + host + (lang === 'en' ? name : '') + '"'));
    assert.equal(new Set(ids).size, ids.length, 'IDs must be unique');
    for (const link of links.filter(link => link.startsWith('#'))) {
      assert.ok(ids.includes(link.slice(1)), 'Missing anchor ' + link);
    }
    for (const id of collect(html, /aria-(?:controls|labelledby)="([^"]+)"/g)) {
      assert.ok(ids.includes(id), 'Missing accessible reference ' + id);
    }
    assert.equal(collect(html, /(<h1>)/g).length, 1);
    assert.doesNotMatch(html, /\\n|undefined|null<\/p>/);
  });

  test(name + ' serves the correct CV and current versions of all changing files', () => {
    const pdfs = links.filter(link => /\.pdf(?:\?|$)/i.test(link) && !link.includes('://'));
    assert.deepEqual(pdfs, [cv + '?v=' + digest(cv)]);
    assert.equal(bytes(cv).subarray(0, 5).toString(), '%PDF-');
    for (const file of ['assets/style.css', 'assets/profile.js', 'assets/wechat-card.jpg']) {
      assert.ok(links.includes(file + '?v=' + digest(file)), 'Stale asset ' + file);
    }
    assert.ok(html.includes('property="og:image" content="' + host + card + '?v=' + digest(card) + '"'));
    for (const file of links.filter(x => x.startsWith('assets/'))) {
      assert.ok(bytes(file.split('?')[0]).length, file);
    }
  });

  test(name + ' links to the right profiles, mailboxes and QR code', () => {
    const actions = html.match(/<div class="actions">([\s\S]*?)<\/div>/)[1];
    assert.deepEqual(collect(actions, /href="([^"]+)"/g), [
      cv + '?v=' + digest(cv), 'https://github.com/David-Chen-Med',
      'https://orcid.org/0009-0008-0255-5997', '#contact', 'assets/wechat-card.jpg?v=' + digest('assets/wechat-card.jpg')
    ]);
    const contact = html.match(/<section [^>]*id="contact"[\s\S]*?<\/section>/)[0];
    assert.deepEqual(collect(contact, /href="mailto:([^"]+)"/g), email);
    assert.deepEqual(collect(contact, /data-copy="([^"]+)"/g), email);
    for (const address of email) assert.ok(contact.includes('>' + address + '</a>'));
    const dialog = html.match(/<dialog id="wechat-dialog"[\s\S]*?<\/dialog>/)[0];
    assert.deepEqual(collect(dialog, /src="([^"]+)"/g), ['assets/wechat-card.jpg?v=' + digest('assets/wechat-card.jpg')]);
    assert.ok(contact.includes(lang === 'en' ? '>Academic email</span>' : '>教育邮箱</span>'));
    assert.match(dialog, /width="888" height="1191"/);
    assert.match(dialog, /<button [^>]*aria-label=/);
  });

  test(name + ' preserves the paper, figure, research sections and sensor data', () => {
    assert.ok(links.includes('https://doi.org/10.1002/fsn3.72573'));
    assert.ok(links.includes('assets/chen-2026-figure-2.jpg'));
    const projects = html.match(/<ol class="projects">[\s\S]*?<\/ol>/)[0];
    assert.equal(collect(projects, /(<li\b)/g).length, 4);
    const training = html.match(/<section [^>]*id="training"[\s\S]*?<\/section>/)[0];
    assert.equal(collect(training, /(<article\b)/g).length, 3);
    const patent = html.match(/<article [^>]*id="patent"[\s\S]*?<\/article>/)[0];
    assert.doesNotMatch(patent, /<table\b/);
    const summary = patent.match(/<p class="sensor-result">([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, '');
    assert.match(summary, lang === 'en' ? /ascorbic acid and dopamine/ : /抗坏血酸和多巴胺/);
    assert.match(summary, /0\.06 μM.*0\.43 μM.*S\/N = 3/);
  });
}

test('Both languages expose the same sections in the same order', () => {
  const anchors = pages.map(({name}) => collect(text(name).match(/<nav\b[\s\S]*?<\/nav>/)[0], /href="(#[^"]+)"/g));
  assert.deepEqual(anchors[0], anchors[1]);
  assert.ok(anchors[0].includes('#contact') && anchors[0].includes('#publications'));
});
