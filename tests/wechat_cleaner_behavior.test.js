const assert = require('assert');
const cleaner = require('../src/wechat-cleaner.js');
assert.equal(cleaner.safeUrl('javascript:alert(1)'), '');
assert.equal(cleaner.safeUrl('data:image/svg+xml,abc'), '');
assert.equal(cleaner.safeUrl('/images/a.gif'), '/images/a.gif');
assert.equal(cleaner.safeUrl('https://example.com/a'), 'https://example.com/a');
if (!process.env.RUN_WECHAT_BROWSER_TESTS) {
  console.log('微信清洗 URL checks passed; set RUN_WECHAT_BROWSER_TESTS=1 for Chrome DOM checks');
  process.exit(0);
}

// Run DOM integration checks when Chrome is available on Windows.
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
if (!fs.existsSync(chrome)) {
  console.log('微信清洗 URL checks passed; Chrome DOM checks skipped');
  process.exit(0);
}
const fixture = '<section style="width:300px"><p><strong>标题</strong></p><h1>这是一个很长的正文段落，'.repeat(1) +
  '这里包含足够多的文字用于验证长标题会还原成普通正文段落。</h1><p>正文<strong>重点</strong>继续</p>' +
  '<p><a href="/article"><img data-src="/a.gif" onerror="alert(1)"></a></p>' +
  '<p>▲图注</p><p>项目名称：测试</p><p><br></p><script>alert(1)</script>' +
  '<a href="javascript:alert(1)">安全文字</a></section>';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wechat-test-'));
try {
  const source = fs.readFileSync(path.join(__dirname, '../src/wechat-cleaner.js'), 'utf8');
  const original = process.env.WECHAT_FIXTURE ? fs.readFileSync(process.env.WECHAT_FIXTURE, 'utf8') : null;
  const payload = JSON.stringify({fixture, original}).replace(/</g, '\\u003c');
  const html = '<!doctype html><meta charset="utf-8"><script>' + source + '</script><script>' +
    'const data=' + payload + '; try {' +
    'const assert=(v,m)=>{if(!v)throw Error(m)};' +
    'const out=document.createElement("div");out.innerHTML=WechatCleaner.cleanWechatHTML(data.fixture);' +
    'assert(out.querySelectorAll("img").length===1,"image");' +
    'assert(out.querySelector("a img").getAttribute("src")==="/a.gif","linked gif");' +
    'assert(!out.querySelector("script,[onerror],a[href^=javascript]"),"unsafe");' +
    'assert(out.querySelector("strong") && out.textContent.includes("安全文字"),"text");' +
    'if(data.original){out.innerHTML=WechatCleaner.cleanWechatHTML(data.original);' +
    'const input=document.createElement("template");input.innerHTML=data.original;' +
    'const compact=s=>s.replace(/\\s/g,"");' +
    'assert(compact(out.textContent)===compact(input.content.textContent),"original text order");' +
    'assert(out.querySelectorAll("img").length===56,"original images "+out.querySelectorAll("img").length);' +
    'assert(out.querySelectorAll("a").length===6,"original links");' +
    'assert(Array.from(out.querySelectorAll("img")).every(x=>x.getAttribute("style").includes("max-width:1080px")),"image styles");}' +
    'document.documentElement.setAttribute("data-result","pass");' +
    '}catch(e){document.documentElement.setAttribute("data-result",e.message)}' + '</script>';
  const file = path.join(dir, 'test.html');
  fs.writeFileSync(file, html);
  const result = cp.spawnSync(chrome, ['--headless', '--disable-gpu', '--no-first-run',
    '--user-data-dir=' + path.join(dir, 'profile'), '--dump-dom', 'file:///' + file.replace(/\\/g, '/')],
    {encoding:'utf8', timeout:30000, maxBuffer:10*1024*1024, windowsHide:true});
  assert.match(result.stdout || '', /data-result="pass"/, String(result.error || result.stderr || result.stdout || '').slice(0, 1000));
  console.log('微信清洗 Chrome DOM checks passed');
} finally {
  fs.rmSync(dir, {recursive:true, force:true, maxRetries:5, retryDelay:200});
}
