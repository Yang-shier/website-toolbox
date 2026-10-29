const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', '建站工具箱.html'), 'utf8');
const start = html.indexOf('var TITLE_KEYWORD_GROUPS = [');
const end = html.indexOf('function addParagraphIndent(', start);
const context = { document: { createElement: (tagName) => ({ tagName: tagName.toUpperCase(), children: [], appendChild(child) { this.children.push(child); } }) } };
vm.runInNewContext(html.slice(start, end), context);
const preserveStart = html.indexOf('function preserveStyledBold(');
const preserveEnd = html.indexOf('function cleanupStructure(', preserveStart);
vm.runInNewContext(html.slice(preserveStart, preserveEnd), context);

const span = { style: { fontWeight: 'bold' }, children: [{ textContent: '主要功能：' }],
  get firstChild() { return this.children[0] || null; } };
const parent = { replaceChild(replacement, old) { this.child = replacement; this.replaced = old; } };
span.parentNode = parent;
context.document.createElement = (tagName) => ({ tagName: tagName.toUpperCase(), children: [], appendChild(child) {
  const index = span.children.indexOf(child);
  if (index >= 0) span.children.splice(index, 1);
  this.children.push(child);
} });
context.preserveStyledBold({ querySelectorAll: () => [span] });
assert.strictEqual(parent.child.tagName, 'STRONG');
assert.strictEqual(parent.child.children[0].textContent, '主要功能：');

const title = {
  textContent: '规格指标：',
  closest: () => null,
  querySelector: (selector) => selector === 'strong, b' ? { textContent: '规格指标：' } : null,
};
assert.strictEqual(context.isTitleCandidateBlock(title, '规格指标：', '规格指标：', '规格指标：', /^[　 \t]{2,}/), true,
  'a fully bold paragraph should remain eligible for H3 title output');
title.querySelector = (selector) => selector === 'strong, b' ? { textContent: '规格' } : null;
assert.strictEqual(context.isTitleCandidateBlock(title, '规格指标：', '规格指标：', '规格指标：', /^[　 \t]{2,}/), false,
  'a partially bold paragraph should not become a title based on inline emphasis');

assert.match(html, /container\.innerHTML = html;[\s\S]*?preserveStyledBold\(container\);[\s\S]*?cleanupStructure\(container\)/,
  'bold preservation must run before span cleanup');
assert.match(html, /#richInput \*\s*\{[^}]*color:\s*var\(--text\)\s*!important/s,
  'rich input should show readable text regardless of pasted inline white color');

console.log('white bold input behavior checks passed');
