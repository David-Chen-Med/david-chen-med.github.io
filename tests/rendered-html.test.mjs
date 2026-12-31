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

  test(name + ' shows the correct profile name and keeps sentences together', () => {
    const identity = html.match(/<div class="who">([\s\S]*?)<\/div>/)[1];
    if (lang === 'en') {
      assert.ok(identity.includes('<h1>Xinyu Chen</h1>'));
      assert.doesNotMatch(identity, /陈信宇|other-name/);
      return;
    }
    assert.ok(identity.includes('<h1>陈信宇</h1>'));
    const intro = html.match(/<div class="intro">([\s\S]*?)<\/div>/)[1];
    assert.doesNotMatch(intro, /<br\b|class="phrase"/);
    const sentences = collect(intro, /<p\b[^>]*>([\s\S]*?)<\/p>/g).map(p => p.replace(/<[^>]+>/g, ''));
    assert.equal(sentences.length, 4);
    for (const sentence of sentences) assert.match(sentence, /^[^。]+。$/);
    assert.match(sentences[2], /NHANES 数据研究了.*发表论文。$/);
    assert.match(sentences[3], /研制可植入式电化学传感器.*NeuroSense AI。$/);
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

  test(name + ' separates the published paper, submitted manuscripts and patent application', () => {
    const getSection = id => html.split('id="' + id + '"')[1].split('</section>')[0];
    const published = getSection('publications');
    assert.equal(collect(published, /(<article\b)/g).length, 1);
    assert.match(published, /3,456[\s\S]*2\.14[\s\S]*1\.77/);
    assert.match(published, /<i>Food Science &amp; Nutrition<\/i> · <span class="metrics">Q2 · IF 5\.0<\/span>/);
    assert.ok(published.includes('14(11), e72573'));
    assert.doesNotMatch(published, /\bSCIE?\b/);
    const manuscripts = getSection('manuscripts');
    assert.doesNotMatch(manuscripts, /<details|<summary|\bhidden\b|10\.1002|Accepted|Published|已接收|已发表/);
    const entries = collect(manuscripts, /<article\b([\s\S]*?)<\/article>/g);
    assert.equal(entries.length, 3);
    assert.deepEqual(collect(manuscripts, /<h3 lang="en">([^<]+)<\/h3>/g), [
      'Operating History, Interfacial Evolution, and Stability of Oxygen Electrodes in Reversible Solid Oxide Cells',
      'Progress in Research on AI-Assisted Nanozymes Anti-Tumor Infection Immunity',
      'Independent External Validation and Replication of the Glycolipid Metabolism 7 Factors (GLM7) Index for Incident Cardiovascular Disease'
    ]);
    assert.deepEqual(collect(manuscripts, /<i>([^<]+)<\/i>/g), [
      'Advanced Science', 'Advanced Science', 'BMC Endocrine Disorders'
    ]);
    const clean = entries.map(entry => entry.replace(/<[^>]+>/g, ''));
    assert.ok(clean[0].includes('X. Chen, G. Zang†, F. Dong†'));
    assert.ok(clean[1].includes('Y. Li*, Y. Zhao*, X. Chen*, Y. Wang, E. Zheng, F. Liu, H. Sun†, F. Dong†, L. Zhang†'));
    assert.ok(clean[2].includes(lang === 'en' ? 'X. Chen (second author)' : 'X. Chen（第二作者）'));
    for (const entry of clean) assert.ok(entry.includes(lang === 'en' ? 'Submitted' : '在投'));
    assert.equal(clean.filter(entry => entry.includes(lang === 'en' ? 'Invited review' : '约稿综述')).length, 2);
    const patent = getSection('patent');
    assert.match(patent, /202610130496\.7/);
    assert.match(patent, lang === 'en' ? /First inventor/ : /第一发明人/);
    assert.match(getSection('projects'), /P3HT[\s\S]*1–60 μM[\s\S]*1–100 μM/);
  });

  test(name + ' shows the full academic record directly and keeps Contact concise', () => {
    const section = id => html.split('id="' + id + '"')[1].split('</section>')[0];
    const training = section('training');
    assert.match(training, /2024–2026[\s\S]*2023–2025[\s\S]*(?:2026\.10|October 2026)/);
    const intro = html.split('id="about"')[1].split('</header>')[0].replace(/<[^>]+>/g, '');
    assert.ok(intro.includes(lang === 'en'
      ? 'Jun Cheng and Long Zhou jointly supervised my work in clinical epidemiology'
      : '在成军教授和周龙教授的共同指导下'));
    const firstStudy = training.split('</article>')[0].replace(/<[^>]+>/g, '');
    assert.ok(firstStudy.includes(lang === 'en'
      ? 'NHANES cross-sectional study · Jointly supervised by Professors Jun Cheng and Long Zhou'
      : 'NHANES 横断面研究　成军教授和周龙教授共同指导'));
    assert.match(training, /(?:臧广超教授|Professor Guangchao Zang)[\s\S]*Mark Orme/);
    assert.match(section('education'), lang === 'en' ? /Cardiovascular and Renal Precision Medicine, Urinary System/ : /心血管肾脏精准医学、泌尿系统/);
    const awards = section('awards');
    assert.equal(collect(awards, /(<div class="award reveal")/g).length, 4);
    const innovation = lang === 'en' ? 'China International College Students’ Innovation Competition' : '中国国际大学生创新大赛';
    const counts = lang === 'en' ? 'Two university bronze medals, one college first prize and two college second prizes.' : '校赛铜奖 2 次，院赛一等奖 1 次、二等奖 2 次。';
    assert.ok(awards.includes('<dt>' + innovation + '</dt><dd>' + counts + '</dd>'));
    assert.match(awards, lang === 'en' ? /Outstanding Youth League Member/ : /优秀团员/);
    assert.doesNotMatch(awards + section('skills'), /<details|<summary/);
    assert.match(section('skills'), /SPSS[\s\S]*CV[\s\S]*DPV[\s\S]*XPS[\s\S]*EPR[\s\S]*HRTEM[\s\S]*IELTS 6\.5[\s\S]*520[\s\S]*160/);
    const methods = section('skills').match(/<dt>(?:材料表征|Characterisation)<\/dt><dd>(.*?)<\/dd>/)[1].replace(/<[^>]+>/g, '');
    assert.match(methods, lang === 'en'
      ? /particle size analysis and thermogravimetric analysis \(TGA\)/
      : /粒径分析与热重分析（TGA）/);
    const contact = section('contact');
    assert.match(contact, />Contact<\/span>/);
    assert.ok(contact.includes(lang === 'en' ? '>Feel free to reach out.</h2>' : '>期待您的来信</h2>'));
    const note = collect(contact, /<p>([\s\S]*?)<\/p>/g);
    assert.equal(note.length, 1);
    const message = note[0].replace(/<[^>]+>/g, '');
    assert.match(message, lang === 'en'
      ? /^I’m looking for opportunities to continue my studies and pursue clinical research on urinary stone disease\./
      : /^我正在寻找深造的机会，希望从事泌尿系结石的临床研究。/);
    assert.doesNotMatch(contact, /推免|NeuroSense|欢迎来信|Contact me|联系我|生物传感|研发|biosensors/i);
    const index = html.match(/<div class="research-index">([\s\S]*?)<\/div>/)[1];
    assert.deepEqual(collect(index, /href="([^"]+)"/g), ['#publications', '#manuscripts', '#patent']);
    const nav = html.match(/<nav[^>]*>([\s\S]*?)<\/nav>/)[1];
    assert.doesNotMatch(nav, /class="count"|<svg/);
    assert.doesNotMatch((nav + index).replace(/<[^>]*>/g, ''), /\d/);
    assert.ok(nav.includes(lang === 'en' ? '>Publications</span>' : '>发表论文</span>'));
    if (lang === 'zh-CN') {
      assert.equal(message, '我正在寻找深造的机会，希望从事泌尿系结石的临床研究。如果您正在招收学生，我很期待能跟随您学习。');
      assert.equal((note[0].match(/。<\/span>/g) || []).length, 2);
    } else {
      assert.equal(collect(awards, /<div class="award reveal"><time>(\d{4})<\/time>/g).length, 4);
    }
  });


  test(name + ' lists one grant per research project, separately from the EMTS scheme', () => {
    const entries = collect(html, /<li class="entry project reveal" ([\s\S]*?)<\/li>/g);
    assert.equal(entries.length, 4);
    const provincial = lang === 'en' ? 'Provincial grant' : '省级项目资助';
    const college = lang === 'en' ? 'College grant (Major Project)' : '院级重大项目资助';
    const grants = [
      ['project-1', provincial, 6000], ['neurosense', provincial, 6000],
      ['project-3', provincial, 6000], ['project-4', college, 20000]
    ];
    for (const [i, [id, label, amount]] of grants.entries()) {
      const entry = entries[i];
      assert.ok(entry.startsWith('id="' + id + '"'));
      if (lang === 'en') {
        assert.match(entry, /^id="[^"]+"><time class="project-year">/);
        assert.match(entry, /<div class="project-body">\s*<h3>[^<]+<\/h3>\s*<div class="project-field">[^<]+<span>· (Project lead|Team member)<\/span><\/div>\s*<p>/);
        assert.match(entry, /<\/div>\s*<span class="project-type">Research Project<\/span>\s*$/);
        assert.match(entry, /<details class="project-details">\s*<summary><span class="funding">/);
      }
      const n = amount.toLocaleString('en-US');
      const visible = lang === 'en' ? 'RMB ' + n : n + ' 元';
      assert.deepEqual(collect(entry, /<span class="funding">([\s\S]*?)<\/span>/g),
        [label + ' <data value="' + amount + '">' + visible + '</data>']);
    }
    assert.match(entries[0], /class="funding"[\s\S]*?class="mentorship">[^<]+EMTS/);
  });

  test(name + ' distinguishes the device design from electrode measurements and links both patent drawings', () => {
    const patent = html.split('id="patent"')[1].split('</section>')[0];
    const description = patent.split('<details')[0].replace(/<[^>]+>/g, '');
    assert.match(description, lang === 'en'
      ? /microfluidic electrochemical device.*serpentine.*branched.*modified glassy carbon electrode/
      : /微流控电化学检测装置.*蛇形流道.*树形流道.*修饰玻碳电极/);
    assert.ok(patent.includes('<details class="plot" id="patent-figures">'));
    assert.ok(patent.includes('https://patents.google.com/patent/CN121762646A/' + (lang === 'en' ? 'en' : 'zh')));
    const figures = collect(patent, /<figure>([\s\S]*?)<\/figure>/g);
    assert.equal(figures.length, 2);
    for (const [index, n] of [1, 3].entries()) {
      const file = 'assets/cn121762646a-fig-' + n + '.jpg';
      assert.deepEqual(collect(figures[index], /href="([^"]+)"/g), [file, file]);
      assert.deepEqual(collect(figures[index], /src="([^"]+)"/g), [file]);
      assert.match(figures[index], /alt="[^"]+"/);
      assert.equal(bytes(file).readUInt16BE(), 0xffd8);
    }
  });

  test(name + ' preserves the paper, figure, research sections and sensor data', () => {
    assert.ok(links.includes('https://doi.org/10.1002/fsn3.72573'));
    assert.ok(links.includes('assets/chen-2026-figure-2.jpg'));
    const projects = html.match(/<ol class="projects">[\s\S]*?<\/ol>/)[0];
    assert.equal(collect(projects, /(<li\b)/g).length, 4);
    if (lang === 'zh-CN') {
      const title = projects.match(/id="neurosense"[\s\S]*?<h3>([\s\S]*?)<\/h3>/)[1];
      assert.equal(title, '基于 Pt 单原子/Cu@CuO 核壳纳米线复合界面的可植入式多指标电化学传感器构建及其在帕金森病动态监测中的研究');
    }
    const training = html.match(/<section [^>]*id="training"[\s\S]*?<\/section>/)[0];
    assert.equal(collect(training, /(<article\b)/g).length, 3);
    const hydrogel = training.match(/<time>2023–2025<\/time>([\s\S]*?)<\/article>/)[1];
    const [conference, related] = collect(hydrogel, /<p>([\s\S]*?)<\/p>/g);
    assert.match(conference, lang === 'en' ? /third author/ : /第三作者/);
    assert.equal(related.replace(/<[^>]+>/g, ''), lang === 'en'
      ? 'I am the first named inventor on the patent application “An Electrochemical Biosensor, Its Preparation Method and Applications”.'
      : '以第一发明人身份申请发明专利《一种电化学生物传感器、制备方法及应用》。');
    assert.equal(collect(html, /(202610130496\.7)/g).length, 1);
    const patent = html.match(/<section [^>]*id="patent"[\s\S]*?<\/section>/)[0];
    const patentTitle = patent.match(/<h3>([\s\S]*?)<\/h3>/)[1].replace(/<[^>]+>/g, '');
    assert.deepEqual(collect(related, /href="#patent">([^<]+)<\/a>/g), [patentTitle]);
    assert.doesNotMatch(patent, /<table\b/);
    const summary = patent.match(/<p class="sensor-result">([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, '');
    assert.match(summary, lang === 'en' ? /ascorbic acid and dopamine/ : /抗坏血酸和多巴胺/);
    assert.match(summary, /0\.06 μM.*0\.43 μM.*S\/N = 3/);
  });
}

test('Contact headings use locally hosted, licensed font subsets', () => {
  for (const font of ['alex-brush', 'cormorant-garamond-italic', 'ma-shan-zheng']) {
    assert.ok(text('assets/style.css').includes('fonts/' + font + '.woff2'));
    assert.equal(bytes('assets/fonts/' + font + '.woff2').toString('ascii', 0, 4), 'wOF2');
    assert.ok(text('assets/fonts/' + font + '-OFL.txt').includes('SIL OPEN FONT LICENSE'));
  }
});

test('Both languages expose the same sections in the same order', () => {
  const anchors = pages.map(({name}) => collect(text(name).match(/<nav\b[\s\S]*?<\/nav>/)[0], /href="(#[^"]+)"/g));
  assert.deepEqual(anchors[0], anchors[1]);
  assert.deepEqual(anchors[0], [
    '#about', '#interests', '#publications', '#manuscripts', '#patent', '#projects',
    '#training', '#education', '#awards', '#skills', '#contact'
  ]);
});

test('English About links each mentor to their own academic profile', () => {
  const intro = text('en.html').match(/<div class="intro">([\s\S]*?)<\/div>/)[1];
  const paragraphs = collect(intro, /<p>([\s\S]*?)<\/p>/g);
  assert.equal(paragraphs.length, 2);
  assert.match(paragraphs[0], /University of Leicester.*Clinical Medicine at CQMU/);
  const mentors = Array.from(paragraphs[0].matchAll(
    /<a [^>]*href="([^"]+)"[^>]*><strong>([^<]+)<\/strong><\/a>/g
  ), ([, url, name]) => [name, url]);
  assert.equal(mentors.length, 5);
  assert.deepEqual(Object.fromEntries(mentors), {
    'Mark Orme': 'https://le.ac.uk/people/mark-orme',
    'Guangchao Zang': 'https://orcid.org/0000-0001-9533-6436',
    'Jun Cheng': 'https://orcid.org/0000-0002-6662-4639',
    'Long Zhou': 'https://orcid.org/0000-0003-1325-888X',
    'Feng Dong': 'https://orcid.org/0009-0007-5087-3757'
  });
  assert.match(paragraphs[0], /At Leicester, Dr&nbsp;.*Mark Orme.*music.*exercise during pulmonary rehabilitation/);
  assert.match(paragraphs[0], /Feng Dong<\/strong><\/a> at Army Medical University/);
  assert.match(paragraphs[1], /postgraduate study in urology.*clinical research.*urinary stones/);
  assert.match(paragraphs[1], /metabolic disorders.*urinary stones/);
  assert.ok(paragraphs[1].includes('href="https://doi.org/10.1002/fsn3.72573"'));
  assert.ok(paragraphs[1].includes('href="#neurosense"'));
});
