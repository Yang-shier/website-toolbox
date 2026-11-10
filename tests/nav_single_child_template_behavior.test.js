const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', '建站工具箱.html'), 'utf8');
const start = html.indexOf('function analyzeBlock(block) {');
const end = html.indexOf('function setLinkContent(', start);
assert.ok(start >= 0 && end > start, 'analyzeBlock should be available for behavior testing');

function createElement(tagName, className, ownText) {
  const element = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    className: className || '',
    ownText: ownText || '',
    children: [],
    parentElement: null,
    appendChild(child) {
      child.parentElement = this;
      this.children.push(child);
      return child;
    },
    querySelector(selector) {
      if (selector === ':scope > a[href]') {
        return this.children.find((child) => child.tagName === 'A' && child.href) || null;
      }
      if (selector === 'a[href]') return this.querySelectorAll(selector)[0] || null;
      return null;
    },
    querySelectorAll(selector) {
      if (selector !== 'a[href]') return [];
      const links = [];
      function visit(node) {
        if (node.tagName === 'A' && node.href) links.push(node);
        node.children.forEach(visit);
      }
      this.children.forEach(visit);
      return links;
    },
  };
  Object.defineProperty(element, 'textContent', {
    get() {
      return this.ownText + this.children.map((child) => child.textContent).join('');
    },
  });
  return element;
}

const block = createElement('div', 'box_dibu1');
const title = block.appendChild(createElement('p', 'box_dibu_tit', '咨询产品'));
const child = block.appendChild(createElement('p', 'box_dibu_fenlei'));
const link = child.appendChild(createElement('a', '', '公司产品'));
link.href = '/product-200000.html';

const context = {};
vm.runInNewContext(html.slice(start, end), context);
const analysis = context.analyzeBlock(block);

assert.strictEqual(analysis.titleLink, null, 'the only child link must not be mistaken for the parent title link');
assert.strictEqual(analysis.titleEl, title, 'the title paragraph should remain the parent title template');
assert.strictEqual(analysis.childTemplate, child, 'one semantic child row should be enough to establish the child template');
assert.deepStrictEqual(Array.from(analysis.childItems), [child]);

console.log('single-child navigation template behavior checks passed');
