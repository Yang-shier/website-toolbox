(function (root) {
    'use strict';
    var styles = {
        body: 'margin:0 0 1em;font-size:16px;line-height:1.8;color:#333;',
        title: 'margin:1.5em 0 0.5em;font-size:20px;line-height:1.5;font-weight:bold;color:#222;',
        info: 'margin:0 0 0.25em;font-size:16px;line-height:1.7;color:#333;',
        caption: 'margin:0 0 1em;font-size:14px;line-height:1.6;color:#666;',
        image: 'margin:16px 0 4px;text-align:center;',
        img: 'display:block;width:100%;max-width:1080px;height:auto;margin:0 auto;'
    };
    function safeUrl(value) {
        var s = String(value || '').trim();
        if (!s || /[\u0000-\u0020\u007f]/.test(s)) return '';
        try {
            var url = new URL(s, 'https://example.invalid/');
            return /^https?:$/.test(url.protocol) ? s : '';
        } catch (_) { return ''; }
    }
    function cleanWechatHTML(html, doc) {
        doc = doc || document;
        var input = doc.createElement('template');
        input.innerHTML = String(html || '');
        var output = doc.createElement('div');
        var fragment = doc.createElement('span');
        var context = null;
        var hasBold = false;
        var blocks = /^(P|DIV|SECTION|ARTICLE|MAIN|HEADER|FOOTER|H[1-6]|LI|UL|OL|BLOCKQUOTE|FIGURE|FIGCAPTION|TABLE|TR|TD|TH)$/;
        function flush() {
            var text = fragment.textContent.replace(/\u00a0/g, ' ').trim();
            if (text) {
                var p = doc.createElement('p');
                var caption = /^[▲△*＊]/.test(text) || (context && context.tagName === 'FIGCAPTION');
                var info = /^[^：:，。；]{2,16}[：:]/.test(text);
                var boldText = Array.from(fragment.querySelectorAll('strong')).filter(function (el) {
                    return !el.parentElement.closest('strong');
                }).map(function (el) { return el.textContent; }).join('').replace(/\s/g, '');
                var title = !caption && !info && text.length <= 36 &&
                    ((hasBold && boldText.length >= text.replace(/\s/g, '').length * 0.8) ||
                        (context && /^H[1-6]$/.test(context.tagName)));
                var style = caption ? styles.caption + (/^[▲△]/.test(text) ? 'text-align:center;' : '') :
                    info ? styles.info : title ? styles.title : styles.body;
                p.setAttribute('style', style);
                while (fragment.firstChild) p.appendChild(fragment.firstChild);
                output.appendChild(p);
            }
            fragment = doc.createElement('span');
            hasBold = false;
        }
        function walk(node, wrappers, current) {
            if (node.nodeType === 3) {
                if (!node.nodeValue) return;
                var target = fragment;
                wrappers.forEach(function (w) {
                    var el = doc.createElement(w.tag);
                    if (w.href) el.setAttribute('href', w.href);
                    target.appendChild(el);
                    target = el;
                    if (w.tag === 'strong') hasBold = true;
                });
                target.appendChild(doc.createTextNode(node.nodeValue));
                return;
            }
            if (node.nodeType !== 1) return;
            var tag = node.tagName.toUpperCase();
            if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|SVG|MATH|NOSCRIPT|TEMPLATE|FORM|INPUT|BUTTON|VIDEO|AUDIO|LINK|META|BASE)$/.test(tag)) return;
            if (tag === 'IMG') {
                var src = safeUrl(node.getAttribute('data-src')) || safeUrl(node.getAttribute('src'));
                if (!src) return;
                flush();
                var p = doc.createElement('p');
                p.setAttribute('style', styles.image);
                var img = doc.createElement('img');
                img.setAttribute('src', src);
                img.setAttribute('alt', node.getAttribute('alt') || '');
                img.setAttribute('referrerpolicy', 'no-referrer');
                img.setAttribute('style', styles.img);
                var link = wrappers.filter(function (w) { return w.tag === 'a'; })[0];
                if (link) {
                    var a = doc.createElement('a');
                    a.setAttribute('href', link.href);
                    a.appendChild(img);
                    p.appendChild(a);
                } else p.appendChild(img);
                output.appendChild(p);
                return;
            }
            if (tag === 'BR' || tag === 'HR') { flush(); return; }
            var block = blocks.test(tag);
            if (block) { flush(); context = node; }
            var next = wrappers;
            if (tag === 'A') {
                var href = safeUrl(node.getAttribute('href'));
                if (href) next = wrappers.concat([{tag:'a', href:href}]);
            } else if (tag === 'STRONG' || tag === 'B' || tag === 'EM' || tag === 'I') {
                next = wrappers.concat([{tag: /^(STRONG|B)$/.test(tag) ? 'strong' : 'em'}]);
            } else if (/font-weight\s*:\s*(bold|[6-9]00)/i.test(node.getAttribute('style') || '')) {
                next = wrappers.concat([{tag:'strong'}]);
            }
            Array.from(node.childNodes).forEach(function (child) { walk(child, next, current); });
            if (block) { flush(); context = current; }
        }
        Array.from(input.content.childNodes).forEach(function (node) { walk(node, [], null); });
        flush();
        return output.innerHTML;
    }
    var api = { cleanWechatHTML: cleanWechatHTML, safeUrl: safeUrl };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.WechatCleaner = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
