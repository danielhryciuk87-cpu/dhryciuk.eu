import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../js/analytics.js', import.meta.url), 'utf8');
function run(hostname, initialChoice = null) {
  const elements = [];
  const makeElement = tag => {
    const listeners = {};
    const element = { tag, dataset: {}, hidden: false, children: [], setAttribute() {}, appendChild(child) { this.children.push(child); elements.push(child); }, addEventListener(name, fn) { listeners[name] = fn; }, click() { listeners.click?.(); }, querySelectorAll() { return this.choices; } };
    element.choices = ['denied', 'granted'].map(choice => ({ dataset: { choice }, addEventListener(_, fn) { this.click = fn; } }));
    return element;
  };
  const footer = makeElement('footer');
  let choice = initialChoice, reloads = 0;
  const document = { readyState: 'complete', referrer: 'https://example.org/private?x=1', title: 'Test', cookie: '', querySelector: () => footer, createElement: makeElement, head: makeElement('head'), body: makeElement('body') };
  const window = {};
  const location = { hostname, origin: 'https://' + hostname, pathname: '/blog/index.html', reload() { reloads++; } };
  const localStorage = { getItem: () => choice, setItem: (_, value) => { choice = value; } };
  vm.runInNewContext(source, { window, document, location, localStorage, URL, Date });
  return { elements, footer, window, document, get choice() { return choice; }, get reloads() { return reloads; } };
}
const preview = run('localhost', 'granted');
assert.equal(preview.document.head.children.length, 0);
const site = run('dhryciuk.eu');
const banner = site.document.body.children[0];
assert.equal(banner.hidden, false);
assert.equal(site.document.head.children.length, 0);
banner.choices[0].click();
assert.equal(site.choice, 'denied');
assert.equal(site.document.head.children.length, 0);
site.footer.children[0].click();
banner.choices[1].click();
assert.equal(site.choice, 'granted');
assert.equal(site.document.head.children.length, 1);
assert.match(site.document.head.children[0].src, /G-0FLFHRSCL6/);
const event = site.window.dataLayer.find(entry => entry[0] === 'event');
assert.equal(event[2].page_location, 'https://dhryciuk.eu/blog/index.html');
assert.equal(event[2].page_referrer, 'https://example.org');
site.footer.children[0].click();
banner.choices[0].click();
assert.equal(site.choice, 'denied');
assert.equal(site.reloads, 1);
assert.equal(run('dhryciuk.eu', 'granted').document.head.children.length, 1);
assert.equal(run('dhryciuk.eu', 'denied').document.head.children.length, 0);
console.log('OK: zgoda, odmowa, wycofanie i pomiar na domenie.');
