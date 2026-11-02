const assert = require('assert');
const fs = require('fs');
const path = require('path');
const core = require('../src/toolbox-core.js');

const source = `<div style="display:flex;justify-content:space-between;">
  <div class="lianxi"><div><img src="icon.jpg"><p>产品中心</p></div>
    <p><span><a href="/product-200000.html">压力传感器</a></span></p>
    <p><span><a href="/product-200001.html"> 位移传感器</a></span></p>
  </div>
  <div class="lianxi1"><div><img src="icon.jpg"><p>新闻资讯</p></div>
    <p><span><a href="/article-2.html">行业新闻</a></span></p>
  </div>
  <div class="lianxi1"><div><img src="icon.jpg"><p>案例展示</p></div>
    <p><span><a href="/case-4.html"> 智能农业</a></span></p>
  </div>
  <div class="lianxi1"><div><img src="icon.jpg"><p>关于我们</p></div>
    <p><span><a href="/p-about.html">公司简介</a></span></p>
  </div>
</div>`;

assert.deepStrictEqual(core.parseNavSource(source), [
  { title: '产品中心', link: '', checked: true, children: [
    { title: '压力传感器', link: '/product-200000.html', checked: true },
    { title: '位移传感器', link: '/product-200001.html', checked: true },
  ] },
  { title: '新闻资讯', link: '', checked: true, children: [
    { title: '行业新闻', link: '/article-2.html', checked: true },
  ] },
  { title: '案例展示', link: '', checked: true, children: [
    { title: '智能农业', link: '/case-4.html', checked: true },
  ] },
  { title: '关于我们', link: '', checked: true, children: [
    { title: '公司简介', link: '/p-about.html', checked: true },
  ] },
]);
assert.deepStrictEqual(core.getNavSourceDiagnostics(source), []);

const html = fs.readFileSync(path.join(__dirname, '..', '建站工具箱.html'), 'utf8');
assert.match(html, /function findRepeatingBlocks\(container\)[\s\S]*?isNavCardBlock/);
assert.match(html, /const templateBlock = isCardTemplate \? blocks\[Math\.min\(index, blocks\.length - 1\)\] : blocks\[0\]/);
assert.match(html, /const childTemplates = isCardTemplate[\s\S]*?ba\.childItems\.map/);

console.log('nav card layout behavior checks passed');
