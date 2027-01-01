/* Shared by all website pages: header, menu, settings (language, dark / light, letter size), install, footer.
   A page calls site.init({root, page, text:{de,en}, onLang}). */
(() => {
  const store = { get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch (e) {} } };
  const COMMON = {
    de: { navHome:'Start', navWiki:'Wiki', navBible:'Bibel lesen', navApps:'Apps', navContact:'Kontakt', menu:'Menü', settings:'Einstellungen',
      language:'Sprache', mode:'Darstellung', dark:'Dunkel', light:'Hell', size:'Schriftgrösse', sizes:['Klein','Normal','Gross','Sehr gross'],
      install:'App installieren', back:'Zurück', reload:'Neu laden', close:'Schliessen',
      iosHint:'Tippe unten auf <strong>Teilen</strong> (□↑) und dann auf <strong>Zum Home-Bildschirm</strong>.' },
    en: { navHome:'Home', navWiki:'Wiki', navBible:'Read the Bible', navApps:'Apps', navContact:'Contact', menu:'Menu', settings:'Settings',
      language:'Language', mode:'Appearance', dark:'Dark', light:'Light', size:'Letter size', sizes:['Small','Normal','Large','Very large'],
      install:'Install app', back:'Back', reload:'Reload', close:'Close',
      iosHint:'Tap <strong>Share</strong> (□↑) at the bottom, then <strong>Add to Home Screen</strong>.' }
  };
  // The Bible reader counts letters in px; these match the four sizes here.
  const SIZES = ['s','m','l','xl'], READER_PX = { s:17, m:19, l:23, xl:25 };
  const ARROWS = {'↗':'M7 17 17 7M8 7h9v9', '→':'M4 12h16M13 5l7 7-7 7', '←':'M20 12H4M11 5l-7 7 7 7'};
  const esc = s => (s||'').toString().replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const html = document.documentElement;
  let lang = store.get('b2c-lang') || (navigator.language || 'de').slice(0, 2);
  if (!COMMON[lang]) lang = 'en';
  let cfg = { root:'', page:'', text:{de:{},en:{}} }, installEvent = null;

  const t = k => cfg.text[lang][k] ?? COMMON[lang][k] ?? k;
  const $ = id => document.getElementById(id);
  const theme = () => html.dataset.theme === 'light' ? 'light' : 'dark';
  const size = () => SIZES.includes(html.dataset.size) ? html.dataset.size : 'm';

  function drawArrows(root){
    root.querySelectorAll('.btn,.ghost,.cl,.go,.back,footer nav a').forEach(el => {
      [...el.childNodes].filter(n => n.nodeType === 3 && /[↗→←]/.test(n.data)).forEach(n => {
        const box = document.createElement('template');
        box.innerHTML = esc(n.data.trim()).replace(/\s*([↗→←])\s*/g, (m, a) => `<svg class="arrow${a === '←' ? ' lead' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROWS[a]}"/></svg>`);
        n.replaceWith(box.content);
      });
    });
  }

  const LINKS = [['home','navHome',''], ['wiki','navWiki','wiki/'], ['bible','navBible','#bibel'], ['apps','navApps','apps/'], ['contact','navContact','#kontakt']];
  const href = p => (cfg.root + p) || './';

  function build(){
    const head = document.querySelector('header.site');
    head.innerHTML = `<div class="bar">
      <div class="appnav">
        <button class="ib" type="button" id="backBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 5l-7 7 7 7"/></svg></button>
        <button class="ib" type="button" id="reloadBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/></svg></button>
      </div>
      <a class="brand" href="${href('')}"><img src="${cfg.root}assets/logo.png" alt="" width="40" height="40"><span>back2church</span></a>
      <nav class="main" id="nav" aria-label="Main">${LINKS.map(([id, k, p]) => `<a class="navlink" data-nav="${id}" data-k="${k}" href="${href(p)}"></a>`).join('')}</nav>
      <button class="ib first" type="button" id="setBtn" aria-expanded="false" aria-controls="panel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button>
      <button class="ib menu-btn" type="button" id="menuBtn" aria-expanded="false" aria-controls="nav"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
      <div class="panel" id="panel" hidden>
        <h2 data-k="language"></h2>
        <div class="seg" data-set="lang"><button type="button" data-v="de" lang="de">Deutsch</button><button type="button" data-v="en" lang="en">English</button></div>
        <h2 data-k="mode"></h2>
        <div class="seg" data-set="theme"><button type="button" data-v="dark" data-k="dark"></button><button type="button" data-v="light" data-k="light"></button></div>
        <h2 data-k="size"></h2>
        <div class="seg size" data-set="size">${SIZES.map(s => `<button type="button" data-v="${s}">A</button>`).join('')}</div>
        <button class="btn" type="button" id="installBtn" data-k="install" hidden></button>
      </div>
    </div>`;
    document.querySelector('footer.site').innerHTML = `<div class="wrap">
      <div class="who"><img src="${cfg.root}assets/logo.png" alt="" width="32" height="32"><span>© ${new Date().getFullYear()} back2church.org</span></div>
      <nav aria-label="Footer">${LINKS.map(([id, k, p]) => `<a data-k="${k}" href="${href(p)}"></a>`).join('')}</nav></div>`;
    document.body.insertAdjacentHTML('beforeend', '<div class="ios-hint" id="iosHint" role="dialog" hidden><span id="iosHintText"></span><button type="button" id="iosHintClose">✕</button></div>');
  }

  function toggle(which){
    const menu = which === 'menu' && !$('nav').classList.contains('open'), set = which === 'set' && $('panel').hidden;
    $('nav').classList.toggle('open', menu); $('menuBtn').setAttribute('aria-expanded', menu);
    $('panel').hidden = !set; $('setBtn').setAttribute('aria-expanded', set);
  }

  function mark(){
    const now = { lang, theme:theme(), size:size() };
    document.querySelectorAll('#panel [data-set] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === now[b.parentNode.dataset.set]));
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme() === 'light' ? '#ffffff' : '#000000');
  }

  function apply(){
    html.lang = lang;
    document.querySelectorAll('[data-k]').forEach(el => el.textContent = t(el.dataset.k));
    document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
    document.querySelectorAll('[data-i18n-ph]').forEach(el => el.placeholder = t(el.dataset.i18nPh));
    document.querySelectorAll('[data-only]').forEach(el => el.hidden = el.dataset.only !== lang);
    document.querySelectorAll('.app-link').forEach(a => a.href = 'https://gospel.back2church.org/?lang=' + lang);
    for (const [id, k] of [['backBtn','back'],['reloadBtn','reload'],['iosHintClose','close'],['setBtn','settings'],['menuBtn','menu']]) {
      $(id).setAttribute('aria-label', t(k)); $(id).title = t(k);
    }
    document.querySelectorAll('.seg.size button').forEach((b, i) => { b.setAttribute('aria-label', t('sizes')[i]); b.title = t('sizes')[i]; });
    $('iosHintText').innerHTML = t('iosHint');
    cfg.onLang?.(lang);
    drawArrows(document);
    mark();
  }

  function choose(key, v){
    if (key === 'lang') { lang = v; store.set('b2c-lang', v); apply(); return; }
    html.dataset[key] = v;
    store.set('b2c-' + key, v);
    store.set('ndue-' + key, key === 'size' ? READER_PX[v] : v);
    mark();
  }

  function init(options){
    cfg = { ...cfg, ...options };
    build();
    $('setBtn').onclick = () => toggle('set');
    $('menuBtn').onclick = () => toggle('menu');
    $('panel').addEventListener('click', e => { const b = e.target.closest('[data-set] button'); if (b) choose(b.parentNode.dataset.set, b.dataset.v); });
    document.addEventListener('click', e => { if (!e.target.closest('header.site') || e.target.closest('#nav a')) toggle(); });
    document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const open = !$('panel').hidden ? $('setBtn') : $('nav').classList.contains('open') ? $('menuBtn') : null; if (open) { toggle(); open.focus(); } });

    const current = () => {
      let id = cfg.page;
      if (id === 'home') id = location.hash === '#kontakt' ? 'contact' : location.hash === '#bibel' ? 'bible' : 'home';
      document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    };
    addEventListener('hashchange', current); current();

    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    html.classList.toggle('standalone', standalone);
    $('backBtn').onclick = () => { if (history.length > 1) history.back(); else location.href = href(''); };
    $('reloadBtn').onclick = () => location.reload();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register(cfg.root + 'sw.js').catch(() => {});
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; $('installBtn').hidden = false; });
    addEventListener('appinstalled', () => { installEvent = null; $('installBtn').hidden = true; });
    // iPhone / iPad Safari has no install prompt: show how to add it to the home screen.
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios && !standalone) $('installBtn').hidden = false;
    $('installBtn').onclick = async () => {
      toggle();
      if (installEvent) { installEvent.prompt(); await installEvent.userChoice; installEvent = null; $('installBtn').hidden = true; }
      else $('iosHint').hidden = false;
    };
    $('iosHintClose').onclick = () => { $('iosHint').hidden = true; };
    apply();
  }

  window.site = { init, t, esc, drawArrows, get lang(){ return lang; } };
})();
