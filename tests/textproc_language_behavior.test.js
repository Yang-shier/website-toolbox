const assert = require('assert');
const { transformText } = require('../src/toolbox-core');

const text = '中文𠀀 Hello世界 ABC 123，!\n下一行';
assert.strictEqual(transformText(text, 'removeChinese'), ' Hello ABC 123，!\n');
assert.strictEqual(transformText(text, 'removeEnglish'), '中文𠀀 世界  123，!\n下一行');
console.log('text language removal checks passed');
