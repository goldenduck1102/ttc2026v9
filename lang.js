/* Language switch for the TTC 2026 landing.
   The markup is Vietnamese. English is a dictionary (lang-en.js) that is fetched the first time
   someone asks for it, so Vietnamese visitors never download it.
   - dict.text: Vietnamese text node -> English text
   - dict.html: <p> whose whole text matches -> English innerHTML (sentences split by <strong>, <a>…)
   - dict.attr: aria-label / title / alt / data-caption values
   - dict.patterns: [regex source, replacement] for generated labels */
(function () {
  'use strict';

  var button = document.getElementById('language-toggle');
  if (!button) return;

  var STORAGE_KEY = 'site-language';
  var ATTRS = ['aria-label', 'title', 'alt', 'data-caption'];
  var SKIP = 'script, style, noscript, svg, #language-toggle, [data-i18n-en]';
  var PRICE = /(\d{1,3}(?:\.\d{3})+)\s?đ/g;
  var source = document.currentScript && document.currentScript.getAttribute('data-en');

  var dict = null;
  var loading = null;
  var lang = 'vi';
  var texts = new Map();   // text node -> { vi, en }
  var blocks = new Map();  // element   -> Vietnamese innerHTML
  var attrs = [];          // { el, name, vi, en }

  function norm(value) { return value.replace(/\s+/g, ' ').trim(); }
  function price(value) {
    return value.replace(PRICE, function (_, digits) { return digits.replace(/\./g, ',') + '₫'; });
  }

  function toEnglish(value, table) {
    var key = norm(value);
    if (!key) return null;
    var english = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null;
    if (english === null) {
      for (var i = 0; i < dict.patterns.length; i++) {
        var pattern = dict.patterns[i];
        var match = key.match(pattern[0]);
        if (!match) continue;
        english = pattern[1].replace(/\$(\d)/g, function (_, n) {
          var part = match[+n] || '';
          return Object.prototype.hasOwnProperty.call(table, part) ? table[part] : part;
        });
        break;
      }
    }
    english = price(english === null ? key : english);
    return english === key ? null : english;
  }

  function translateText(node) {
    var parent = node.parentElement;
    if (!parent || parent.closest(SKIP)) return;
    var record = texts.get(node);
    var raw = node.nodeValue;
    if (record && record.en === raw) return; // our own write
    var english = toEnglish(raw, dict.text);
    if (english === null) { texts.delete(node); return; }
    var written = raw.match(/^\s*/)[0] + english + raw.match(/\s*$/)[0];
    texts.set(node, { vi: raw, en: written });
    node.nodeValue = written;
  }

  function translateAttr(el, name) {
    var value = el.getAttribute(name);
    if (!value || el === button) return;
    for (var i = 0; i < attrs.length; i++) {
      if (attrs[i].el === el && attrs[i].name === name) {
        if (attrs[i].en === value) return; // our own write
        attrs.splice(i, 1);
        break;
      }
    }
    var english = toEnglish(value, dict.attr);
    if (english === null) return;
    attrs.push({ el: el, name: name, vi: value, en: english });
    el.setAttribute(name, english);
  }

  function translateTree(root) {
    if (root.nodeType === 3) { translateText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && root.closest(SKIP)) return;

    var paragraphs = root.querySelectorAll ? root.querySelectorAll('p') : [];
    for (var i = 0; i < paragraphs.length; i++) {
      var p = paragraphs[i];
      if (blocks.has(p) || p.closest(SKIP)) continue;
      var key = norm(p.textContent);
      if (!Object.prototype.hasOwnProperty.call(dict.html, key)) continue;
      blocks.set(p, p.innerHTML);
      p.setAttribute('data-i18n-en', '');
      p.innerHTML = dict.html[key];
    }

    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var found = [];
    while (walker.nextNode()) found.push(walker.currentNode);
    found.forEach(translateText);

    var selector = ATTRS.map(function (name) { return '[' + name + ']'; }).join(',');
    var owners = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll(selector)) : [];
    if (root.nodeType === 1 && root.matches(selector)) owners.push(root);
    owners.forEach(function (el) { ATTRS.forEach(function (name) { translateAttr(el, name); }); });
  }

  var observer = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      if (mutation.type === 'characterData') translateText(mutation.target);
      else if (mutation.type === 'attributes') translateAttr(mutation.target, mutation.attributeName);
      else Array.prototype.forEach.call(mutation.addedNodes, translateTree);
    });
  });

  function showEnglish() {
    translateTree(document.body);
    Array.prototype.forEach.call(document.querySelectorAll('template'), function (t) { translateTree(t.content); });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function showVietnamese() {
    observer.disconnect();
    blocks.forEach(function (html, el) { el.innerHTML = html; el.removeAttribute('data-i18n-en'); });
    // A node the page rewrote after our translation keeps the page's newer text.
    texts.forEach(function (record, node) { if (node.nodeValue === record.en) node.nodeValue = record.vi; });
    attrs.forEach(function (record) { if (record.el.getAttribute(record.name) === record.en) record.el.setAttribute(record.name, record.vi); });
    blocks.clear(); texts.clear(); attrs = [];
  }

  function load() {
    if (dict) return Promise.resolve();
    if (!loading) {
      loading = new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = source;
        script.onload = function () {
          dict = window.__TTC_EN__;
          if (!dict) { reject(new Error('English dictionary is empty')); return; }
          dict.patterns = dict.patterns.map(function (p) { return [new RegExp(p[0]), p[1]]; });
          resolve();
        };
        script.onerror = function () { loading = null; reject(new Error('English dictionary failed to load')); };
        document.head.appendChild(script);
      });
    }
    return loading;
  }

  function label() {
    document.documentElement.lang = lang;
    button.textContent = lang === 'en' ? 'VI' : 'EN';
    button.setAttribute('aria-label', lang === 'en' ? 'Chuyển sang tiếng Việt' : 'Switch to English');
  }

  function setLanguage(next, remember) {
    if (remember) { try { localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* private mode */ } }
    if (next === lang) return;
    if (next === 'vi') { lang = 'vi'; showVietnamese(); label(); return; }
    button.disabled = true;
    load().then(function () { lang = 'en'; showEnglish(); label(); })
      .catch(function (error) { console.warn(error.message); })
      .then(function () { button.disabled = false; });
  }

  button.addEventListener('click', function () { setLanguage(lang === 'en' ? 'vi' : 'en', true); });

  var stored = null;
  try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) { /* private mode */ }
  if (stored === 'en') setLanguage('en', false);
})();
