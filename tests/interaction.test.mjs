import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createElement, act } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import WorksPanel from '../src/components/WorksPanel/index.tsx';

const image = { src: '/test.webp', width: 100, height: 200, srcSet: '/test.webp 100w', sources: [{src:'/test.webp', width:100, height:200}] };
const works = ['alpha', 'beta'].map(id => ({
  id, name: id, desc: [{ text: `${id} description` }], links: [{ platform: 'web', iconSrc: '/test-icon.svg', url: 'https://example.com' }],
  icon: image, images: [{ thumb: image, picture: image, alt: `${id} screenshot` }],
}));

test('hydration preserves all content and consumes a hash selected before the island loads', async () => {
  const element = createElement(WorksPanel, { works });
  const serverHTML = renderToString(element);
  const dom = new JSDOM(`<div id="root">${serverHTML}</div>`, { url: 'https://example.com/#work-beta', pretendToBeVisual: true });
  const saved = new Map();
  const install = (key, value) => {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  };
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'MutationObserver', 'navigator']) install(key, dom.window[key]);
  install('IS_REACT_ACT_ENVIRONMENT', true);
  install('requestAnimationFrame', callback => { callback(); return 0; });
  class Observer { observe() {} unobserve() {} disconnect() {} }
  install('ResizeObserver', Observer);
  install('IntersectionObserver', Observer);
  dom.window.matchMedia = query => ({ matches: false, media: query, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  const rootElement = dom.window.document.getElementById('root');
  const visible = () => [...rootElement.querySelectorAll('article')].filter(article => !article.hidden).map(article => article.id);
  const errors = [];
  let root;
  try {
    assert.deepEqual(visible(), ['work-alpha', 'work-beta']);
    await act(async () => { root = hydrateRoot(rootElement, element, { onRecoverableError: error => errors.push(error) }); });
    assert.deepEqual(errors, []);
    assert.deepEqual(visible(), ['work-beta']);
    assert.equal(rootElement.querySelectorAll('article').length, 2);
    assert.match(rootElement.textContent, /alpha description/);
    const navigate = async hash => {
      await act(async () => {
        dom.window.history.pushState(null, '', hash);
        dom.window.dispatchEvent(new dom.window.HashChangeEvent('hashchange'));
      });
    };
    await navigate('#work-alpha');
    assert.deepEqual(visible(), ['work-alpha']);
    await navigate('#work-beta');
    assert.deepEqual(visible(), ['work-beta']);
    await navigate('#members');
    assert.deepEqual(visible(), ['work-beta']);
    await navigate('#work-missing');
    assert.deepEqual(visible(), ['work-alpha']);
    assert.equal(rootElement.querySelector('a[aria-current="true"]').getAttribute('href'), '#work-alpha');
  } finally {
    if (root) await act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('native-script fallback supports popup dismissal, focus and persisted themes', async () => {
  const dom = new JSDOM(`<!doctype html><html data-theme="winter"><body>
    <header id="site-navbar"></header><input id="theme-toggle" type="checkbox">
    <button popovertarget="works-menu">项目</button>
    <div class="site-popup" id="works-menu"><a href="#work-alpha">alpha</a></div>
    <button id="outside">outside</button>
  </body></html>`, { url: 'https://example.com/' });
  // Omit the popover attribute too, since jsdom still hides [popover] after removing the API.
  delete dom.window.HTMLElement.prototype.showPopover;
  const saved = new Map();
  for (const [key, value] of Object.entries({
    window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
    CustomEvent: dom.window.CustomEvent, localStorage: dom.window.localStorage, innerWidth: 375, innerHeight: 812,
  })) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  try {
    await import('../src/scripts/site.ts');
    const document = dom.window.document;
    const trigger = document.querySelector('[popovertarget]');
    const popup = document.getElementById('works-menu');
    trigger.click();
    assert.equal(popup.dataset.open, 'true');
    assert.equal(document.activeElement, popup.querySelector('a'));
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' }));
    assert.equal(popup.dataset.open, undefined);
    assert.equal(document.activeElement, trigger);
    trigger.click();
    document.getElementById('outside').click();
    assert.equal(popup.dataset.open, undefined);
    trigger.click();
    popup.querySelector('a').click();
    assert.equal(popup.dataset.open, undefined);
    assert.equal(document.activeElement, trigger);
    const toggle = document.getElementById('theme-toggle');
    toggle.click();
    assert.equal(document.documentElement.dataset.theme, 'night');
    assert.equal(dom.window.localStorage.getItem('night'), 'true');
    toggle.click();
    assert.equal(document.documentElement.dataset.theme, 'winter');
  } finally {
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
