import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const expected = [
  ['mobrei-house', '茂灵馆', 7, '阻止五百年后'],
  ['fishing', '偷偷钓个鱼', 5, '摸鱼必备小游戏'],
  ['paotuan', '跑团 IO', 6, '不只是骰子'],
  ['es2', 'ES2 抽卡模拟器', 5, '缓解抽卡瘾'],
  ['jingnuan', '鲸暖的小窝', 8, 'Warsic'],
];

test('every work has readable pre-rendered content, screenshots and outbound links', () => {
  for (const [id, name, count, copy] of expected) {
    const article = html.match(new RegExp(`<article[^>]*id="work-${id}"[^>]*>([\\s\\S]*?)</article>`));
    assert.ok(article, `${id} must be an HTML article, not just serialized props`);
    assert.ok(!article[0].split('>')[0].includes('hidden'), `${id} must be readable without JS`);
    assert.ok(article[1].includes(name));
    assert.ok(article[1].includes(copy));
    assert.equal((article[1].match(/class="embla__slide"/g) || []).length, count);
    assert.match(article[1], /target="_blank"/);
    assert.match(article[1], /srcSet=|srcset=/);
  }
});

test('only the work island hydrates, using visible rather than client-only rendering', () => {
  assert.equal((html.match(/<astro-island\b/g) || []).length, 1);
  assert.match(html, /client="visible"/);
  assert.doesNotMatch(html, /client="only"/);
  assert.match(html, /data-works-ready="false"/);
});

test('local image resources and legacy anchors are preserved', () => {
  for (const match of html.matchAll(/(?:src|href)="(\/_astro\/[^"?]+)"/g)) {
    assert.ok(existsSync(new URL(`../dist${match[1]}`, import.meta.url)), match[1]);
  }
  for (const id of ['works', 'members', 'service']) assert.ok(html.includes(`id="${id}"`));
  assert.ok(existsSync(new URL('../dist/favicon.ico', import.meta.url)));
  assert.ok(existsSync(new URL('../dist/404.html', import.meta.url)));
  assert.match(html, /G-204S9ZJ7Q6/);
  assert.match(html, /lang="zh"/);
});

test('the lightbox JavaScript stays in a dynamic chunk and is not preloaded by the page', () => {
  const entry = html.match(/component-url="([^"]+)"/)[1];
  const code = readFileSync(new URL(`../dist${entry}`, import.meta.url), 'utf8');
  assert.match(code, /import\([`'"]\.\/Lightbox\.[^`'"]+\.js[`'"]\)/);
  assert.doesNotMatch(html, /(?:src|href)="[^"]*Lightbox\.[^"]+\.js"/);
});
