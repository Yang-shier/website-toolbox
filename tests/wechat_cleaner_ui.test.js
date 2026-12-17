const assert = require('assert');
if (!process.env.RUN_WECHAT_BROWSER_TESTS) process.exit(0);
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const {pathToFileURL} = require('url');
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wechat-ui-'));
try {
  const page = pathToFileURL(process.env.WECHAT_UI_PAGE || path.resolve(__dirname, '../建站工具箱.html')).href;
  const fixture = process.env.WECHAT_FIXTURE ? fs.readFileSync(process.env.WECHAT_FIXTURE, 'utf8') :
    '<p>正文</p><p><a href="/post"><img data-src="/a.gif"></a></p>';
  const data = JSON.stringify({page, fixture}).replace(/</g, '\\u003c');
  const html = `<!doctype html><meta charset="utf-8"><script>
    const data = ${data};
    async function check(frame) {
      try {
        const w=frame.contentWindow, d=w.document;
        const assert=(v,m)=>{if(!v)throw Error(m)};
        w.switchFormatInputTab('code');
        d.getElementById('codeInput').value=data.fixture;
        const button=d.querySelector('.format-input-pane .wechat-clean-button');
        assert(button && button.getBoundingClientRect().width>0,'clean button visible');
        assert(button.getBoundingClientRect().right<=w.innerWidth,'clean button fits');
        button.click();
        const preview=d.getElementById('fmtPreview');
        const source=d.getElementById('fmtOutputSource');
        assert(!preview.classList.contains('hidden'),'preview visible');
        assert(preview.querySelector('img'),'preview image');
        const img=preview.querySelector('img');
        assert(w.getComputedStyle(img).maxWidth==='1080px','image max width');
        assert(img.getBoundingClientRect().width>0 && img.getBoundingClientRect().width<=1080,'image width');
        let clipboard;
        w.ClipboardItem=class {constructor(parts){this.parts=parts}};
        Object.defineProperty(w.navigator,'clipboard',{configurable:true,value:{
          write(items){clipboard=items[0].parts;return Promise.resolve()}
        }});
        w.copyFormatResult();
        assert(clipboard && clipboard['text/html'] && clipboard['text/plain'],'rich clipboard');
        assert((await clipboard['text/html'].text()).includes('<img'),'rich clipboard image');
        const previewText=preview.textContent.replace(/\\s/g,'');
        const imageCount=preview.querySelectorAll('img').length;
        w.switchFormatOutputTab('source');
        assert(source.value.includes('<img'),'source image');
        const parsed=d.createElement('template');parsed.innerHTML=source.value;
        assert(parsed.content.textContent.replace(/\\s/g,'')===previewText,'source text order');
        assert(parsed.content.querySelectorAll('img').length===imageCount,'source image count');
        let copied='';
        w.writeClipboardText=(text)=>{copied=text};
        w.copyFormatResult();
        assert(copied.includes('<img'),'source copy');
        source.value='<p>编辑后的正文</p>';
        w.switchFormatOutputTab('preview');
        assert(preview.textContent.includes('编辑后的正文'),'source edit');
        preview.innerHTML='<p>预览编辑</p>';
        w.switchFormatOutputTab('source');
        assert(source.value.includes('预览编辑'),'preview edit');
        if(frame.dataset.width==='360') {
          frame.style.width='1440px';frame.dataset.width='1440';
          assert(button.getBoundingClientRect().width>0,'wide button visible');
          button.click();
          assert(preview.querySelector('img').getBoundingClientRect().width<=1080,'wide image');
        }
        document.documentElement.dataset.result='pass';
      } catch(e) {document.documentElement.dataset.result=e.message}
    }
  </script><iframe data-width="360" style="width:360px;height:800px" onload="check(this)" src="${page}"></iframe>`;
  const file = path.join(dir, 'test.html');
  fs.writeFileSync(file, html);
  const result = cp.spawnSync(chrome, ['--headless','--disable-gpu','--no-first-run',
    '--allow-file-access-from-files','--virtual-time-budget=5000',
    '--user-data-dir=' + path.join(dir,'profile'),'--dump-dom',pathToFileURL(file).href],
    {encoding:'utf8',timeout:30000,maxBuffer:10*1024*1024,windowsHide:true});
  assert.match(result.stdout || '', /data-result="pass"/,
    (result.stdout || String(result.error || result.stderr)).slice(0,1500));
  console.log('微信清洗页面预览、源码与窄宽屏检查通过');
} finally {
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
