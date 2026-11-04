const assert = require('assert');

const core = require('../src/toolbox-core');

const contact = core.parseContactText(`
公司名称：星河科技
联系人：张三
手机：13800138000
座机：400-800-1234
电子邮箱：hello@example.com
办公地址：广东省深圳市南山区科技园
`);

assert.deepStrictEqual(contact.company, ['星河科技']);
assert.deepStrictEqual(contact.name, ['张三']);
assert.deepStrictEqual(contact.phone, ['13800138000']);
assert.deepStrictEqual(contact.landline, ['400-800-1234']);
assert.deepStrictEqual(contact.email, ['hello@example.com']);
assert.deepStrictEqual(contact.address, ['广东省深圳市南山区科技园']);

assert.strictEqual(
  core.applyForbiddenWords('这是违禁词和敏感词', [
    { word: '违禁词', replacement: '' },
    { word: '敏感词', replacement: '替换词' },
  ]),
  '这是和替换词'
);

const prioritizedForbiddenWords = core.moveForbiddenWordBefore(
  [
    { word: '一定', replacement: '一般会' },
    { word: '其他', replacement: '其它' },
    { word: '一定程度', replacement: '某种程度' },
  ],
  '一定程度',
  '一定'
);
assert.deepStrictEqual(
  prioritizedForbiddenWords.map((item) => item.word),
  ['一定程度', '一定', '其他'],
  'a longer forbidden phrase should move before its shorter overlapping word'
);
assert.strictEqual(
  core.applyForbiddenWords('一定程度上', prioritizedForbiddenWords),
  '某种程度上',
  'the complete phrase should be replaced before the shorter overlapping word'
);
assert.strictEqual(core.applyForbiddenWords('一定范围', prioritizedForbiddenWords), '一般会范围');

const migratedForbiddenWords = core.migrateForbiddenWordReplacement(
  prioritizedForbiddenWords,
  '一定',
  '一般会',
  '特定'
);
assert.strictEqual(
  core.applyForbiddenWords('一定程度上，一定范围', migratedForbiddenWords),
  '某种程度上，特定范围',
  'an old cached default replacement should migrate without breaking phrase priority'
);
assert.deepStrictEqual(
  core.migrateForbiddenWordReplacement([{ word: '一定', replacement: '用户自定义' }], '一定', '一般会', '特定'),
  [{ word: '一定', replacement: '用户自定义' }],
  'a custom local replacement should not be overwritten'
);

assert.strictEqual(core.transformText('  A  B  ', 'trimSpaces'), 'A  B');
assert.strictEqual(core.transformText('A  B\tC', 'collapseSpaces'), 'A B C');
assert.strictEqual(
  core.transformText('第一段\r\n\r\n  \u3000\t\r\n第二段', 'trimEmpty'),
  '第一段\n第二段',
  'trimEmpty should remove consecutive Windows blank lines that contain whitespace'
);
assert.strictEqual(core.transformText('b\na\nb\n', 'lineUnique'), 'b\na');
assert.strictEqual(
  core.transformText("Kunshan Qing'an Energy\nTechnology Co., Ltd.", 'removeBreaks'),
  "Kunshan Qing'an Energy Technology Co., Ltd.",
  'removeBreaks should retain a word separator when joining wrapped English lines'
);
assert.strictEqual(
  core.transformText('产品介绍\n技术参数', 'removeBreaks'),
  '产品介绍技术参数',
  'removeBreaks should not insert an English-style space between Chinese lines'
);
assert.strictEqual(
  core.transformText('Energy \nTechnology', 'removeBreaks'),
  'Energy Technology',
  'removeBreaks should preserve an existing word separator instead of adding another one'
);

assert.strictEqual(
  core.convertPunctuation('尺寸（宽×高），注意：安全！', 'cn2en'),
  '尺寸(宽×高),注意:安全!',
  'Chinese punctuation conversion should use the matching ASCII parentheses and punctuation'
);
assert.strictEqual(
  core.convertPunctuation('Size (W x H), note: safe!', 'en2cn'),
  'Size （W x H）， note： safe！',
  'English punctuation conversion should use the matching full-width parentheses and punctuation'
);

assert.deepStrictEqual(
  core.extractImageReplacementLinks('<p><img src="https://cdn.test/a.jpg"/><img src="https://cdn.test/b.jpg"/></p>'),
  ['https://cdn.test/a.jpg', 'https://cdn.test/b.jpg']
);
assert.deepStrictEqual(core.extractImageReplacementLinks('https://cdn.test/a.jpg\n\nhttps://cdn.test/b.jpg'), [
  'https://cdn.test/a.jpg',
  'https://cdn.test/b.jpg',
]);

const allImageReplace = core.replaceImageLinksInCode({
  links: ['https://new.test/1.jpg', 'https://new.test/2.jpg', 'https://new.test/3.jpg'],
  code:
    '<p><img src="https://old.test/a.jpg"><span style="background-image:url(https://old.test/bg.jpg)"></span><img src="https://old.test/b.jpg"></p>',
  mode: 'all',
});
assert.strictEqual(allImageReplace.replacedCount, 3);
assert.strictEqual(allImageReplace.unusedLinks, 0);
assert.strictEqual(allImageReplace.remainingMatches, 0);
assert.strictEqual(
  allImageReplace.code,
  '<p><img src="https://new.test/1.jpg"><span style="background-image:url(https://new.test/2.jpg)"></span><img src="https://new.test/3.jpg"></p>'
);

const backgroundReplace = core.replaceImageLinksInCode({
  links: ['https://new.test/bg.jpg'],
  code: '<img src="https://old.test/photo.jpg"><section style="background-image: url(\'https://old.test/bg.jpg\')"></section>',
  mode: 'background',
});
assert.strictEqual(backgroundReplace.replacedCount, 1);
assert.strictEqual(
  backgroundReplace.code,
  '<img src="https://old.test/photo.jpg"><section style="background-image: url(\'https://new.test/bg.jpg\')"></section>'
);

const noBackgroundReplace = core.replaceImageLinksInCode({
  links: ['https://new.test/photo.jpg', 'https://new.test/icon.svg', 'https://new.test/small.jpg', 'https://new.test/large.jpg'],
  code:
    '<img src="https://old.test/photo.jpg"><section style="background-image:url(https://old.test/bg.jpg)"></section><span style="mask-image:url(https://old.test/icon.svg)"></span><img srcset="https://old.test/small.jpg 480w, https://old.test/large.jpg 960w">',
  mode: 'noBackground',
});
assert.strictEqual(noBackgroundReplace.replacedCount, 4);
assert.strictEqual(noBackgroundReplace.remainingMatches, 0);
assert.strictEqual(
  noBackgroundReplace.code,
  '<img src="https://new.test/photo.jpg"><section style="background-image:url(https://old.test/bg.jpg)"></section><span style="mask-image:url(https://new.test/icon.svg)"></span><img srcset="https://new.test/small.jpg 480w, https://new.test/large.jpg 960w">'
);

const shortLinksReplace = core.replaceImageLinksInCode({
  links: ['https://new.test/only.jpg'],
  code: '<img src="https://old.test/a.jpg"><img src="https://old.test/b.jpg">',
  mode: 'all',
});
assert.strictEqual(shortLinksReplace.replacedCount, 1);
assert.strictEqual(shortLinksReplace.remainingMatches, 1);

const oneLinkReplace = core.replaceImageLinksInCode({
  links: ['https://new.test/shared.jpg'],
  code: '<img src="https://old.test/a.jpg"><img src="https://old.test/b.jpg">',
  mode: 'all',
  reuseFirstLink: true,
});
assert.strictEqual(oneLinkReplace.replacedCount, 2);
assert.strictEqual(oneLinkReplace.remainingMatches, 0);
assert.strictEqual(
  oneLinkReplace.code,
  '<img src="https://new.test/shared.jpg"><img src="https://new.test/shared.jpg">'
);

const srcsetReplace = core.replaceImageLinksInCode({
  links: ['https://new.test/small.jpg', 'https://new.test/large.jpg'],
  code: '<img srcset="https://old.test/small.jpg 480w, https://old.test/large.jpg 960w">',
  mode: 'all',
});
assert.strictEqual(srcsetReplace.replacedCount, 2);
assert.strictEqual(srcsetReplace.code, '<img srcset="https://new.test/small.jpg 480w, https://new.test/large.jpg 960w">');

const nav = core.parseNavSource(`
<div class="basic_navbar">
  <div class="itemNav"><a href="/p1"><span class="pageLink">产品中心</span></a></div>
  <div class="navchildlist">
    <div class="level_2_content navchildLine"><a href="/c1"><span class="navchildLink">产品一</span></a></div>
    <div class="level_2_content navchildLine"><a href="/c2"><span class="navchildLink">产品二</span></a></div>
  </div>
</div>
`);

assert.deepStrictEqual(nav, [
  {
    title: '产品中心',
    link: '/p1',
    checked: true,
    children: [
      { title: '产品一', link: '/c1', checked: true },
      { title: '产品二', link: '/c2', checked: true },
    ],
  },
]);

assert.deepStrictEqual(core.getNavSourceDiagnostics(''), ['请先粘贴源导航代码']);
assert.deepStrictEqual(core.getNavSourceDiagnostics('<div></div>'), ['没有找到父级导航项 .itemNav']);
assert.deepStrictEqual(
  core.getNavSourceDiagnostics('<div class="itemNav"><a href="/a">栏目</a></div>'),
  ['没有找到子级导航容器 .navchildlist']
);

const leafParentNavSource = `
<div class="basic_navbar">
  <div class="itemNav"><a href="/about"><span class="pageLink">Leaf Parent</span></a></div>
</div>
`;

assert.deepStrictEqual(core.parseNavSource(leafParentNavSource), []);
assert.deepStrictEqual(core.parseNavSource(leafParentNavSource, { includeLeafParents: true }), [
  {
    title: 'Leaf Parent',
    link: '/about',
    checked: true,
    children: [],
  },
]);

console.log('core behavior checks passed');
